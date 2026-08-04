<?php

namespace Tests\Feature;

use App\Models\Artist;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthArtistOwnershipTest extends TestCase
{
    use DatabaseTransactions;

    public function test_register_creates_user_and_artist_in_one_flow(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Artist Baru',
            'email' => 'artist-baru@example.test',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.user.role', 'user')
            ->assertJsonPath('data.user.is_active', true)
            ->assertJsonPath('data.user.artist.name', 'Artist Baru');

        $userId = $response->json('data.user.id');
        $this->assertDatabaseHas('artists', [
            'user_id' => $userId,
            'name' => 'Artist Baru',
        ]);
    }

    public function test_inactive_user_cannot_login_or_use_private_endpoint(): void
    {
        $user = User::factory()->inactive()->create([
            'email' => 'inactive@example.test',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertForbidden();

        Sanctum::actingAs($user);
        $this->getJson('/api/v1/auth/me')
            ->assertForbidden()
            ->assertJsonPath('success', false);
    }

    public function test_active_user_can_login_and_receives_artist_profile(): void
    {
        $user = User::factory()->create(['email' => 'active@example.test']);
        $artist = Artist::factory()->ownedBy($user)->create(['name' => 'Artist Aktif']);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()
            ->assertJsonPath('data.user.is_active', true)
            ->assertJsonPath('data.user.artist.id', $artist->id);
    }

    public function test_dashboard_returns_shared_upload_limits(): void
    {
        $user = User::factory()->create();
        Artist::factory()->ownedBy($user)->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/studio/dashboard')
            ->assertOk()
            ->assertJsonPath('data.upload_limits.audio.max_mb', 100)
            ->assertJsonPath('data.upload_limits.audio.max_bytes', 104857600)
            ->assertJsonPath('data.upload_limits.audio.extensions.0', 'mp3')
            ->assertJsonPath('data.upload_limits.cover.max_mb', 2)
            ->assertJsonPath('data.upload_limits.cover.max_bytes', 2097152)
            ->assertJsonPath('data.upload_limits.cover.extensions.0', 'jpg');
    }

    public function test_profile_patch_upserts_missing_artist_with_user_name_fallback(): void
    {
        $user = User::factory()->create(['name' => 'Nama Awal']);
        Sanctum::actingAs($user);

        $this->patchJson('/api/v1/studio/profile', [
            'bio' => 'Profil baru.',
        ])->assertOk()
            ->assertJsonPath('data.name', 'Nama Awal')
            ->assertJsonPath('data.bio', 'Profil baru.');

        $this->assertDatabaseHas('artists', [
            'user_id' => $user->id,
            'name' => 'Nama Awal',
        ]);
        $this->assertSame(1, Artist::where('user_id', $user->id)->count());
    }
}
