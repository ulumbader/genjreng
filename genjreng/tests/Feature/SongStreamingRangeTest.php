<?php

namespace Tests\Feature;

use App\Models\Song;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SongStreamingRangeTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_range_response_streams_only_requested_bytes(): void
    {
        $song = Song::factory()->create(['file_path' => 'songs/range.mp3']);
        Storage::disk('public')->put($song->file_path, '0123456789');

        $response = $this->withHeader('Range', 'bytes=2-5')
            ->get("/api/v1/songs/{$song->id}/stream");

        $response
            ->assertStatus(206)
            ->assertHeader('Content-Length', '4')
            ->assertHeader('Content-Range', 'bytes 2-5/10')
            ->assertHeader('Accept-Ranges', 'bytes');
        $this->assertSame('2345', $response->streamedContent());
    }

    public function test_suffix_range_and_invalid_range_are_handled(): void
    {
        $song = Song::factory()->create(['file_path' => 'songs/range.mp3']);
        Storage::disk('public')->put($song->file_path, '0123456789');

        $suffix = $this->withHeader('Range', 'bytes=-3')
            ->get("/api/v1/songs/{$song->id}/stream")
            ->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 7-9/10');
        $this->assertSame('789', $suffix->streamedContent());

        $this->withHeader('Range', 'bytes=20-30')
            ->getJson("/api/v1/songs/{$song->id}/stream")
            ->assertStatus(416)
            ->assertJsonPath('success', false)
            ->assertHeader('Content-Range', 'bytes */10');
    }
}
