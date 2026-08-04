<?php

namespace App\Services\Recommendations;

use App\Models\Song;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class CandidateProvider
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

    /** @return Collection<int, Song> */
    public function provide(
        int $userId,
        TasteProfile $profile,
        string $explorationDate,
    ): Collection {
        $maxPool = max(1, (int) $this->setting('candidates.max_pool'));
        $baseQuery = $this->validSongQuery();

        if ((clone $baseQuery)->count() <= $maxPool) {
            $candidateIds = (clone $baseQuery)->orderBy('id')->pluck('id')->all();
        } else {
            $candidateIds = $this->candidateIdsForLargeCatalog(
                $baseQuery,
                $userId,
                $profile,
                $explorationDate,
                $maxPool,
            );
        }

        if ($candidateIds === []) {
            return collect();
        }

        return Song::query()
            ->with(['artist', 'album.artist', 'album.genre', 'genre'])
            ->whereIn('id', $candidateIds)
            ->whereNotNull('file_path')
            ->where('file_path', '<>', '')
            ->get();
    }

    /**
     * @return array<int, int>
     */
    private function candidateIdsForLargeCatalog(
        Builder $baseQuery,
        int $userId,
        TasteProfile $profile,
        string $explorationDate,
        int $maxPool,
    ): array {
        // Reserve room for every source, including deterministic exploration,
        // before the final popularity fill reaches the pool ceiling.
        $sourceLimit = min(
            max(1, (int) $this->setting('candidates.source_limit')),
            max(1, intdiv($maxPool, 6)),
        );
        $topDimensions = max(1, (int) $this->setting('candidates.top_dimensions'));
        $candidateIds = [];

        $topGenreIds = $this->topAffinityIds($profile->genreAffinity, $topDimensions);
        if ($topGenreIds !== []) {
            $this->addIds($candidateIds, (clone $baseQuery)
                ->where(function (Builder $query) use ($topGenreIds): void {
                    $query->whereIn('genre_id', $topGenreIds)
                        ->orWhere(function (Builder $fallbackQuery) use ($topGenreIds): void {
                            $fallbackQuery->whereNull('genre_id')
                                ->whereHas('album', fn (Builder $albumQuery) => $albumQuery->whereIn('genre_id', $topGenreIds));
                        });
                })
                ->orderByDesc('play_count')
                ->limit($sourceLimit)
                ->pluck('id'));
        }

        $topArtistIds = $this->topAffinityIds($profile->artistAffinity, $topDimensions);
        if ($topArtistIds !== []) {
            $this->addIds($candidateIds, (clone $baseQuery)
                ->whereIn('artist_id', $topArtistIds)
                ->orderByDesc('play_count')
                ->limit($sourceLimit)
                ->pluck('id'));
        }

        $topAlbumIds = $this->topAffinityIds($profile->albumAffinity, $topDimensions);
        if ($topAlbumIds !== []) {
            $this->addIds($candidateIds, (clone $baseQuery)
                ->whereIn('album_id', $topAlbumIds)
                ->orderByDesc('play_count')
                ->limit($sourceLimit)
                ->pluck('id'));
        }

        $this->addIds($candidateIds, (clone $baseQuery)
            ->orderByDesc('play_count')
            ->orderByDesc('id')
            ->limit($sourceLimit)
            ->pluck('id'));

        $this->addIds($candidateIds, (clone $baseQuery)
            ->leftJoin('albums', 'albums.id', '=', 'songs.album_id')
            ->select('songs.id')
            ->orderByRaw('COALESCE(albums.release_date, DATE(songs.created_at)) DESC')
            ->orderByDesc('songs.id')
            ->limit($sourceLimit)
            ->pluck('songs.id'));

        $scanLimit = max($sourceLimit, (int) $this->setting('candidates.exploration_scan_limit'));
        $explorationIds = (clone $baseQuery)
            ->orderByDesc('id')
            ->limit($scanLimit)
            ->pluck('id')
            ->map(fn (mixed $id): int => (int) $id)
            ->all();
        $version = (string) $this->setting('algorithm_version');

        usort($explorationIds, function (int $left, int $right) use ($userId, $explorationDate, $version): int {
            $leftScore = $this->explorationScorer->score($userId, $left, $explorationDate, $version);
            $rightScore = $this->explorationScorer->score($userId, $right, $explorationDate, $version);

            return $rightScore <=> $leftScore ?: ($left <=> $right);
        });

        $this->addIds($candidateIds, collect(array_slice($explorationIds, 0, $sourceLimit)));

        if (count($candidateIds) < $maxPool) {
            $this->addIds($candidateIds, (clone $baseQuery)
                ->whereNotIn('id', array_keys($candidateIds))
                ->orderByDesc('play_count')
                ->orderByDesc('id')
                ->limit($maxPool - count($candidateIds))
                ->pluck('id'));
        }

        return array_slice(array_values($candidateIds), 0, $maxPool);
    }

    private function validSongQuery(): Builder
    {
        return Song::query()
            ->whereNotNull('file_path')
            ->where('file_path', '<>', '');
    }

    /**
     * @param  array<int, int>  $target
     * @param  Collection<int, mixed>  $ids
     */
    private function addIds(array &$target, Collection $ids): void
    {
        foreach ($ids as $id) {
            $target[(int) $id] = (int) $id;
        }
    }

    /**
     * @param  array<int, float>  $affinity
     * @return array<int, int>
     */
    private function topAffinityIds(array $affinity, int $limit): array
    {
        uksort($affinity, function (int|string $left, int|string $right) use ($affinity): int {
            return $affinity[$right] <=> $affinity[$left] ?: ((int) $left <=> (int) $right);
        });

        return array_map('intval', array_slice(array_keys($affinity), 0, $limit));
    }

    private function setting(string $key): mixed
    {
        return data_get($this->settings, $key);
    }
}
