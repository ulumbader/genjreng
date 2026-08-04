<?php

namespace Tests\Support;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use App\Models\Like;
use App\Models\Song;
use App\Models\User;
use Carbon\CarbonImmutable;

class RecommendationFixture
{
    /** @return array<string, mixed> */
    public static function create(): array
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $rockGenre = Genre::create(['name' => 'Recommendation Rock']);
        $jazzGenre = Genre::create(['name' => 'Recommendation Jazz']);
        $rockSongs = self::catalogForGenre($rockGenre, 'Rock', $now);
        $jazzSongs = self::catalogForGenre($jazzGenre, 'Jazz', $now);

        $rockUser = User::factory()->create(['email' => 'recommendation-rock@example.test']);
        $jazzUser = User::factory()->create(['email' => 'recommendation-jazz@example.test']);
        $mixedUser = User::factory()->create(['email' => 'recommendation-mixed@example.test']);
        $coldUser = User::factory()->create(['email' => 'recommendation-cold@example.test']);

        foreach ([0, 2, 4, 6, 8] as $index) {
            self::like($rockUser, $rockSongs[$index], $now->subDays($index));
            self::like($jazzUser, $jazzSongs[$index], $now->subDays($index));
        }

        foreach ([0, 2, 4] as $index) {
            self::like($mixedUser, $rockSongs[$index], $now->subDays($index));
            self::like($mixedUser, $jazzSongs[$index], $now->subDays($index + 1));
        }

        $nullableArtist = Artist::create([
            'name' => 'Recommendation Nullable Artist',
            'bio' => null,
            'image' => null,
        ]);
        $nullableSong = Song::create([
            'album_id' => null,
            'artist_id' => $nullableArtist->id,
            'genre_id' => null,
            'title' => 'Recommendation Nullable Song',
            'file_path' => 'songs/recommendation-nullable.mp3',
            'cover_image' => null,
            'duration' => 181,
            'track_number' => 99,
            'play_count' => 10000,
        ]);

        return compact(
            'now',
            'rockGenre',
            'jazzGenre',
            'rockSongs',
            'jazzSongs',
            'rockUser',
            'jazzUser',
            'mixedUser',
            'coldUser',
            'nullableSong',
        );
    }

    /** @return array<int, Song> */
    private static function catalogForGenre(
        Genre $genre,
        string $label,
        CarbonImmutable $now,
    ): array {
        $songs = [];

        for ($artistIndex = 1; $artistIndex <= 7; $artistIndex++) {
            $artist = Artist::create([
                'name' => "Recommendation {$label} Artist {$artistIndex}",
                'bio' => null,
                'image' => null,
            ]);
            $album = Album::create([
                'artist_id' => $artist->id,
                'genre_id' => $genre->id,
                'title' => "Recommendation {$label} Album {$artistIndex}",
                'cover_image' => null,
                'release_date' => $now->subDays($artistIndex * 10)->toDateString(),
            ]);

            for ($track = 1; $track <= 2; $track++) {
                $songs[] = Song::create([
                    'album_id' => $album->id,
                    'artist_id' => $artist->id,
                    'genre_id' => $genre->id,
                    'title' => "Recommendation {$label} {$artistIndex}-{$track}",
                    'file_path' => "songs/recommendation-{$label}-{$artistIndex}-{$track}.mp3",
                    'cover_image' => null,
                    'duration' => 180 + $track,
                    'track_number' => $track,
                    'play_count' => 100 - ($artistIndex * 2) - $track,
                ]);
            }
        }

        return $songs;
    }

    private static function like(User $user, Song $song, CarbonImmutable $createdAt): void
    {
        $like = Like::create([
            'user_id' => $user->id,
            'song_id' => $song->id,
        ]);
        $like->timestamps = false;
        $like->forceFill([
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ])->save();
    }
}
