<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LikeResource;
use App\Models\Like;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LikeController extends Controller
{
    /**
     * Display liked songs for the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $likes = Like::where('user_id', auth()->id())
            ->with(['song.artist', 'song.album', 'song.genre'])
            ->latest()
            ->paginate(20);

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
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'song_id' => 'required|integer|exists:songs,id',
        ]);

        $userId = auth()->id();
        $songId = $request->song_id;

        $like = Like::where('user_id', $userId)
            ->where('song_id', $songId)
            ->first();

        if ($like) {
            // Unlike
            $like->delete();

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
