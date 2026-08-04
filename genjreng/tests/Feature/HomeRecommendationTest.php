<?php

namespace Tests\Feature;

use App\Models\Playlist;
use App\Models\User;
use App\Services\Recommendations\RecommendationCache;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\Sanctum;
use Tests\Support\RecommendationFixture;
use Tests\TestCase;

class HomeRecommendationTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::connection()->getDatabaseName() !== 'genjreng_testing') {
            throw new \RuntimeException('Recommendation feature tests must only run on genjreng_testing.');
        }

        CarbonImmutable::setTestNow(CarbonImmutable::parse('2026-08-04T08:00:00Z'));
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();

        parent::tearDown();
    }

    public function test_endpoint_requires_authentication_and_rejects_inactive_user(): void
    {
        $this->getJson('/api/v1/recommendations/home')->assertUnauthorized();

        $inactiveUser = User::factory()->inactive()->create();
        Sanctum::actingAs($inactiveUser);

        $this->getJson('/api/v1/recommendations/home')->assertForbidden();

        Sanctum::actingAs(User::factory()->admin()->create());
        $this->getJson('/api/v1/recommendations/home')->assertOk();
    }

    public function test_guest_without_json_accept_header_receives_api_401_wrapper(): void
    {
        $this->get('/api/v1/recommendations/home')
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Anda belum login.');
    }

    public function test_cold_start_contract_ignores_forged_user_id_and_serializes_nullable_relations(): void
    {
        $fixture = RecommendationFixture::create();
        Sanctum::actingAs($fixture['coldUser']);
        $cache = app(RecommendationCache::class);
        Cache::put($cache->key($fixture['coldUser']->id), [
            'strategy' => 'cold_start',
            'algorithm_version' => 'hybrid-content-v1',
            'generated_at' => 'corrupt',
            'sections' => [['key' => 'bad']],
            '_feature_enabled' => true,
        ]);

        $response = $this->getJson('/api/v1/recommendations/home?user_id='.$fixture['rockUser']->id)
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('message', 'Rekomendasi beranda berhasil diambil.')
            ->assertJsonPath('data.strategy', 'cold_start')
            ->assertJsonPath('data.algorithm_version', 'hybrid-content-v1')
            ->assertJsonStructure([
                'data' => [
                    'request_id',
                    'strategy',
                    'algorithm_version',
                    'generated_at',
                    'sections' => [
                        '*' => [
                            'key',
                            'title',
                            'subtitle',
                            'items' => [
                                '*' => [
                                    'song' => ['id', 'title', 'duration', 'track_number', 'play_count', 'stream_url', 'cover_image', 'artist', 'album', 'genre'],
                                    'reason' => ['code', 'label'],
                                ],
                            ],
                        ],
                    ],
                ],
            ]);

        $items = $this->items($response->json('data.sections'));
        $nullable = collect($items)->first(fn (array $item): bool => $item['song']['id'] === $fixture['nullableSong']->id);

        $this->assertNotNull($nullable);
        $this->assertNull($nullable['song']['album']);
        $this->assertNull($nullable['song']['genre']);
        $this->assertNull($nullable['song']['cover_image']);
        $this->assertIsInt($nullable['song']['duration']);
        $this->assertIsInt($nullable['song']['track_number']);
        $songIds = $this->songIds($response->json('data.sections'));
        $this->assertSame($songIds, array_values(array_unique($songIds)));
        $this->assertNotSame('corrupt', $response->json('data.generated_at'));
        $this->assertDoesNotMatchRegularExpression('/"score"\s*:/', $response->getContent());
        $this->assertStringNotContainsString($fixture['rockUser']->email, $response->getContent());
    }

    public function test_users_with_different_signals_receive_different_rankings_and_isolated_caches(): void
    {
        $fixture = RecommendationFixture::create();
        $cache = app(RecommendationCache::class);

        Sanctum::actingAs($fixture['rockUser']);
        $rockResponse = $this->getJson('/api/v1/recommendations/home')->assertOk();
        Sanctum::actingAs($fixture['jazzUser']);
        $jazzResponse = $this->getJson('/api/v1/recommendations/home')->assertOk();

        $this->assertSame('personalized', $rockResponse->json('data.strategy'));
        $this->assertSame('personalized', $jazzResponse->json('data.strategy'));
        $rockSongIds = $this->songIds($rockResponse->json('data.sections'));
        $this->assertSame($rockSongIds, array_values(array_unique($rockSongIds)));
        $this->assertNotSame(
            array_slice($rockSongIds, 0, 5),
            array_slice($this->songIds($jazzResponse->json('data.sections')), 0, 5),
        );
        $this->assertGreaterThanOrEqual(3, collect(array_slice($this->items($rockResponse->json('data.sections')), 0, 5))
            ->where('song.genre.id', $fixture['rockGenre']->id)
            ->count());
        $this->assertGreaterThanOrEqual(3, collect(array_slice($this->items($jazzResponse->json('data.sections')), 0, 5))
            ->where('song.genre.id', $fixture['jazzGenre']->id)
            ->count());
        $this->assertNotSame($cache->key($fixture['rockUser']->id), $cache->key($fixture['jazzUser']->id));
        $this->assertTrue(Cache::has($cache->key($fixture['rockUser']->id)));
        $this->assertTrue(Cache::has($cache->key($fixture['jazzUser']->id)));

        Sanctum::actingAs($fixture['rockUser']);
        $warmResponse = $this->getJson('/api/v1/recommendations/home')->assertOk();
        $this->assertNotSame($rockResponse->json('data.request_id'), $warmResponse->json('data.request_id'));
        $this->assertSame($rockResponse->json('data.generated_at'), $warmResponse->json('data.generated_at'));
        $this->assertSame($this->songIds($rockResponse->json('data.sections')), $this->songIds($warmResponse->json('data.sections')));

        Sanctum::actingAs($fixture['mixedUser']);
        $mixedItems = array_slice($this->items($this->getJson('/api/v1/recommendations/home')->assertOk()->json('data.sections')), 0, 10);
        $mixedGenreIds = collect($mixedItems)->pluck('song.genre.id')->unique()->all();
        $this->assertContains($fixture['rockGenre']->id, $mixedGenreIds);
        $this->assertContains($fixture['jazzGenre']->id, $mixedGenreIds);
    }

    public function test_like_and_unlike_invalidate_only_authenticated_user_cache(): void
    {
        $fixture = RecommendationFixture::create();
        $cache = app(RecommendationCache::class);
        $key = $cache->key($fixture['coldUser']->id);
        $otherKey = $cache->key($fixture['rockUser']->id);
        Sanctum::actingAs($fixture['rockUser']);
        $this->getJson('/api/v1/recommendations/home')->assertOk();
        Sanctum::actingAs($fixture['coldUser']);

        $this->getJson('/api/v1/recommendations/home')->assertOk();
        $this->assertTrue(Cache::has($key));
        $stalePayload = Cache::get($key);
        $oldGeneration = $cache->generation($fixture['coldUser']->id);

        $this->postJson('/api/v1/likes', ['song_id' => $fixture['rockSongs'][0]->id])
            ->assertCreated();
        $this->assertFalse(Cache::has($key));
        $this->assertTrue(Cache::has($otherKey));
        $newGeneration = $cache->generation($fixture['coldUser']->id);
        $this->assertNotSame($oldGeneration, $newGeneration);
        $this->assertFalse($cache->putIfGenerationUnchanged(
            $fixture['coldUser']->id,
            $stalePayload,
            $oldGeneration,
        ));
        $this->assertFalse(Cache::has($key));

        $this->getJson('/api/v1/recommendations/home')
            ->assertOk()
            ->assertJsonPath('data.strategy', 'sparse_profile');
        $this->postJson('/api/v1/likes', ['song_id' => $fixture['rockSongs'][0]->id])
            ->assertOk()
            ->assertJsonPath('data.liked', false);
        $this->assertFalse(Cache::has($key));
    }

    public function test_likes_index_honors_bounded_per_page_query(): void
    {
        $fixture = RecommendationFixture::create();
        Sanctum::actingAs($fixture['rockUser']);

        $this->getJson('/api/v1/likes?per_page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.total', 5);

        $this->getJson('/api/v1/likes?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');
    }

    public function test_playlist_add_remove_and_destroy_invalidate_cache_but_reorder_does_not_change_taste(): void
    {
        $fixture = RecommendationFixture::create();
        $user = $fixture['coldUser'];
        $cache = app(RecommendationCache::class);
        $key = $cache->key($user->id);
        $playlist = Playlist::factory()->for($user)->create();

        Sanctum::actingAs($fixture['rockUser']);
        $this->postJson("/api/v1/playlists/{$playlist->id}/songs", ['song_id' => 999999])
            ->assertForbidden();

        Sanctum::actingAs($user);

        $this->getJson('/api/v1/recommendations/home')->assertOk();
        $this->postJson("/api/v1/playlists/{$playlist->id}/songs", ['song_id' => $fixture['rockSongs'][0]->id])
            ->assertOk();
        $this->assertFalse(Cache::has($key));

        $this->getJson('/api/v1/recommendations/home')->assertOk();
        $this->putJson("/api/v1/playlists/{$playlist->id}/reorder", [
            'songs' => [['song_id' => $fixture['rockSongs'][0]->id, 'position' => 1]],
        ])->assertOk();
        $this->assertTrue(Cache::has($key));

        $this->deleteJson("/api/v1/playlists/{$playlist->id}/songs/{$fixture['rockSongs'][0]->id}")
            ->assertOk();
        $this->assertFalse(Cache::has($key));

        $playlist->songs()->attach($fixture['jazzSongs'][0]->id, ['position' => 1]);
        $this->getJson('/api/v1/recommendations/home')->assertOk();
        $this->deleteJson("/api/v1/playlists/{$playlist->id}")->assertOk();
        $this->assertFalse(Cache::has($key));
    }

    public function test_qualified_history_write_invalidates_cache(): void
    {
        $fixture = RecommendationFixture::create();
        $cache = app(RecommendationCache::class);
        $key = $cache->key($fixture['coldUser']->id);
        Sanctum::actingAs($fixture['coldUser']);

        $this->getJson('/api/v1/recommendations/home')->assertOk();
        $this->postJson('/api/v1/history', ['song_id' => $fixture['jazzSongs'][0]->id])
            ->assertCreated();

        $this->assertFalse(Cache::has($key));
    }

    public function test_feature_flag_off_returns_popular_fallback_with_same_safe_contract(): void
    {
        config()->set('recommendations.enabled', false);
        $fixture = RecommendationFixture::create();
        Sanctum::actingAs($fixture['rockUser']);

        $response = $this->getJson('/api/v1/recommendations/home')
            ->assertOk()
            ->assertJsonPath('data.strategy', 'popular_fallback')
            ->assertJsonPath('data.sections.0.key', 'popular');

        $this->assertDoesNotMatchRegularExpression('/"score"\s*:/', $response->getContent());
    }

    public function test_endpoint_is_rate_limited_after_sixty_requests_per_minute(): void
    {
        $fixture = RecommendationFixture::create();
        Sanctum::actingAs($fixture['coldUser']);

        for ($request = 1; $request <= 60; $request++) {
            $this->getJson('/api/v1/recommendations/home')->assertOk();
        }

        $this->getJson('/api/v1/recommendations/home')
            ->assertStatus(429)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Terlalu banyak request. Silakan coba lagi nanti.');
    }

    public function test_query_count_is_bounded_and_structured_log_omits_sensitive_profile_data(): void
    {
        $fixture = RecommendationFixture::create();
        Sanctum::actingAs($fixture['mixedUser']);
        Log::spy();
        DB::flushQueryLog();
        DB::enableQueryLog();

        $this->getJson('/api/v1/recommendations/home')->assertOk();
        $queryCount = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertLessThanOrEqual(20, $queryCount);
        Log::shouldHaveReceived('info')->withArgs(function (string $message, array $context): bool {
            return $message === 'recommendations.home_generated'
                && array_keys($context) === [
                    'request_id',
                    'strategy',
                    'algorithm_version',
                    'cache_hit',
                    'candidate_count',
                    'section_count',
                    'duration_ms',
                ]
                && ! isset($context['token'], $context['email'], $context['history'], $context['profile']);
        })->once();
    }

    /** @param  array<int, array<string, mixed>>  $sections */
    private function items(array $sections): array
    {
        return collect($sections)->flatMap(fn (array $section): array => $section['items'])->values()->all();
    }

    /** @param  array<int, array<string, mixed>>  $sections */
    private function songIds(array $sections): array
    {
        return collect($this->items($sections))->pluck('song.id')->map(fn (mixed $id): int => (int) $id)->all();
    }
}
