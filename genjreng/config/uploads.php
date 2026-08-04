<?php

return [
    'audio' => [
        'max_kilobytes' => 512000,
        'max_mb' => 500,
        'max_bytes' => 524288000,
        'extensions' => ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'wma', 'aiff', 'aif', 'opus', 'webm', 'alac', 'ape', 'dsf', 'dff', 'wv'],
    ],

    'cover' => [
        'max_kilobytes' => 2048,
        'max_mb' => 2,
        'max_bytes' => 2097152,
        'extensions' => ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    ],
];
