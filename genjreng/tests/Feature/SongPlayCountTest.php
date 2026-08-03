<?php

namespace Tests\Feature;

use App\Models\Song;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class SongPlayCountTest extends TestCase
{
    use DatabaseTransactions;

    public function test_public_play_endpoint_increments_play_count_atomically(): void
    {
        $song = Song::factory()->create(['play_count' => 7]);

        $this->postJson("/api/v1/songs/{$song->id}/play")
            ->assertOk()
            ->assertJsonPath('data.song_id', $song->id)
            ->assertJsonPath('data.play_count', 8);

        $this->assertDatabaseHas('songs', [
            'id' => $song->id,
            'play_count' => 8,
        ]);
    }

    public function test_play_endpoint_returns_not_found_for_unknown_song(): void
    {
        $this->postJson('/api/v1/songs/999999/play')->assertNotFound();
    }
}
