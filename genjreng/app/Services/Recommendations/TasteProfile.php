<?php

namespace App\Services\Recommendations;

use Carbon\CarbonImmutable;

class TasteProfile
{
    /**
     * @param  array<int, float>  $genreAffinity
     * @param  array<int, float>  $artistAffinity
     * @param  array<int, float>  $albumAffinity
     * @param  array<int, int>  $interactedSongIds
     * @param  array<int, CarbonImmutable>  $recentlyPlayedAt
     * @param  array<int, int>  $likedSongIds
     * @param  array<int, int>  $playlistSongIds
     */
    public function __construct(
        public array $genreAffinity,
        public array $artistAffinity,
        public array $albumAffinity,
        public array $interactedSongIds,
        public array $recentlyPlayedAt,
        public int $distinctSignalSongCount,
        public float $confidence,
        public ?int $topGenreId,
        public ?string $topGenreName,
        public ?int $topArtistId,
        public ?string $topArtistName,
        public ?int $topAlbumId,
        public ?string $topAlbumTitle,
        public array $likedSongIds,
        public array $playlistSongIds,
    ) {}

    public static function empty(): self
    {
        return new self([], [], [], [], [], 0, 0.0, null, null, null, null, null, null, [], []);
    }
}
