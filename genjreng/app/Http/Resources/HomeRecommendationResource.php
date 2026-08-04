<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HomeRecommendationResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'request_id' => $this->resource['request_id'],
            'strategy' => $this->resource['strategy'],
            'algorithm_version' => $this->resource['algorithm_version'],
            'generated_at' => $this->resource['generated_at'],
            'sections' => array_map(fn (array $section): array => [
                'key' => $section['key'],
                'title' => $section['title'],
                'subtitle' => $section['subtitle'],
                'items' => RecommendationItemResource::collection($section['items']),
            ], $this->resource['sections']),
        ];
    }
}
