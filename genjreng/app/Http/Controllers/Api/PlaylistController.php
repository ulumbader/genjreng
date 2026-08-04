<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddPlaylistSongRequest;
use App\Http\Requests\StorePlaylistRequest;
use App\Http\Requests\UpdatePlaylistRequest;
use App\Http\Resources\PlaylistResource;
use App\Models\Playlist;
use App\Models\Song;
use App\Services\Recommendations\RecommendationCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PlaylistController extends Controller
{
    /**
     * Display playlists owned by the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $playlists = Playlist::where('user_id', auth()->id())
            ->withCount('songs')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Daftar playlist berhasil diambil.',
            'data' => PlaylistResource::collection($playlists),
        ], 200);
    }

    /**
     * Store a new playlist for the authenticated user.
     */
    public function store(StorePlaylistRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = auth()->id();

        if ($request->hasFile('cover_image')) {
            $data['cover_image'] = $request->file('cover_image')->store('playlists', 'public');
        }

        $playlist = Playlist::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Playlist berhasil dibuat.',
            'data' => new PlaylistResource($playlist),
        ], 201);
    }

    /**
     * Display the specified playlist with songs (ordered by position).
     */
    public function show(Playlist $playlist): JsonResponse
    {
        if ($playlist->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Playlist ini bukan milik Anda.',
                'errors' => (object) [],
            ], 403);
        }

        $playlist->load(['songs' => function ($query) {
            $query->orderBy('playlist_song.position', 'asc');
        }, 'songs.artist', 'songs.genre']);

        return response()->json([
            'success' => true,
            'message' => 'Detail playlist berhasil diambil.',
            'data' => new PlaylistResource($playlist),
        ], 200);
    }

    /**
     * Update the specified playlist (owner only).
     */
    public function update(UpdatePlaylistRequest $request, Playlist $playlist): JsonResponse
    {
        if ($playlist->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Playlist ini bukan milik Anda.',
                'errors' => (object) [],
            ], 403);
        }

        $data = $request->validated();

        if ($request->hasFile('cover_image')) {
            if ($playlist->cover_image) {
                Storage::disk('public')->delete($playlist->cover_image);
            }
            $data['cover_image'] = $request->file('cover_image')->store('playlists', 'public');
        }

        $playlist->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Playlist berhasil diperbarui.',
            'data' => new PlaylistResource($playlist),
        ], 200);
    }

    /**
     * Remove the specified playlist (owner only).
     */
    public function destroy(Playlist $playlist, RecommendationCache $recommendationCache): JsonResponse
    {
        if ($playlist->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Playlist ini bukan milik Anda.',
                'errors' => (object) [],
            ], 403);
        }

        if ($playlist->cover_image) {
            Storage::disk('public')->delete($playlist->cover_image);
        }

        $userId = (int) $playlist->user_id;
        $playlist->delete();
        $recommendationCache->invalidate($userId);

        return response()->json([
            'success' => true,
            'message' => 'Playlist berhasil dihapus.',
            'data' => null,
        ], 200);
    }

    /**
     * Add a song to the playlist.
     */
    public function addSong(AddPlaylistSongRequest $request, Playlist $playlist, RecommendationCache $recommendationCache): JsonResponse
    {
        $songId = (int) $request->validated('song_id');

        // Cek duplikat
        if ($playlist->songs()->where('song_id', $songId)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Lagu sudah ada di playlist ini.',
                'errors' => (object) [],
            ], 422);
        }

        $position = $playlist->songs()->count() + 1;

        $playlist->songs()->attach($songId, [
            'position' => $position,
        ]);
        $recommendationCache->invalidate((int) $playlist->user_id);

        $playlist->load(['songs' => function ($query) {
            $query->orderBy('playlist_song.position', 'asc');
        }, 'songs.artist', 'songs.genre']);

        return response()->json([
            'success' => true,
            'message' => 'Lagu berhasil ditambahkan ke playlist.',
            'data' => new PlaylistResource($playlist),
        ], 200);
    }

    /**
     * Remove a song from the playlist.
     */
    public function removeSong(Playlist $playlist, Song $song, RecommendationCache $recommendationCache): JsonResponse
    {
        if ($playlist->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Playlist ini bukan milik Anda.',
                'errors' => (object) [],
            ], 403);
        }

        if (! $playlist->songs()->where('song_id', $song->id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Lagu tidak ditemukan di playlist ini.',
                'errors' => (object) [],
            ], 404);
        }

        $playlist->songs()->detach($song->id);
        $recommendationCache->invalidate((int) $playlist->user_id);

        return response()->json([
            'success' => true,
            'message' => 'Lagu berhasil dihapus dari playlist.',
            'data' => null,
        ], 200);
    }

    /**
     * Reorder songs in the playlist.
     * Body: array of { song_id, position }
     */
    public function reorder(Request $request, Playlist $playlist): JsonResponse
    {
        if ($playlist->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Playlist ini bukan milik Anda.',
                'errors' => (object) [],
            ], 403);
        }

        $request->validate([
            'songs' => 'required|array|min:1',
            'songs.*.song_id' => 'required|integer|exists:songs,id',
            'songs.*.position' => 'required|integer|min:1',
        ]);

        DB::transaction(function () use ($request, $playlist) {
            foreach ($request->songs as $item) {
                $playlist->songs()->updateExistingPivot($item['song_id'], [
                    'position' => $item['position'],
                ]);
            }
        });

        $playlist->load(['songs' => function ($query) {
            $query->orderBy('playlist_song.position', 'asc');
        }, 'songs.artist', 'songs.genre']);

        return response()->json([
            'success' => true,
            'message' => 'Urutan lagu berhasil diperbarui.',
            'data' => new PlaylistResource($playlist),
        ], 200);
    }
}
