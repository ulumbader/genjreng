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

class StudioUploadTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_quick_single_atomically_creates_album_and_song_for_logged_in_artist(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $genre = Genre::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->post('/api/v1/studio/songs', [
            'mode' => 'single',
            'title' => 'Single Baru',
            'genre_id' => $genre->id,
            'duration' => 187,
            'file_path' => UploadedFile::fake()->create('single.mp3', 100, 'audio/mpeg'),
            'cover_image' => UploadedFile::fake()->image('cover.jpg', 300, 300),
        ], ['Accept' => 'application/json']);

        $response
            ->assertCreated()
            ->assertJsonPath('data.title', 'Single Baru')
            ->assertJsonPath('data.track_number', 1)
            ->assertJsonPath('data.artist.id', $artist->id)
            ->assertJsonPath('data.album.title', 'Single Baru');

        $song = Song::findOrFail($response->json('data.id'));
        $album = Album::findOrFail($song->album_id);

        $this->assertSame($artist->id, $album->artist_id);
        $this->assertSame($artist->id, $song->artist_id);
        $this->assertNull($song->cover_image);
        Storage::disk('public')->assertExists($song->file_path);
        Storage::disk('public')->assertExists($album->cover_image);
    }

    public function test_album_mode_uses_owned_album_defaults_and_next_empty_track(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $genre = Genre::factory()->create();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => $genre->id,
        ]);
        Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'track_number' => 1,
        ]);
        Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'track_number' => 3,
        ]);
        Sanctum::actingAs($user);

        $response = $this->post('/api/v1/studio/songs', [
            'mode' => 'album',
            'album_id' => $album->id,
            'title' => 'Track Dua',
            'duration' => 200,
            'file_path' => UploadedFile::fake()->create('track-2.mp3', 100, 'audio/mpeg'),
        ], ['Accept' => 'application/json']);

        $response
            ->assertCreated()
            ->assertJsonPath('data.track_number', 2)
            ->assertJsonPath('data.genre.id', $genre->id);
    }

    public function test_album_mode_rejects_album_owned_by_another_artist_before_storing_file(): void
    {
        [$user] = $this->ownedArtist();
        [, $otherArtist] = $this->ownedArtist();
        $album = Album::factory()->create(['artist_id' => $otherArtist->id]);
        Sanctum::actingAs($user);

        $this->post('/api/v1/studio/songs', [
            'mode' => 'album',
            'album_id' => $album->id,
            'title' => 'Bukan Milik Saya',
            'duration' => 120,
            'file_path' => UploadedFile::fake()->create('forbidden.mp3', 100, 'audio/mpeg'),
        ], ['Accept' => 'application/json'])->assertForbidden();

        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_invalid_and_oversized_audio_are_rejected(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $album = Album::factory()->create(['artist_id' => $artist->id]);
        Sanctum::actingAs($user);

        $this->post('/api/v1/studio/songs', [
            'mode' => 'album',
            'album_id' => $album->id,
            'title' => 'Invalid',
            'duration' => 120,
            'file_path' => UploadedFile::fake()->create('invalid.txt', 5, 'text/plain'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file_path');

        $this->post('/api/v1/studio/songs', [
            'mode' => 'album',
            'album_id' => $album->id,
            'title' => 'Terlalu Besar',
            'duration' => 120,
            'file_path' => UploadedFile::fake()->create('large.mp3', 102401, 'audio/mpeg'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file_path');
    }

    public function test_upload_size_boundaries_match_shared_config(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $genre = Genre::factory()->create();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => $genre->id,
        ]);
        Sanctum::actingAs($user);

        $this->assertSame(102400, config('uploads.audio.max_kilobytes'));
        $this->assertSame(2048, config('uploads.cover.max_kilobytes'));

        $this->post('/api/v1/studio/songs', [
            'mode' => 'album',
            'album_id' => $album->id,
            'title' => 'Tepat Seratus MB',
            'duration' => 120,
            'file_path' => UploadedFile::fake()->create('boundary.mp3', 102400, 'audio/mpeg'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->post('/api/v1/studio/songs', [
            'mode' => 'album',
            'album_id' => $album->id,
            'title' => 'Lewat Satu KB',
            'duration' => 120,
            'file_path' => UploadedFile::fake()->create('oversized.mp3', 102401, 'audio/mpeg'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file_path');

        $this->post('/api/v1/studio/songs', [
            'mode' => 'single',
            'title' => 'Cover Terlalu Besar',
            'genre_id' => $genre->id,
            'duration' => 120,
            'file_path' => UploadedFile::fake()->create('cover-limit.mp3', 10, 'audio/mpeg'),
            'cover_image' => UploadedFile::fake()->image('oversized-cover.jpg')->size(2049),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover_image');
    }

    public function test_replacing_audio_requires_duration_and_method_spoof_patch_works(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $album = Album::factory()->create(['artist_id' => $artist->id]);
        $song = Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'file_path' => 'songs/old.mp3',
        ]);
        Storage::disk('public')->put($song->file_path, 'old');
        Sanctum::actingAs($user);

        $this->post("/api/v1/studio/songs/{$song->id}", [
            '_method' => 'PATCH',
            'file_path' => UploadedFile::fake()->create('replacement.mp3', 50, 'audio/mpeg'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('duration');

        $response = $this->post("/api/v1/studio/songs/{$song->id}", [
            '_method' => 'PATCH',
            'title' => 'Versi Baru',
            'duration' => 155,
            'file_path' => UploadedFile::fake()->create('replacement.mp3', 50, 'audio/mpeg'),
        ], ['Accept' => 'application/json']);

        $response->assertOk()->assertJsonPath('data.title', 'Versi Baru');
        $updatedSong = $song->fresh();
        Storage::disk('public')->assertMissing('songs/old.mp3');
        Storage::disk('public')->assertExists($updatedSong->file_path);
        $this->assertNotSame('songs/old.mp3', $updatedSong->file_path);
    }

    public function test_clearing_song_genre_makes_it_follow_the_album_genre(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $albumGenre = Genre::factory()->create();
        $overrideGenre = Genre::factory()->create();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => $albumGenre->id,
        ]);
        $song = Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'genre_id' => $overrideGenre->id,
        ]);
        Sanctum::actingAs($user);

        $this->post("/api/v1/studio/songs/{$song->id}", [
            '_method' => 'PATCH',
            'genre_id' => '',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.genre.id', $albumGenre->id);

        $this->assertSame($albumGenre->id, $song->fresh()->genre_id);
    }

    public function test_delete_removes_only_target_song_files(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $album = Album::factory()->create(['artist_id' => $artist->id]);
        $target = Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'file_path' => 'songs/target.mp3',
            'cover_image' => 'song-covers/target.jpg',
            'track_number' => 1,
        ]);
        $other = Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'file_path' => 'songs/other.mp3',
            'cover_image' => 'song-covers/other.jpg',
            'track_number' => 2,
        ]);

        foreach ([$target->file_path, $target->cover_image, $other->file_path, $other->cover_image] as $path) {
            Storage::disk('public')->put($path, 'content');
        }

        Sanctum::actingAs($user);
        $this->deleteJson("/api/v1/studio/songs/{$target->id}")->assertOk();

        Storage::disk('public')->assertMissing($target->file_path);
        Storage::disk('public')->assertMissing($target->cover_image);
        Storage::disk('public')->assertExists($other->file_path);
        Storage::disk('public')->assertExists($other->cover_image);
        $this->assertDatabaseHas('songs', ['id' => $other->id]);
    }

    public function test_album_with_songs_cannot_be_deleted_from_studio(): void
    {
        [$user, $artist] = $this->ownedArtist();
        $album = Album::factory()->create(['artist_id' => $artist->id]);
        Song::factory()->create(['album_id' => $album->id, 'artist_id' => $artist->id]);
        Sanctum::actingAs($user);

        $this->deleteJson("/api/v1/studio/albums/{$album->id}")
            ->assertStatus(409);
        $this->assertDatabaseHas('albums', ['id' => $album->id]);
    }

    public function test_album_multipart_create_update_and_delete_manage_cover_lifecycle(): void
    {
        [$user] = $this->ownedArtist();
        $genre = Genre::factory()->create();
        Sanctum::actingAs($user);

        $created = $this->post('/api/v1/studio/albums', [
            'title' => 'Album Studio',
            'genre_id' => $genre->id,
            'cover_image' => UploadedFile::fake()->image('old-cover.jpg', 300, 300),
        ], ['Accept' => 'application/json'])->assertCreated();

        $album = Album::findOrFail($created->json('data.id'));
        $oldCover = $album->cover_image;
        Storage::disk('public')->assertExists($oldCover);

        $updated = $this->post("/api/v1/studio/albums/{$album->id}", [
            '_method' => 'PATCH',
            'title' => 'Album Studio Baru',
            'cover_image' => UploadedFile::fake()->image('new-cover.jpg', 300, 300),
        ], ['Accept' => 'application/json'])->assertOk();

        $newCover = $album->fresh()->cover_image;
        $updated->assertJsonPath('data.title', 'Album Studio Baru');
        Storage::disk('public')->assertMissing($oldCover);
        Storage::disk('public')->assertExists($newCover);

        $this->deleteJson("/api/v1/studio/albums/{$album->id}")->assertOk();
        Storage::disk('public')->assertMissing($newCover);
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
