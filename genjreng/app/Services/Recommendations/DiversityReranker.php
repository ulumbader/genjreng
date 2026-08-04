<?php

namespace App\Services\Recommendations;

use App\Models\Song;

class DiversityReranker
{
    /** @var array<string, mixed> */
    private array $settings;

    /** @param  array<string, mixed>|null  $settings */
    public function __construct(?array $settings = null)
    {
        $this->settings = $settings ?? (array) config('recommendations');
    }

    /**
     * Greedy selection with ordered relaxation. Song deduplication is never relaxed.
     *
     * @param  array<int, array<string, mixed>>  $ranked
     * @param  array<int, int>  $excludedSongIds
     * @return array<int, array<string, mixed>>
     */
    public function rerank(
        array $ranked,
        int $limit,
        array $excludedSongIds = [],
        ?int $maxPerArtist = null,
    ): array {
        if ($limit <= 0) {
            return [];
        }

        $excluded = array_fill_keys(array_map('intval', $excludedSongIds), true);
        $remaining = [];
        foreach ($ranked as $item) {
            if (! isset($item['song']) || ! $item['song'] instanceof Song) {
                continue;
            }

            $songId = (int) $item['song']->getKey();
            if (isset($excluded[$songId]) || isset($remaining[$songId])) {
                continue;
            }

            $remaining[$songId] = $item;
        }

        $selected = [];
        $artistCounts = [];
        $genreCounts = [];
        $lastAlbumId = null;
        $artistLimit = $maxPerArtist ?? (int) $this->setting('diversity.max_per_artist');
        $genreLimit = (int) $this->setting('diversity.max_per_genre');
        $avoidAdjacentAlbum = (bool) $this->setting('diversity.avoid_adjacent_album');
        $relaxationLevels = [
            ['album' => false, 'genre' => false, 'artist' => false],
            ['album' => true, 'genre' => false, 'artist' => false],
            ['album' => true, 'genre' => true, 'artist' => false],
            ['album' => true, 'genre' => true, 'artist' => true],
        ];

        foreach ($relaxationLevels as $relax) {
            foreach ($remaining as $songId => $item) {
                /** @var Song $song */
                $song = $item['song'];
                $artistId = $song->artist_id ? (int) $song->artist_id : null;
                $genreId = $song->genre_id ?: $song->album?->genre_id;
                $genreId = $genreId ? (int) $genreId : null;
                $albumId = $song->album_id ? (int) $song->album_id : null;

                if (! $relax['artist'] && $artistId && ($artistCounts[$artistId] ?? 0) >= $artistLimit) {
                    continue;
                }

                if (! $relax['genre'] && $genreId && ($genreCounts[$genreId] ?? 0) >= $genreLimit) {
                    continue;
                }

                if (
                    ! $relax['album']
                    && $avoidAdjacentAlbum
                    && $albumId
                    && $lastAlbumId === $albumId
                ) {
                    continue;
                }

                $selected[] = $item;
                unset($remaining[$songId]);

                if ($artistId) {
                    $artistCounts[$artistId] = ($artistCounts[$artistId] ?? 0) + 1;
                }
                if ($genreId) {
                    $genreCounts[$genreId] = ($genreCounts[$genreId] ?? 0) + 1;
                }
                $lastAlbumId = $albumId;

                if (count($selected) >= $limit) {
                    return $selected;
                }
            }
        }

        return $selected;
    }

    private function setting(string $key): mixed
    {
        return data_get($this->settings, $key);
    }
}
