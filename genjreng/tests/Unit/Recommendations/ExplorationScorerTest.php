<?php

namespace Tests\Unit\Recommendations;

use App\Services\Recommendations\ExplorationScorer;
use App\Services\Recommendations\RecommendationClock;
use Carbon\CarbonImmutable;
use Tests\TestCase;

class ExplorationScorerTest extends TestCase
{
    public function test_exploration_is_stable_for_same_seed_and_can_differ_between_users(): void
    {
        $scorer = new ExplorationScorer;
        $first = $scorer->score(1, 99, '2026-08-04', 'hybrid-content-v1');

        $this->assertSame($first, $scorer->score(1, 99, '2026-08-04', 'hybrid-content-v1'));
        $this->assertNotSame($first, $scorer->score(2, 99, '2026-08-04', 'hybrid-content-v1'));
        $this->assertGreaterThanOrEqual(0.0, $first);
        $this->assertLessThanOrEqual(1.0, $first);
    }

    public function test_exploration_date_uses_jakarta_day_boundary_instead_of_global_utc_timezone(): void
    {
        config()->set('recommendations.exploration_timezone', 'Asia/Jakarta');
        $clock = new RecommendationClock;

        $this->assertSame('2026-08-04', $clock->explorationDate(CarbonImmutable::parse('2026-08-04T16:59:59Z')));
        $this->assertSame('2026-08-05', $clock->explorationDate(CarbonImmutable::parse('2026-08-04T17:00:00Z')));
    }
}
