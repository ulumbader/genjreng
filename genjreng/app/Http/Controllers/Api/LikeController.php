<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IndexLikesRequest;
use App\Http\Requests\ToggleLikeRequest;
use App\Http\Resources\LikeResource;
use App\Models\Like;
use App\Services\Recommendations\RecommendationCache;
use Illuminate\Http\JsonResponse;

class LikeController extends Controller
{
    /**
     * Display liked songs for the authenticated user.
     */
    public function index(IndexLikesRequest $request): JsonResponse
    {
        $perPage = (int) ($request->validated('per_page') ?? 20);
        $likes = Like::where('user_id', auth()->id())
            ->with(['song.artist', 'song.album', 'song.genre'])
            ->latest()
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Daftar lagu yang disukai berhasil diambil.',
            'data' => LikeResource::collection($likes),
            'meta' => [
                'current_page' => $likes->currentPage(),
                'last_page' => $likes->lastPage(),
                'per_page' => $likes->perPage(),
                'total' => $likes->total(),
            ],
        ], 200);
    }

    /**
     * Toggle like on a song.
     */
    public function store(ToggleLikeRequest $request, RecommendationCache $recommendationCache): JsonResponse
    {
        $userId = auth()->id();
        $songId = (int) $request->validated('song_id');

        $like = Like::where('user_id', $userId)
            ->where('song_id', $songId)
            ->first();

        if ($like) {
            // Unlike
            $like->delete();
            $recommendationCache->invalidate((int) $userId);

            return response()->json([
                'success' => true,
                'message' => 'Like berhasil dihapus.',
                'data' => [
                    'liked' => false,
                    'song_id' => (int) $songId,
                ],
            ], 200);
        }

        // Like
        Like::create([
            'user_id' => $userId,
            'song_id' => $songId,
        ]);
        $recommendationCache->invalidate((int) $userId);

        return response()->json([
            'success' => true,
            'message' => 'Lagu berhasil disukai.',
            'data' => [
                'liked' => true,
                'song_id' => (int) $songId,
            ],
        ], 201);
    }
}
