<?php

namespace Tests\Feature;

use App\Models\Song;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class SongIndexPaginationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_song_index_is_paginated_with_newest_song_first(): void
    {
        $olderSong = Song::factory()->create();
        $newerSong = Song::factory()->create();

        $response = $this->getJson('/api/v1/songs');

        $response
            ->assertOk()
            ->assertJsonPath('data.0.id', $newerSong->id)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 20);

        $this->assertNotSame($olderSong->id, $response->json('data.0.id'));
    }
}
