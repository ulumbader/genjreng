<?php

namespace Tests\Feature;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminUserManagementTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_can_list_users_with_counts_and_available_artists(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();
        $artist = Artist::factory()->ownedBy($user)->create();
        $album = Album::factory()->create(['artist_id' => $artist->id]);
        Song::factory()->create(['album_id' => $album->id, 'artist_id' => $artist->id]);
        $available = Artist::factory()->unowned()->create();

        Sanctum::actingAs($admin);

        $list = $this->getJson('/api/v1/admin/users?search='.$user->email)
            ->assertOk()
            ->assertJsonPath('data.0.id', $user->id)
            ->assertJsonPath('data.0.albums_count', 1)
            ->assertJsonPath('data.0.songs_count', 1);

        $this->assertSame(1, $list->json('meta.total'));

        $this->getJson("/api/v1/admin/users/{$user->id}")
            ->assertOk()
            ->assertJsonFragment(['id' => $available->id, 'name' => $available->name]);
    }

    public function test_admin_can_assign_an_unowned_artist_once(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();
        $artist = Artist::factory()->unowned()->create();
        Sanctum::actingAs($admin);

        $this->postJson("/api/v1/admin/users/{$user->id}/assign-artist", [
            'artist_id' => $artist->id,
        ])->assertOk()->assertJsonPath('data.artist.id', $artist->id);

        $this->assertDatabaseHas('artists', [
            'id' => $artist->id,
            'user_id' => $user->id,
        ]);

        $otherArtist = Artist::factory()->unowned()->create();
        $this->postJson("/api/v1/admin/users/{$user->id}/assign-artist", [
            'artist_id' => $otherArtist->id,
        ])->assertUnprocessable();
    }

    public function test_admin_can_update_and_reactivate_user_without_changing_password_or_role(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->inactive()->create();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/v1/admin/users/{$user->id}", [
            'name' => 'Nama Diperbarui',
            'role' => 'admin',
        ])->assertUnprocessable()->assertJsonValidationErrors('role');

        $this->patchJson("/api/v1/admin/users/{$user->id}", [
            'name' => 'Nama Diperbarui',
        ])->assertOk()->assertJsonPath('data.name', 'Nama Diperbarui');

        $this->postJson("/api/v1/admin/users/{$user->id}/activate")
            ->assertOk()
            ->assertJsonPath('data.is_active', true);
    }

    public function test_deactivate_revokes_tokens(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create(['email' => 'deactivate@example.test']);
        $token = $user->createToken('test');
        Sanctum::actingAs($admin);

        $this->postJson("/api/v1/admin/users/{$user->id}/deactivate")
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $token->accessToken->id]);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'is_active' => false]);
    }

    public function test_admin_cannot_deactivate_self(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $this->postJson("/api/v1/admin/users/{$admin->id}/deactivate")
            ->assertUnprocessable();

        $this->assertDatabaseHas('users', ['id' => $admin->id, 'is_active' => true]);
    }
}
