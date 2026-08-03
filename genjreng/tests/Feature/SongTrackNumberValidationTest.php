<?php

namespace Tests\Feature;

use App\Http\Requests\StoreSongRequest;
use App\Http\Requests\UpdateSongRequest;
use App\Models\Album;
use App\Models\Song;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Validator;
use Tests\TestCase;

class SongTrackNumberValidationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_store_rejects_a_track_number_already_used_in_the_album(): void
    {
        $song = Song::factory()->create(['track_number' => 3]);
        $request = StoreSongRequest::create('/', 'POST', ['album_id' => $song->album_id]);

        $validator = Validator::make(
            ['track_number' => 3],
            ['track_number' => $request->rules()['track_number']],
        );

        $this->assertTrue($validator->fails());
    }

    public function test_store_allows_the_same_track_number_in_a_different_album(): void
    {
        $song = Song::factory()->create(['track_number' => 3]);
        $otherAlbum = Album::factory()->create();
        $request = StoreSongRequest::create('/', 'POST', ['album_id' => $otherAlbum->id]);

        $validator = Validator::make(
            ['track_number' => 3],
            ['track_number' => $request->rules()['track_number']],
        );

        $this->assertFalse($validator->fails());
    }

    public function test_update_ignores_the_song_being_edited(): void
    {
        $song = Song::factory()->create(['track_number' => 3]);
        $request = UpdateSongRequest::create('/', 'PATCH');
        $request->setRouteResolver(fn () => new class($song)
        {
            public function __construct(private Song $song)
            {
            }

            public function parameter(string $key): ?Song
            {
                return $key === 'song' ? $this->song : null;
            }
        });

        $validator = Validator::make(
            ['track_number' => 3],
            ['track_number' => $request->rules()['track_number']],
        );

        $this->assertFalse($validator->fails());
    }
}
