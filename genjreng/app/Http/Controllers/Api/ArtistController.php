<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreArtistRequest;
use App\Http\Requests\UpdateArtistRequest;
use App\Http\Resources\ArtistResource;
use App\Models\Album;
use App\Models\Artist;
use App\Models\Song;
use App\Services\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ArtistController extends Controller
{
    public function __construct(private readonly MediaStorage $mediaStorage) {}

    /**
     * Display a listing of artists.
     */
    public function index(): JsonResponse
    {
        $artists = Artist::all();

        return response()->json([
            'success' => true,
            'message' => 'Daftar artist berhasil diambil.',
            'data' => ArtistResource::collection($artists),
        ], 200);
    }

    /**
     * Store a newly created artist.
     */
    public function store(StoreArtistRequest $request): JsonResponse
    {
        $this->authorize('create', Artist::class);
        $data = $request->validated();

        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')->store('artists', 'public');
        }

        $artist = Artist::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Artist berhasil ditambahkan.',
            'data' => new ArtistResource($artist),
        ], 201);
    }

    /**
     * Display the specified artist.
     */
    public function show(Artist $artist): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Detail artist berhasil diambil.',
            'data' => new ArtistResource($artist),
        ], 200);
    }

    /**
     * Update the specified artist.
     */
    public function update(UpdateArtistRequest $request, Artist $artist): JsonResponse
    {
        $this->authorize('update', $artist);
        $data = $request->validated();

        if ($request->hasFile('image')) {
            // Hapus image lama jika ada
            if ($artist->image) {
                Storage::disk('public')->delete($artist->image);
            }
            $data['image'] = $request->file('image')->store('artists', 'public');
        }

        $artist->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Artist berhasil diperbarui.',
            'data' => new ArtistResource($artist),
        ], 200);
    }

    /**
     * Remove the specified artist.
     */
    public function destroy(Artist $artist): JsonResponse
    {
        $this->authorize('delete', $artist);
        $mediaPaths = collect([$artist->image])
            ->merge($artist->albums()->pluck('cover_image'))
            ->merge(
                $artist->songs()
                    ->get(['file_path', 'cover_image'])
                    ->flatMap(fn (Song $song): array => [$song->file_path, $song->cover_image]),
            )
            ->filter(fn ($path): bool => is_string($path) && $path !== '')
            ->unique()
            ->values();

        DB::transaction(fn () => $artist->delete());

        if ($mediaPaths->isNotEmpty()) {
            $stillReferenced = Artist::query()
                ->whereIn('image', $mediaPaths)
                ->pluck('image')
                ->merge(Album::query()->whereIn('cover_image', $mediaPaths)->pluck('cover_image'))
                ->merge(
                    Song::query()
                        ->whereIn('file_path', $mediaPaths)
                        ->orWhereIn('cover_image', $mediaPaths)
                        ->get(['file_path', 'cover_image'])
                        ->flatMap(fn (Song $song): array => [$song->file_path, $song->cover_image]),
                )
                ->filter();

            $this->mediaStorage->deleteMany(
                $mediaPaths->diff($stillReferenced)->values()->all(),
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Artist berhasil dihapus.',
            'data' => null,
        ], 200);
    }
}
