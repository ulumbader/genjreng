<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAlbumRequest;
use App\Http\Requests\UpdateAlbumRequest;
use App\Http\Resources\AlbumResource;
use App\Models\Album;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AlbumController extends Controller
{
    /**
     * Display a listing of albums.
     * Supports optional filters: ?artist_id= and ?genre_id=
     */
    public function index(Request $request): JsonResponse
    {
        $query = Album::with(['artist', 'genre']);
        $sortColumn = in_array($request->input('sort'), ['created_at', 'release_date'], true)
            ? $request->input('sort')
            : 'release_date';

        if ($request->filled('artist_id')) {
            $query->where('artist_id', $request->input('artist_id'));
        }

        if ($request->filled('genre_id')) {
            $query->where('genre_id', $request->input('genre_id'));
        }

        $albums = $query
            ->orderByDesc($sortColumn)
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Daftar album berhasil diambil.',
            'data' => AlbumResource::collection($albums),
        ], 200);
    }

    /**
     * Store a newly created album.
     */
    public function store(StoreAlbumRequest $request): JsonResponse
    {
        $this->authorize('create', Album::class);
        $data = $request->validated();

        if ($request->hasFile('cover_image')) {
            $data['cover_image'] = $request->file('cover_image')->store('albums', 'public');
        }

        $album = Album::create($data);
        $album->load(['artist', 'genre']);

        return response()->json([
            'success' => true,
            'message' => 'Album berhasil ditambahkan.',
            'data' => new AlbumResource($album),
        ], 201);
    }

    /**
     * Display the specified album with songs.
     */
    public function show(Album $album): JsonResponse
    {
        $album->load(['artist', 'genre', 'songs.artist', 'songs.genre']);

        return response()->json([
            'success' => true,
            'message' => 'Detail album berhasil diambil.',
            'data' => new AlbumResource($album),
        ], 200);
    }

    /**
     * Update the specified album.
     */
    public function update(UpdateAlbumRequest $request, Album $album): JsonResponse
    {
        $this->authorize('update', $album);
        $data = $request->validated();

        if ($request->hasFile('cover_image')) {
            if ($album->cover_image) {
                Storage::disk('public')->delete($album->cover_image);
            }
            $data['cover_image'] = $request->file('cover_image')->store('albums', 'public');
        }

        $album->update($data);
        $album->load(['artist', 'genre']);

        return response()->json([
            'success' => true,
            'message' => 'Album berhasil diperbarui.',
            'data' => new AlbumResource($album),
        ], 200);
    }

    /**
     * Remove the specified album.
     */
    public function destroy(Album $album): JsonResponse
    {
        $this->authorize('delete', $album);
        if ($album->cover_image) {
            Storage::disk('public')->delete($album->cover_image);
        }

        $album->delete();

        return response()->json([
            'success' => true,
            'message' => 'Album berhasil dihapus.',
            'data' => null,
        ], 200);
    }
}
