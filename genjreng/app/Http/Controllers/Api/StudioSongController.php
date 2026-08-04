<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreStudioSongRequest;
use App\Http\Requests\UpdateStudioSongRequest;
use App\Http\Resources\SongResource;
use App\Models\Album;
use App\Models\Song;
use App\Services\Studio\StudioArtistResolver;
use App\Services\Studio\StudioSongService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudioSongController extends Controller
{
    public function __construct(
        private readonly StudioArtistResolver $artistResolver,
        private readonly StudioSongService $songService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $artist = $this->artistResolver->requireFor($request->user());
        $perPage = max(1, min((int) $request->input('per_page', 20), 100));

        $query = $artist->songs()
            ->with(['artist', 'album', 'genre'])
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $query->where('title', 'like', '%'.$request->input('search').'%');
        }

        if ($request->filled('album_id')) {
            $query->where('album_id', $request->input('album_id'));
        }

        $songs = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Daftar lagu Artist berhasil diambil.',
            'data' => SongResource::collection($songs),
            'meta' => [
                'current_page' => $songs->currentPage(),
                'last_page' => $songs->lastPage(),
                'per_page' => $songs->perPage(),
                'total' => $songs->total(),
            ],
        ]);
    }

    public function store(StoreStudioSongRequest $request): JsonResponse
    {
        $artist = $this->artistResolver->requireFor($request->user());
        $this->authorize('create', Song::class);

        $data = $request->safe()->except(['file_path', 'cover_image', 'artist_id']);
        $audio = $request->file('file_path');
        $cover = $request->file('cover_image');

        if ($data['mode'] === 'single') {
            $this->authorize('create', Album::class);
            $song = $this->songService->storeSingle($artist, $data, $audio, $cover);
        } else {
            $album = Album::findOrFail($data['album_id']);
            $this->authorize('view', $album);
            $song = $this->songService->storeAlbumSong($artist, $album, $data, $audio, $cover);
        }

        return response()->json([
            'success' => true,
            'message' => $data['mode'] === 'single'
                ? 'Single berhasil diunggah.'
                : 'Lagu berhasil ditambahkan ke album.',
            'data' => new SongResource($song),
        ], 201);
    }

    public function show(Song $song): JsonResponse
    {
        $this->authorize('view', $song);
        $song->load(['artist', 'album', 'genre']);

        return response()->json([
            'success' => true,
            'message' => 'Detail lagu Artist berhasil diambil.',
            'data' => new SongResource($song),
        ]);
    }

    public function update(UpdateStudioSongRequest $request, Song $song): JsonResponse
    {
        $this->authorize('update', $song);
        $artist = $this->artistResolver->requireFor($request->user());
        $data = $request->safe()->except(['file_path', 'cover_image', 'artist_id', 'mode']);

        if (isset($data['album_id'])) {
            $album = Album::findOrFail($data['album_id']);
            $this->authorize('view', $album);
        }

        $song = $this->songService->update(
            $artist,
            $song,
            $data,
            $request->file('file_path'),
            $request->file('cover_image'),
        );

        return response()->json([
            'success' => true,
            'message' => 'Lagu Artist berhasil diperbarui.',
            'data' => new SongResource($song),
        ]);
    }

    public function destroy(Song $song): JsonResponse
    {
        $this->authorize('delete', $song);
        $this->songService->delete($song);

        return response()->json([
            'success' => true,
            'message' => 'Lagu Artist berhasil dihapus.',
            'data' => null,
        ]);
    }
}
