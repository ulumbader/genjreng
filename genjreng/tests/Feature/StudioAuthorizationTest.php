<?php

namespace Tests\Feature;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudioAuthorizationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_artist_only_lists_own_albums_and_songs(): void
    {
        [$userA, $artistA] = $this->ownedArtist();
        [, $artistB] = $this->ownedArtist();
        $albumA = Album::factory()->create(['artist_id' => $artistA->id]);
        $albumB = Album::factory()->create(['artist_id' => $artistB->id]);
        $songA = Song::factory()->create(['album_id' => $albumA->id, 'artist_id' => $artistA->id]);
        $songB = Song::factory()->create(['album_id' => $albumB->id, 'artist_id' => $artistB->id]);

        Sanctum::actingAs($userA);

        $albumIds = collect($this->getJson('/api/v1/studio/albums')->assertOk()->json('data'))->pluck('id');
        $songIds = collect($this->getJson('/api/v1/studio/songs')->assertOk()->json('data'))->pluck('id');

        $this->assertTrue($albumIds->contains($albumA->id));
        $this->assertFalse($albumIds->contains($albumB->id));
        $this->assertTrue($songIds->contains($songA->id));
        $this->assertFalse($songIds->contains($songB->id));
    }

    public function test_artist_cannot_update_or_delete_other_artist_data(): void
    {
        [$userA] = $this->ownedArtist();
        [, $artistB] = $this->ownedArtist();
        $albumB = Album::factory()->create(['artist_id' => $artistB->id]);
        $songB = Song::factory()->create(['album_id' => $albumB->id, 'artist_id' => $artistB->id]);

        Sanctum::actingAs($userA);

        $this->patchJson("/api/v1/studio/albums/{$albumB->id}", ['title' => 'Bajak'])
            ->assertForbidden();
        $this->deleteJson("/api/v1/studio/songs/{$songB->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('albums', ['id' => $albumB->id, 'title' => $albumB->title]);
        $this->assertDatabaseHas('songs', ['id' => $songB->id]);
    }

    public function test_admin_gate_override_can_update_any_album_and_song(): void
    {
        $admin = User::factory()->admin()->create();
        [, $artist] = $this->ownedArtist();
        $album = Album::factory()->create(['artist_id' => $artist->id]);
        $song = Song::factory()->create(['album_id' => $album->id, 'artist_id' => $artist->id]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/v1/albums/{$album->id}", ['title' => 'Diubah Admin'])
            ->assertOk();
        $this->patchJson("/api/v1/songs/{$song->id}", ['title' => 'Lagu Admin'])
            ->assertOk();

        $this->deleteJson("/api/v1/songs/{$song->id}")->assertOk();
        $this->deleteJson("/api/v1/albums/{$album->id}")->assertOk();
        $this->assertDatabaseMissing('songs', ['id' => $song->id]);
        $this->assertDatabaseMissing('albums', ['id' => $album->id]);
    }

    public function test_studio_request_rejects_forged_artist_id(): void
    {
        Storage::fake('public');
        [$user, $artist] = $this->ownedArtist();
        [, $otherArtist] = $this->ownedArtist();
        $genre = Genre::factory()->create();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => $genre->id,
        ]);

        Sanctum::actingAs($user);

        $this->post('/api/v1/studio/songs', [
            'mode' => 'album',
            'title' => 'Tidak Boleh',
            'file_path' => UploadedFile::fake()->create('song.mp3', 50, 'audio/mpeg'),
            'duration' => 120,
            'album_id' => $album->id,
            'artist_id' => $otherArtist->id,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('artist_id');
    }

    public function test_studio_serializes_nullable_legacy_relationships_as_null(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => null,
        ]);
        $song = Song::factory()->create([
            'album_id' => null,
            'artist_id' => $artist->id,
            'genre_id' => null,
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/studio/albums')
            ->assertOk()
            ->assertJsonPath('data.0.id', $album->id)
            ->assertJsonPath('data.0.genre', null);

        $this->getJson('/api/v1/studio/songs')
            ->assertOk()
            ->assertJsonPath('data.0.id', $song->id)
            ->assertJsonPath('data.0.album', null)
            ->assertJsonPath('data.0.genre', null);
    }

    public function test_admin_song_request_rejects_album_artist_mismatch(): void
    {
        $admin = User::factory()->admin()->create();
        [, $artistA] = $this->ownedArtist();
        [, $artistB] = $this->ownedArtist();
        $album = Album::factory()->create(['artist_id' => $artistA->id]);
        $song = Song::factory()->create(['album_id' => $album->id, 'artist_id' => $artistA->id]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/v1/songs/{$song->id}", [
            'artist_id' => $artistB->id,
        ])->assertUnprocessable()->assertJsonValidationErrors('artist_id');
    }

    /**
     * @return array{User, Artist}
     */
    private function ownedArtist(): array
    {
        $user = User::factory()->create();
        $artist = Artist::factory()->ownedBy($user)->create();

        return [$user, $artist];
    }
}
