<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecommendationItemResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'song' => new SongResource($this->resource['song']),
            'reason' => [
                'code' => $this->resource['reason']['code'],
                'label' => $this->resource['reason']['label'],
            ],
        ];
    }
}
