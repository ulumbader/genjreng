<?php

namespace App\Services\Recommendations;

class ExplorationScorer
{
    public function score(int $userId, int $songId, string $localDate, string $algorithmVersion): float
    {
        $hash = hash('sha256', implode('|', [$userId, $songId, $localDate, $algorithmVersion]));

        return hexdec(substr($hash, 0, 8)) / 0xFFFFFFFF;
    }
}
