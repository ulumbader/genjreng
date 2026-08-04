<?php

return [
    'enabled' => (bool) env('RECOMMENDATIONS_ENABLED', true),
    'algorithm_version' => env('RECOMMENDATIONS_ALGORITHM_VERSION', 'hybrid-content-v1'),
    'cache_ttl_seconds' => (int) env('RECOMMENDATIONS_CACHE_TTL', 600),
    'cache_generation_ttl_seconds' => 86400,
    'exploration_timezone' => env('RECOMMENDATIONS_EXPLORATION_TIMEZONE', 'Asia/Jakarta'),

    'history' => [
        'max_profile_songs' => (int) env('RECOMMENDATIONS_HISTORY_MAX_SONGS', 500),
    ],

    'signals' => [
        'like' => 5.0,
        'playlist' => 3.0,
        'play' => 1.0,
        'play_repeat_cap' => 5.0,
    ],

    'decay' => [
        'half_life_days' => 30.0,
        'explicit_floor' => 0.35,
    ],

    'confidence' => [
        'full_profile_song_count' => 5,
    ],

    'candidates' => [
        'max_pool' => 500,
        'source_limit' => 150,
        'top_dimensions' => 3,
        'exploration_scan_limit' => 500,
    ],

    'scoring' => [
        'personalized' => [
            'genre' => 0.40,
            'artist' => 0.30,
            'album' => 0.10,
            'popularity' => 0.10,
            'freshness' => 0.05,
            'exploration' => 0.05,
        ],
        'cold_start' => [
            'popularity' => 0.55,
            'freshness' => 0.30,
            'exploration' => 0.15,
        ],
        'freshness_half_life_days' => 180.0,
        'recent_play_penalties' => [
            'within_24_hours' => 0.30,
            'within_7_days' => 0.15,
            'within_30_days' => 0.05,
        ],
        'discovery' => [
            'artist_novelty_bonus' => 0.15,
            'exploration_bonus' => 0.05,
        ],
    ],

    'diversity' => [
        'max_per_artist' => 2,
        'max_per_genre' => 3,
        'avoid_adjacent_album' => true,
        'discovery_max_per_artist' => 1,
    ],

    'sections' => [
        'for_you_limit' => 12,
        'affinity_limit' => 10,
        'discovery_limit' => 10,
        'popular_limit' => 12,
    ],
];
