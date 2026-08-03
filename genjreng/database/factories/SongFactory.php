<?php

namespace Database\Factories;

use App\Models\Song;
use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use Illuminate\Database\Eloquent\Factories\Factory;

class SongFactory extends Factory
{
    protected $model = Song::class;

    public function definition(): array
    {
        return [
            'album_id' => Album::factory(),
            'artist_id' => Artist::factory(),
            'genre_id' => Genre::factory(),
            'title' => fake()->sentence(2),
            'file_path' => 'songs/dummy_' . fake()->uuid() . '.mp3',
            'cover_image' => null,
            'duration' => fake()->numberBetween(120, 360),
            'track_number' => fake()->numberBetween(1, 15),
            'play_count' => fake()->numberBetween(0, 5000),
        ];
    }
}
