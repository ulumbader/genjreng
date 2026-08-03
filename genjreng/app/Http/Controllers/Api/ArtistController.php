<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreArtistRequest;
use App\Http\Requests\UpdateArtistRequest;
use App\Http\Resources\ArtistResource;
use App\Models\Artist;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ArtistController extends Controller
{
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
        // Hapus image jika ada
        if ($artist->image) {
            Storage::disk('public')->delete($artist->image);
        }

        $artist->delete();

        return response()->json([
            'success' => true,
            'message' => 'Artist berhasil dihapus.',
            'data' => null,
        ], 200);
    }
}
