<?php

namespace Tests\Feature;

use App\Models\Album;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AlbumIndexSortingTest extends TestCase
{
    use DatabaseTransactions;

    public function test_album_index_defaults_to_latest_release_date(): void
    {
        $olderRelease = Album::factory()->create(['release_date' => '2098-01-01']);
        $newerRelease = Album::factory()->create(['release_date' => '2099-01-01']);

        $ids = collect($this->getJson('/api/v1/albums')->assertOk()->json('data'))->pluck('id');

        $this->assertLessThan($ids->search($olderRelease->id), $ids->search($newerRelease->id));
    }

    public function test_album_index_can_sort_by_latest_created_album(): void
    {
        $olderAlbum = Album::factory()->create();
        $newerAlbum = Album::factory()->create();

        $response = $this->getJson('/api/v1/albums?sort=created_at');

        $response
            ->assertOk()
            ->assertJsonPath('data.0.id', $newerAlbum->id);

        $this->assertNotSame($olderAlbum->id, $response->json('data.0.id'));
    }

    public function test_invalid_sort_falls_back_to_release_date_without_using_raw_sql_input(): void
    {
        $olderRelease = Album::factory()->create(['release_date' => '2098-01-01']);
        $newerRelease = Album::factory()->create(['release_date' => '2099-01-01']);

        $ids = collect($this->getJson('/api/v1/albums?sort=invalid')->assertOk()->json('data'))->pluck('id');

        $this->assertLessThan($ids->search($olderRelease->id), $ids->search($newerRelease->id));
    }
}
