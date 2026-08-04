<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateStudioProfileRequest;
use App\Http\Resources\ArtistResource;
use App\Models\Artist;
use App\Services\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class StudioProfileController extends Controller
{
    public function __construct(private readonly MediaStorage $mediaStorage) {}

    public function show(Request $request): JsonResponse
    {
        $artist = $request->user()->artist()->first();

        if ($artist) {
            $this->authorize('view', $artist);
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil Artist berhasil diambil.',
            'data' => $artist ? new ArtistResource($artist) : null,
        ]);
    }

    public function update(UpdateStudioProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $artist = $user->artist()->first();

        $artist
            ? $this->authorize('update', $artist)
            : $this->authorize('create', Artist::class);

        $data = $request->safe()->except(['image', 'artist_id', 'user_id']);
        if (! $artist) {
            $data['name'] ??= $user->name;
        }
        $newImagePath = null;
        $oldImagePath = $artist?->image;

        try {
            if ($request->hasFile('image')) {
                $newImagePath = $this->mediaStorage->store($request->file('image'), 'artists');
                $data['image'] = $newImagePath;
            }

            $artist = DB::transaction(function () use ($user, $artist, $data): Artist {
                if ($artist) {
                    $artist->update($data);

                    return $artist;
                }

                return $user->artist()->create($data);
            });

            if ($newImagePath) {
                $this->mediaStorage->delete($oldImagePath);
            }
        } catch (Throwable $exception) {
            $this->mediaStorage->delete($newImagePath);
            throw $exception;
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil Artist berhasil disimpan.',
            'data' => new ArtistResource($artist->refresh()),
        ]);
    }
}
