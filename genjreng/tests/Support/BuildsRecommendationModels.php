<?php

namespace Tests\Support;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use App\Models\Song;
use App\Services\Recommendations\TasteProfile;
use Carbon\CarbonImmutable;

trait BuildsRecommendationModels
{
    protected function recommendationSong(
        int $id,
        int $artistId,
        ?int $genreId,
        ?int $albumId,
        int $playCount = 0,
        ?CarbonImmutable $releaseDate = null,
        bool $directGenre = true,
    ): Song {
        $artist = new Artist(['name' => "Artist {$artistId}"]);
        $artist->setAttribute('id', $artistId);

        $genre = null;
        if ($genreId) {
            $genre = new Genre(['name' => "Genre {$genreId}"]);
            $genre->setAttribute('id', $genreId);
        }

        $album = null;
        if ($albumId) {
            $album = new Album([
                'artist_id' => $artistId,
                'genre_id' => $genreId,
                'title' => "Album {$albumId}",
                'release_date' => $releaseDate,
            ]);
            $album->setAttribute('id', $albumId);
            $album->setRelation('artist', $artist);
            $album->setRelation('genre', $genre);
        }

        $song = new Song([
            'artist_id' => $artistId,
            'genre_id' => $directGenre ? $genreId : null,
            'album_id' => $albumId,
            'title' => "Song {$id}",
            'file_path' => "songs/{$id}.mp3",
            'duration' => 180,
            'track_number' => 1,
            'play_count' => $playCount,
        ]);
        $song->setAttribute('id', $id);
        $song->setAttribute('created_at', $releaseDate ?? CarbonImmutable::parse('2026-08-01T00:00:00Z'));
        $song->setRelation('artist', $artist);
        $song->setRelation('album', $album);
        $song->setRelation('genre', $directGenre ? $genre : null);

        return $song;
    }

    /**
     * @param  array<int, float>  $genres
     * @param  array<int, float>  $artists
     * @param  array<int, float>  $albums
     * @param  array<int, CarbonImmutable>  $recentlyPlayedAt
     * @param  array<int, int>  $likedSongIds
     * @param  array<int, int>  $playlistSongIds
     */
    protected function recommendationProfile(
        float $confidence,
        array $genres = [],
        array $artists = [],
        array $albums = [],
        array $recentlyPlayedAt = [],
        array $likedSongIds = [],
        array $playlistSongIds = [],
    ): TasteProfile {
        return new TasteProfile(
            $genres,
            $artists,
            $albums,
            array_values(array_unique(array_merge($likedSongIds, $playlistSongIds, array_keys($recentlyPlayedAt)))),
            $recentlyPlayedAt,
            (int) round($confidence * 5),
            $confidence,
            $genres === [] ? null : (int) array_key_first($genres),
            $genres === [] ? null : 'Top Genre',
            $artists === [] ? null : (int) array_key_first($artists),
            $artists === [] ? null : 'Top Artist',
            $albums === [] ? null : (int) array_key_first($albums),
            $albums === [] ? null : 'Top Album',
            $likedSongIds,
            $playlistSongIds,
        );
    }
}
