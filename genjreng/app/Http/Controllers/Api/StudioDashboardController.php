<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ArtistResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudioDashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $artist = $request->user()->artist()->first();

        return response()->json([
            'success' => true,
            'message' => 'Dashboard Artist Studio berhasil diambil.',
            'data' => [
                'artist' => $artist ? new ArtistResource($artist) : null,
                'stats' => [
                    'albums_count' => $artist?->albums()->count() ?? 0,
                    'songs_count' => $artist?->songs()->count() ?? 0,
                    'total_play_count' => (int) ($artist?->songs()->sum('play_count') ?? 0),
                ],
                'upload_limits' => [
                    'audio' => [
                        'max_mb' => config('uploads.audio.max_mb'),
                        'max_bytes' => config('uploads.audio.max_bytes'),
                        'extensions' => config('uploads.audio.extensions'),
                    ],
                    'cover' => [
                        'max_mb' => config('uploads.cover.max_mb'),
                        'max_bytes' => config('uploads.cover.max_bytes'),
                        'extensions' => config('uploads.cover.extensions'),
                    ],
                ],
            ],
        ]);
    }
}
