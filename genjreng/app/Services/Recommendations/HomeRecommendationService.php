<?php

namespace App\Services\Recommendations;

use App\Models\Song;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class HomeRecommendationService
{
    /** @var array<string, mixed> */
    private array $settings;

    /** @param  array<string, mixed>|null  $settings */
    public function __construct(
        private TasteProfileBuilder $profileBuilder,
        private CandidateProvider $candidateProvider,
        private SongRanker $ranker,
        private DiversityReranker $diversityReranker,
        private RecommendationCache $cache,
        private RecommendationClock $clock,
        ?array $settings = null,
    ) {
        $this->settings = $settings ?? (array) config('recommendations');
    }

    /** @return array<string, mixed> */
    public function recommendationsFor(User $user): array
    {
        $startedAt = hrtime(true);
        $requestId = (string) Str::uuid();
        $now = $this->clock->now();
        $featureEnabled = (bool) $this->setting('enabled');
        $cacheHit = false;
        $userId = (int) $user->getKey();
        $generation = $this->cache->generation($userId);

        $domain = $generation === null ? null : $this->cache->get($userId, $generation);
        if (! $this->isUsableCachePayload($domain, $featureEnabled, $generation)) {
            $domain = $featureEnabled
                ? $this->buildPersonalizedDomain($userId, $user, $now)
                : $this->buildPopularFallbackDomain($userId, $now);

            $this->cache->putIfGenerationUnchanged($userId, $domain, $generation);
        } else {
            $cacheHit = true;
        }

        $result = [
            'request_id' => $requestId,
            'strategy' => $domain['strategy'],
            'algorithm_version' => $domain['algorithm_version'],
            'generated_at' => $domain['generated_at'],
            'sections' => $domain['sections'],
        ];

        Log::info('recommendations.home_generated', [
            'request_id' => $requestId,
            'strategy' => $domain['strategy'],
            'algorithm_version' => $domain['algorithm_version'],
            'cache_hit' => $cacheHit,
            'candidate_count' => (int) ($domain['_candidate_count'] ?? 0),
            'section_count' => count($domain['sections']),
            'duration_ms' => round((hrtime(true) - $startedAt) / 1_000_000, 2),
        ]);

        return $result;
    }

    /** @return array<string, mixed> */
    private function buildPersonalizedDomain(int $userId, User $user, CarbonImmutable $now): array
    {
        $profile = $this->profileBuilder->build($user, $now);
        $explorationDate = $this->clock->explorationDate($now);
        $candidates = $this->candidateProvider->provide($userId, $profile, $explorationDate);
        $ranked = $this->ranker->rank($candidates, $profile, $userId, $now, $explorationDate);
        $strategy = $profile->confidence <= 0.0
            ? 'cold_start'
            : ($profile->confidence < 1.0 ? 'sparse_profile' : 'personalized');

        return $this->domainPayload(
            $strategy,
            $this->buildPersonalizedSections($ranked, $profile, $strategy),
            $candidates->count(),
            $now,
            true,
        );
    }

    /** @return array<string, mixed> */
    private function buildPopularFallbackDomain(int $userId, CarbonImmutable $now): array
    {
        $profile = TasteProfile::empty();
        $explorationDate = $this->clock->explorationDate($now);
        $candidates = $this->candidateProvider->provide($userId, $profile, $explorationDate);
        $ranked = $this->ranker->rank($candidates, $profile, $userId, $now, $explorationDate);
        $selected = $this->diversityReranker->rerank(
            $ranked,
            (int) $this->setting('sections.popular_limit'),
        );
        $sections = $selected === [] ? [] : [[
            'key' => 'popular',
            'title' => 'Sedang Populer',
            'subtitle' => 'Lagu populer dan rilisan baru untuk dinikmati.',
            'items' => $this->resourceReadyItems($selected),
        ]];

        return $this->domainPayload('popular_fallback', $sections, $candidates->count(), $now, false);
    }

    /**
     * @param  array<int, array<string, mixed>>  $ranked
     * @return array<int, array<string, mixed>>
     */
    private function buildPersonalizedSections(array $ranked, TasteProfile $profile, string $strategy): array
    {
        $sections = [];
        $usedSongIds = [];
        $primary = $this->diversityReranker->rerank(
            $ranked,
            (int) $this->setting('sections.for_you_limit'),
        );

        if ($primary !== []) {
            [$title, $subtitle] = match ($strategy) {
                'personalized' => ['Dibuat Untukmu', 'Pilihan berdasarkan musik yang kamu dengarkan.'],
                'sparse_profile' => ['Pilihan Untukmu', 'Rekomendasi akan makin baik setelah kamu mendengar atau menyukai lebih banyak lagu.'],
                default => ['Pilihan untuk Memulai', 'Pilihan populer, rilisan baru, dan penemuan untuk memulai.'],
            };

            $sections[] = [
                'key' => 'for_you',
                'title' => $title,
                'subtitle' => $subtitle,
                'items' => $this->resourceReadyItems($primary),
            ];
            $usedSongIds = $this->songIds($primary);
        }

        if ($strategy !== 'cold_start') {
            $affinitySection = $this->buildAffinitySection($ranked, $profile, $usedSongIds);
            if ($affinitySection !== null) {
                $sections[] = $affinitySection;
                $usedSongIds = array_merge($usedSongIds, $this->itemSongIds($affinitySection['items']));
            }

            $discoveryRanked = $ranked;
            usort($discoveryRanked, function (array $left, array $right): int {
                return $right['discovery_score'] <=> $left['discovery_score']
                    ?: $right['score'] <=> $left['score']
                    ?: ((int) $left['song']->getKey() <=> (int) $right['song']->getKey());
            });
            $discovery = $this->diversityReranker->rerank(
                $discoveryRanked,
                (int) $this->setting('sections.discovery_limit'),
                $usedSongIds,
                (int) $this->setting('diversity.discovery_max_per_artist'),
            );

            if ($discovery !== []) {
                foreach ($discovery as &$item) {
                    $item['reason'] = ['code' => 'discovery', 'label' => 'Coba sesuatu yang baru.'];
                }
                unset($item);

                $sections[] = [
                    'key' => 'discovery',
                    'title' => 'Temukan Musik Baru',
                    'subtitle' => 'Jelajahi artist dan lagu lain yang mungkin kamu suka.',
                    'items' => $this->resourceReadyItems($discovery),
                ];
            }
        }

        return $sections;
    }

    /**
     * @param  array<int, array<string, mixed>>  $ranked
     * @param  array<int, int>  $usedSongIds
     * @return array<string, mixed>|null
     */
    private function buildAffinitySection(array $ranked, TasteProfile $profile, array $usedSongIds): ?array
    {
        $title = null;
        $subtitle = null;

        if ($profile->topGenreId) {
            $filtered = array_values(array_filter(
                $ranked,
                fn (array $item): bool => $this->effectiveGenreId($item['song']) === $profile->topGenreId,
            ));
            $name = $profile->topGenreName ?: 'genre favoritmu';
            $title = "Karena Kamu Suka {$name}";
            $subtitle = 'Lagu lain dari genre yang sering kamu dengarkan.';
        } elseif ($profile->topArtistId) {
            $filtered = array_values(array_filter(
                $ranked,
                fn (array $item): bool => (int) $item['song']->artist_id === $profile->topArtistId,
            ));
            $name = $profile->topArtistName ?: 'artist favoritmu';
            $title = "Karena Kamu Suka {$name}";
            $subtitle = 'Pilihan lain dari artist yang sering kamu dengarkan.';
        } else {
            return null;
        }

        $selected = $this->diversityReranker->rerank(
            $filtered,
            (int) $this->setting('sections.affinity_limit'),
            $usedSongIds,
        );

        if ($selected === []) {
            return null;
        }

        return [
            'key' => 'because_you_like',
            'title' => $title,
            'subtitle' => $subtitle,
            'items' => $this->resourceReadyItems($selected),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $ranked
     * @return array<int, array{song: Song, reason: array{code: string, label: string}}>
     */
    private function resourceReadyItems(array $ranked): array
    {
        return array_map(fn (array $item): array => [
            'song' => $item['song'],
            'reason' => $item['reason'],
        ], $ranked);
    }

    /** @param  array<int, array<string, mixed>>  $ranked */
    private function songIds(array $ranked): array
    {
        return array_map(fn (array $item): int => (int) $item['song']->getKey(), $ranked);
    }

    /** @param  array<int, array{song: Song, reason: array<string, string>}>  $items */
    private function itemSongIds(array $items): array
    {
        return array_map(fn (array $item): int => (int) $item['song']->getKey(), $items);
    }

    private function effectiveGenreId(Song $song): ?int
    {
        $genreId = $song->genre_id ?: $song->album?->genre_id;

        return $genreId ? (int) $genreId : null;
    }

    /**
     * @param  array<int, array<string, mixed>>  $sections
     * @return array<string, mixed>
     */
    private function domainPayload(
        string $strategy,
        array $sections,
        int $candidateCount,
        CarbonImmutable $now,
        bool $featureEnabled,
    ): array {
        return [
            'strategy' => $strategy,
            'algorithm_version' => (string) $this->setting('algorithm_version'),
            'generated_at' => $now->toISOString(),
            'sections' => $sections,
            '_candidate_count' => $candidateCount,
            '_feature_enabled' => $featureEnabled,
        ];
    }

    /** @param  array<string, mixed>|null  $payload */
    private function isUsableCachePayload(
        ?array $payload,
        bool $featureEnabled,
        ?string $expectedGeneration,
    ): bool {
        if (
            $payload === null
            || $expectedGeneration === null
            || ! is_string($payload['_generation'] ?? null)
            || ! hash_equals($expectedGeneration, $payload['_generation'])
            || ($payload['algorithm_version'] ?? null) !== (string) $this->setting('algorithm_version')
            || ($payload['_feature_enabled'] ?? null) !== $featureEnabled
            || ! in_array($payload['strategy'] ?? null, ['personalized', 'sparse_profile', 'cold_start', 'popular_fallback'], true)
            || ! is_string($payload['generated_at'] ?? null)
            || ! is_array($payload['sections'] ?? null)
        ) {
            return false;
        }

        foreach ($payload['sections'] as $section) {
            if (
                ! is_array($section)
                || ! is_string($section['key'] ?? null)
                || ! is_string($section['title'] ?? null)
                || ! is_string($section['subtitle'] ?? null)
                || ! is_array($section['items'] ?? null)
            ) {
                return false;
            }

            foreach ($section['items'] as $item) {
                if (
                    ! is_array($item)
                    || ! (($item['song'] ?? null) instanceof Song)
                    || ! is_string($item['reason']['code'] ?? null)
                    || ! is_string($item['reason']['label'] ?? null)
                ) {
                    return false;
                }
            }
        }

        return true;
    }

    private function setting(string $key): mixed
    {
        return data_get($this->settings, $key);
    }
}
