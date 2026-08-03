<?php

namespace Database\Seeders;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use Illuminate\Database\Seeder;

class AlbumSeeder extends Seeder
{
    public function run(): void
    {
        $artists = Artist::all();
        $genres = Genre::all();

        foreach ($artists as $artist) {
            $albumCount = fake()->numberBetween(2, 3);

            for ($i = 0; $i < $albumCount; $i++) {
                Album::factory()->create([
                    'artist_id' => $artist->id,
                    'genre_id' => $genres->random()->id,
                ]);
            }
        }
    }
}
