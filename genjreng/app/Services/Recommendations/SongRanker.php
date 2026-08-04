<?php

namespace App\Services\Recommendations;

use App\Models\Song;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

class SongRanker
{
    /** @var array<string, mixed> */
    private array $settings;

    private ExplorationScorer $explorationScorer;

    /** @param  array<string, mixed>|null  $settings */
    public function __construct(?ExplorationScorer $explorationScorer = null, ?array $settings = null)
    {
        $this->explorationScorer = $explorationScorer ?? new ExplorationScorer;
        $this->settings = $settings ?? (array) config('recommendations');
    }

    /**
     * @param  Collection<int, Song>  $candidates
     * @return array<int, array{song: Song, score: float, discovery_score: float, reason: array{code: string, label: string}, components: array<string, float>}>
     */
    public function rank(
        Collection $candidates,
        TasteProfile $profile,
        int $userId,
        CarbonImmutable $now,
        string $explorationDate,
    ): array {
        if ($candidates->isEmpty()) {
            return [];
        }

        $maxPopularity = max(0.0, ...$candidates
            ->map(fn (Song $song): float => log1p(max(0, (int) $song->play_count)))
            ->all());
        $ranked = [];

        foreach ($candidates as $song) {
            $genreId = $this->effectiveGenreId($song);
            $genreAffinity = $genreId ? ($profile->genreAffinity[$genreId] ?? 0.0) : 0.0;
            $artistAffinity = $profile->artistAffinity[(int) $song->artist_id] ?? 0.0;
            $albumAffinity = $song->album_id ? ($profile->albumAffinity[(int) $song->album_id] ?? 0.0) : 0.0;
            $popularity = $maxPopularity > 0.0
                ? log1p(max(0, (int) $song->play_count)) / $maxPopularity
                : 0.0;
            $freshness = $this->freshness($song, $now);
            $exploration = $this->explorationScorer->score(
                $userId,
                (int) $song->getKey(),
                $explorationDate,
                (string) $this->setting('algorithm_version'),
            );

            $components = [
                'genre' => $genreAffinity,
                'artist' => $artistAffinity,
                'album' => $albumAffinity,
                'popularity' => $popularity,
                'freshness' => $freshness,
                'exploration' => $exploration,
            ];

            $personalizedScore = $this->weightedScore($components, (array) $this->setting('scoring.personalized'));
            $coldStartScore = $this->weightedScore($components, (array) $this->setting('scoring.cold_start'));
            $blendedScore = $profile->confidence * $personalizedScore
                + (1.0 - $profile->confidence) * $coldStartScore;
            $score = max(0.0, $blendedScore - $this->recentPlayPenalty($song, $profile, $now));
            $artistNovelty = 1.0 - $artistAffinity;
            $discoveryScore = $score
                + (float) $this->setting('scoring.discovery.artist_novelty_bonus') * $artistNovelty
                + (float) $this->setting('scoring.discovery.exploration_bonus') * $exploration;

            $ranked[] = [
                'song' => $song,
                'score' => $score,
                'discovery_score' => $discoveryScore,
                'reason' => $this->reason($song, $profile, $components),
                'components' => $components,
            ];
        }

        usort($ranked, function (array $left, array $right): int {
            return $right['score'] <=> $left['score']
                ?: $right['components']['exploration'] <=> $left['components']['exploration']
                ?: ((int) $left['song']->getKey() <=> (int) $right['song']->getKey());
        });

        return $ranked;
    }

    /** @param  array<string, float>  $components */
    private function weightedScore(array $components, array $weights): float
    {
        $score = 0.0;
        foreach ($weights as $component => $weight) {
            $score += (float) $weight * ($components[$component] ?? 0.0);
        }

        return $score;
    }

    private function freshness(Song $song, CarbonImmutable $now): float
    {
        $date = $song->album?->release_date ?: $song->created_at;
        if (! $date instanceof CarbonInterface) {
            return 0.0;
        }

        $ageDays = max(0.0, ($now->getTimestamp() - $date->getTimestamp()) / 86400);
        $halfLifeDays = max(0.001, (float) $this->setting('scoring.freshness_half_life_days'));

        return 2 ** (-$ageDays / $halfLifeDays);
    }

    private function recentPlayPenalty(Song $song, TasteProfile $profile, CarbonImmutable $now): float
    {
        $lastPlayedAt = $profile->recentlyPlayedAt[(int) $song->getKey()] ?? null;
        if (! $lastPlayedAt) {
            return 0.0;
        }

        $ageHours = max(0.0, ($now->getTimestamp() - $lastPlayedAt->getTimestamp()) / 3600);

        if ($ageHours <= 24) {
            return (float) $this->setting('scoring.recent_play_penalties.within_24_hours');
        }

        if ($ageHours <= 24 * 7) {
            return (float) $this->setting('scoring.recent_play_penalties.within_7_days');
        }

        if ($ageHours <= 24 * 30) {
            return (float) $this->setting('scoring.recent_play_penalties.within_30_days');
        }

        return 0.0;
    }

    /**
     * @param  array<string, float>  $components
     * @return array{code: string, label: string}
     */
    private function reason(Song $song, TasteProfile $profile, array $components): array
    {
        $songId = (int) $song->getKey();
        if (in_array($songId, $profile->likedSongIds, true)) {
            return ['code' => 'liked_music', 'label' => 'Terinspirasi dari musik yang kamu sukai.'];
        }

        if (in_array($songId, $profile->playlistSongIds, true)) {
            return ['code' => 'playlist_affinity', 'label' => 'Terinspirasi dari playlist kamu.'];
        }

        $personalFactors = [
            'genre' => $components['genre'] * (float) $this->setting('scoring.personalized.genre'),
            'artist' => $components['artist'] * (float) $this->setting('scoring.personalized.artist'),
            'album' => $components['album'] * (float) $this->setting('scoring.personalized.album'),
        ];
        arsort($personalFactors);
        $dominant = (string) array_key_first($personalFactors);

        if (($personalFactors[$dominant] ?? 0.0) > 0.0) {
            if ($dominant === 'genre') {
                $name = $song->genre?->name ?: $song->album?->genre?->name;

                return [
                    'code' => 'genre_affinity',
                    'label' => $name ? "Karena kamu sering mendengarkan {$name}." : 'Karena sesuai dengan genre favoritmu.',
                ];
            }

            if ($dominant === 'artist') {
                $name = $song->artist?->name;

                return [
                    'code' => 'artist_affinity',
                    'label' => $name ? "Karena kamu menyukai {$name}." : 'Karena sesuai dengan artist favoritmu.',
                ];
            }

            $title = $song->album?->title;

            return [
                'code' => 'album_affinity',
                'label' => $title ? "Karena kamu menikmati album {$title}." : 'Karena sesuai dengan album favoritmu.',
            ];
        }

        if ($components['freshness'] >= 0.5 && $components['freshness'] > $components['popularity']) {
            return ['code' => 'new_release', 'label' => 'Rilisan baru yang mungkin kamu suka.'];
        }

        if ($components['popularity'] >= 0.35) {
            return ['code' => 'popular_now', 'label' => 'Pilihan populer untuk memulai.'];
        }

        return ['code' => 'discovery', 'label' => 'Coba sesuatu yang baru.'];
    }

    private function effectiveGenreId(Song $song): ?int
    {
        $genreId = $song->genre_id ?: $song->album?->genre_id;

        return $genreId ? (int) $genreId : null;
    }

    private function setting(string $key): mixed
    {
        return data_get($this->settings, $key);
    }
}
