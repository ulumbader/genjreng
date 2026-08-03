<?php

namespace Database\Seeders;

use App\Models\Album;
use App\Models\Song;
use Illuminate\Database\Seeder;

class SongSeeder extends Seeder
{
    public function run(): void
    {
        $albums = Album::all();

        foreach ($albums as $album) {
            $songCount = fake()->numberBetween(5, 8);

            for ($track = 1; $track <= $songCount; $track++) {
                Song::factory()->create([
                    'album_id' => $album->id,
                    'artist_id' => $album->artist_id,
                    'genre_id' => $album->genre_id,
                    'track_number' => $track,
                ]);
            }
        }
    }
}
