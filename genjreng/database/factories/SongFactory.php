<?php

namespace Database\Factories;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use App\Models\Song;
use Illuminate\Database\Eloquent\Factories\Factory;

class SongFactory extends Factory
{
    protected $model = Song::class;

    public function configure(): static
    {
        return $this->afterMaking(function (Song $song): void {
            if (! $song->album_id) {
                return;
            }

            $album = Album::find($song->album_id);
            if ($album) {
                $song->artist_id = $album->artist_id;
                $song->genre_id ??= $album->genre_id;
            }
        });
    }

    public function definition(): array
    {
        return [
            'album_id' => Album::factory(),
            'artist_id' => Artist::factory(),
            'genre_id' => Genre::factory(),
            'title' => fake()->sentence(2),
            'file_path' => 'songs/dummy_'.fake()->uuid().'.mp3',
            'cover_image' => null,
            'duration' => fake()->numberBetween(120, 360),
            'track_number' => fake()->numberBetween(1, 15),
            'play_count' => fake()->numberBetween(0, 5000),
        ];
    }
}
