<?php

namespace Database\Seeders;

use App\Models\Genre;
use Illuminate\Database\Seeder;

class GenreSeeder extends Seeder
{
    public function run(): void
    {
        $genres = ['Pop', 'Rock', 'Jazz', 'Hip-Hop', 'Dangdut', 'Elektronik', 'R&B', 'Klasik'];

        foreach ($genres as $genre) {
            Genre::firstOrCreate(['name' => $genre]);
        }
    }
}
