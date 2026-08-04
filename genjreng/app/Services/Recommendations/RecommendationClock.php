<?php

namespace App\Services\Recommendations;

use Carbon\CarbonImmutable;

class RecommendationClock
{
    public function now(): CarbonImmutable
    {
        return CarbonImmutable::now();
    }

    public function explorationDate(CarbonImmutable $now): string
    {
        return $now
            ->setTimezone((string) config('recommendations.exploration_timezone', 'Asia/Jakarta'))
            ->toDateString();
    }
}
