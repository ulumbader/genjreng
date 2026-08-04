<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreStudioAlbumRequest;
use App\Http\Requests\UpdateStudioAlbumRequest;
use App\Http\Resources\StudioAlbumResource;
use App\Models\Album;
use App\Services\MediaStorage;
use App\Services\Studio\StudioArtistResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class StudioAlbumController extends Controller
{
    public function __construct(
        private readonly StudioArtistResolver $artistResolver,
        private readonly MediaStorage $mediaStorage,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $artist = $this->artistResolver->requireFor($request->user());
        $perPage = max(1, min((int) $request->input('per_page', 20), 100));

        $query = $artist->albums()
            ->with(['artist', 'genre'])
            ->withCount('songs')
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $query->where('title', 'like', '%'.$request->input('search').'%');
        }

        $albums = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Daftar album Artist berhasil diambil.',
            'data' => StudioAlbumResource::collection($albums),
            'meta' => $this->paginationMeta($albums),
        ]);
    }

    public function store(StoreStudioAlbumRequest $request): JsonResponse
    {
        $artist = $this->artistResolver->requireFor($request->user());
        $this->authorize('create', Album::class);
        $data = $request->safe()->except(['cover_image', 'artist_id']);
        $newCoverPath = null;

        try {
            if ($request->hasFile('cover_image')) {
                $newCoverPath = $this->mediaStorage->store($request->file('cover_image'), 'albums');
                $data['cover_image'] = $newCoverPath;
            }

            $album = DB::transaction(fn (): Album => $artist->albums()->create($data));
        } catch (Throwable $exception) {
            $this->mediaStorage->delete($newCoverPath);
            throw $exception;
        }

        $album->load(['artist', 'genre'])->loadCount('songs');

        return response()->json([
            'success' => true,
            'message' => 'Album Artist berhasil dibuat.',
            'data' => new StudioAlbumResource($album),
        ], 201);
    }

    public function show(Album $album): JsonResponse
    {
        $this->authorize('view', $album);
        $album->load([
            'artist',
            'genre',
            'songs' => fn ($query) => $query->with(['artist', 'genre'])->orderBy('track_number')->orderBy('id'),
        ])->loadCount('songs');

        return response()->json([
            'success' => true,
            'message' => 'Detail album Artist berhasil diambil.',
            'data' => new StudioAlbumResource($album),
        ]);
    }

    public function update(UpdateStudioAlbumRequest $request, Album $album): JsonResponse
    {
        $this->authorize('update', $album);
        $data = $request->safe()->except(['cover_image', 'artist_id']);
        $newCoverPath = null;
        $oldCoverPath = $album->cover_image;

        try {
            if ($request->hasFile('cover_image')) {
                $newCoverPath = $this->mediaStorage->store($request->file('cover_image'), 'albums');
                $data['cover_image'] = $newCoverPath;
            }

            DB::transaction(fn () => $album->update($data));

            if ($newCoverPath) {
                $this->mediaStorage->delete($oldCoverPath);
            }
        } catch (Throwable $exception) {
            $this->mediaStorage->delete($newCoverPath);
            throw $exception;
        }

        $album->refresh()->load(['artist', 'genre'])->loadCount('songs');

        return response()->json([
            'success' => true,
            'message' => 'Album Artist berhasil diperbarui.',
            'data' => new StudioAlbumResource($album),
        ]);
    }

    public function destroy(Album $album): JsonResponse
    {
        $this->authorize('delete', $album);

        if ($album->songs()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Album yang masih memiliki lagu tidak dapat dihapus.',
                'errors' => [
                    'album' => ['Hapus atau pindahkan seluruh lagu dari album terlebih dahulu.'],
                ],
            ], 409);
        }

        $coverPath = $album->cover_image;
        DB::transaction(fn () => $album->delete());
        $this->mediaStorage->delete($coverPath);

        return response()->json([
            'success' => true,
            'message' => 'Album Artist berhasil dihapus.',
            'data' => null,
        ]);
    }

    private function paginationMeta($paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ];
    }
}
