<?php

namespace Tests\Unit\Recommendations;

use App\Services\Recommendations\RecommendationCache;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Tests\TestCase;

class RecommendationCacheTest extends TestCase
{
    public function test_cache_read_write_and_invalidation_failures_are_best_effort(): void
    {
        Log::spy();
        Cache::shouldReceive('get')->once()->andThrow(new RuntimeException('read failed'));
        Cache::shouldReceive('put')->once()->andThrow(new RuntimeException('write failed'));
        Cache::shouldReceive('forget')->once()->andThrow(new RuntimeException('forget failed'));
        $cache = new RecommendationCache;

        $this->assertNull($cache->get(1));
        $cache->put(1, ['strategy' => 'cold_start']);
        $cache->forget(1);

        Log::shouldHaveReceived('warning')->times(3);
    }

    public function test_stale_builder_cannot_write_after_generation_is_bumped(): void
    {
        Cache::flush();
        $cache = new RecommendationCache;
        $userId = 77;
        $oldGeneration = $cache->generation($userId);
        $stalePayload = ['strategy' => 'cold_start'];

        $cache->invalidate($userId);
        $newGeneration = $cache->generation($userId);

        $this->assertNotNull($oldGeneration);
        $this->assertNotNull($newGeneration);
        $this->assertNotSame($oldGeneration, $newGeneration);
        $this->assertFalse($cache->putIfGenerationUnchanged($userId, $stalePayload, $oldGeneration));
        $this->assertFalse(Cache::has($cache->key($userId)));
        $this->assertTrue($cache->putIfGenerationUnchanged($userId, $stalePayload, $newGeneration));
        $this->assertSame($newGeneration, Cache::get($cache->key($userId))['_generation']);
    }
}
