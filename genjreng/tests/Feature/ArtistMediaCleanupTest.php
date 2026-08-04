<?php

namespace Tests\Feature;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ArtistMediaCleanupTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_admin_artist_delete_cleans_child_media_without_touching_other_references(): void
    {
        $admin = User::factory()->admin()->create();
        $target = Artist::factory()->create(['image' => 'artists/target.jpg']);
        $targetAlbum = Album::factory()->create([
            'artist_id' => $target->id,
            'cover_image' => 'albums/target.jpg',
        ]);
        $targetSong = Song::factory()->create([
            'artist_id' => $target->id,
            'album_id' => $targetAlbum->id,
            'file_path' => 'songs/target.mp3',
            'cover_image' => 'song-covers/shared.jpg',
        ]);

        $other = Artist::factory()->create(['image' => 'artists/other.jpg']);
        $otherAlbum = Album::factory()->create([
            'artist_id' => $other->id,
            'cover_image' => 'song-covers/shared.jpg',
        ]);
        $otherSong = Song::factory()->create([
            'artist_id' => $other->id,
            'album_id' => $otherAlbum->id,
            'file_path' => 'songs/other.mp3',
            'cover_image' => 'song-covers/other.jpg',
        ]);

        foreach ([
            $target->image,
            $targetAlbum->cover_image,
            $targetSong->file_path,
            $targetSong->cover_image,
            $other->image,
            $otherSong->file_path,
            $otherSong->cover_image,
        ] as $path) {
            Storage::disk('public')->put($path, 'content');
        }

        Sanctum::actingAs($admin);
        $this->deleteJson("/api/v1/artists/{$target->id}")->assertOk();

        $this->assertDatabaseMissing('artists', ['id' => $target->id]);
        $this->assertDatabaseMissing('albums', ['id' => $targetAlbum->id]);
        $this->assertDatabaseMissing('songs', ['id' => $targetSong->id]);
        Storage::disk('public')->assertMissing('artists/target.jpg');
        Storage::disk('public')->assertMissing('albums/target.jpg');
        Storage::disk('public')->assertMissing('songs/target.mp3');

        Storage::disk('public')->assertExists('song-covers/shared.jpg');
        Storage::disk('public')->assertExists('artists/other.jpg');
        Storage::disk('public')->assertExists('songs/other.mp3');
        Storage::disk('public')->assertExists('song-covers/other.jpg');
        $this->assertDatabaseHas('artists', ['id' => $other->id]);
        $this->assertDatabaseHas('songs', ['id' => $otherSong->id]);
    }
}
