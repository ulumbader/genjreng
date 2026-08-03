<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SongResource;
use App\Http\Resources\AlbumResource;
use App\Http\Resources\ArtistResource;
use App\Models\Song;
use App\Models\Album;
use App\Models\Artist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    /**
     * Search songs, albums, and artists by keyword.
     */
    public function search(Request $request): JsonResponse
    {
        $request->validate([
            'q' => 'required|string|min:1',
        ]);

        $keyword = $request->input('q');
        $like = '%' . $keyword . '%';

        $songs = Song::with(['artist', 'album', 'genre'])
            ->where('title', 'like', $like)
            ->limit(10)
            ->get();

        $albums = Album::with(['artist', 'genre'])
            ->where('title', 'like', $like)
            ->limit(10)
            ->get();

        $artists = Artist::where('name', 'like', $like)
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Hasil pencarian berhasil diambil.',
            'data' => [
                'songs' => SongResource::collection($songs),
                'albums' => AlbumResource::collection($albums),
                'artists' => ArtistResource::collection($artists),
            ],
        ], 200);
    }
}
