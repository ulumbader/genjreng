<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreGenreRequest;
use App\Http\Requests\UpdateGenreRequest;
use App\Http\Resources\GenreResource;
use App\Models\Genre;
use Illuminate\Http\JsonResponse;

class GenreController extends Controller
{
    /**
     * Display a listing of genres.
     */
    public function index(): JsonResponse
    {
        $genres = Genre::all();

        return response()->json([
            'success' => true,
            'message' => 'Daftar genre berhasil diambil.',
            'data' => GenreResource::collection($genres),
        ], 200);
    }

    /**
     * Store a newly created genre.
     */
    public function store(StoreGenreRequest $request): JsonResponse
    {
        $genre = Genre::create($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Genre berhasil ditambahkan.',
            'data' => new GenreResource($genre),
        ], 201);
    }

    /**
     * Display the specified genre.
     */
    public function show(Genre $genre): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Detail genre berhasil diambil.',
            'data' => new GenreResource($genre),
        ], 200);
    }

    /**
     * Update the specified genre.
     */
    public function update(UpdateGenreRequest $request, Genre $genre): JsonResponse
    {
        $genre->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Genre berhasil diperbarui.',
            'data' => new GenreResource($genre),
        ], 200);
    }

    /**
     * Remove the specified genre.
     */
    public function destroy(Genre $genre): JsonResponse
    {
        $genre->delete();

        return response()->json([
            'success' => true,
            'message' => 'Genre berhasil dihapus.',
            'data' => null,
        ], 200);
    }
}
