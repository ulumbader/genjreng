<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePlayHistoryRequest;
use App\Http\Resources\PlayHistoryResource;
use App\Models\PlayHistory;
use App\Services\Recommendations\RecommendationCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlayHistoryController extends Controller
{
    /**
     * Display play history for the authenticated user.
     * Returns latest play per song (no duplicates), ordered by played_at desc.
     */
    public function index(Request $request): JsonResponse
    {
        $history = PlayHistory::where('play_history.user_id', auth()->id())
            ->joinSub(
                PlayHistory::selectRaw('MAX(id) as latest_id')
                    ->where('user_id', auth()->id())
                    ->groupBy('song_id'),
                'latest',
                'play_history.id',
                '=',
                'latest.latest_id'
            )
            ->with(['song.artist', 'song.album', 'song.genre'])
            ->orderBy('play_history.played_at', 'desc')
            ->paginate(20);

        return response()->json([
            'success' => true,
            'message' => 'Riwayat pemutaran berhasil diambil.',
            'data' => PlayHistoryResource::collection($history),
            'meta' => [
                'current_page' => $history->currentPage(),
                'last_page' => $history->lastPage(),
                'per_page' => $history->perPage(),
                'total' => $history->total(),
            ],
        ], 200);
    }

    /**
     * Record a new play history entry.
     */
    public function store(StorePlayHistoryRequest $request, RecommendationCache $recommendationCache): JsonResponse
    {
        $history = PlayHistory::create([
            'user_id' => auth()->id(),
            'song_id' => (int) $request->validated('song_id'),
            'played_at' => now(),
        ]);
        $recommendationCache->invalidate((int) auth()->id());

        $history->load(['song.artist', 'song.album', 'song.genre']);

        return response()->json([
            'success' => true,
            'message' => 'Riwayat pemutaran berhasil dicatat.',
            'data' => new PlayHistoryResource($history),
        ], 201);
    }
}
