<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\GenreController;
use App\Http\Controllers\Api\ArtistController;
use App\Http\Controllers\Api\AlbumController;
use App\Http\Controllers\Api\SongController;
use App\Http\Controllers\Api\PlaylistController;
use App\Http\Controllers\Api\LikeController;
use App\Http\Controllers\Api\PlayHistoryController;
use App\Http\Controllers\Api\SearchController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::prefix('v1')->group(function () {

    // Auth routes
    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
        });
    });

    // Genres — index & show publik, CUD admin only
    Route::apiResource('genres', GenreController::class)->only(['index', 'show']);
    Route::apiResource('genres', GenreController::class)
        ->only(['store', 'update', 'destroy'])
        ->middleware(['auth:sanctum', 'admin']);

    // Artists — index & show publik, CUD admin only
    Route::apiResource('artists', ArtistController::class)->only(['index', 'show']);
    Route::apiResource('artists', ArtistController::class)
        ->only(['store', 'update', 'destroy'])
        ->middleware(['auth:sanctum', 'admin']);

    // Albums — index & show publik, CUD admin only
    Route::apiResource('albums', AlbumController::class)->only(['index', 'show']);
    Route::apiResource('albums', AlbumController::class)
        ->only(['store', 'update', 'destroy'])
        ->middleware(['auth:sanctum', 'admin']);

    // Songs — index & show publik, CUD admin only
    Route::apiResource('songs', SongController::class)->only(['index', 'show']);
    Route::apiResource('songs', SongController::class)
        ->only(['store', 'update', 'destroy'])
        ->middleware(['auth:sanctum', 'admin']);

    // Song streaming — publik
    Route::get('songs/{song}/stream', [SongController::class, 'stream'])->name('songs.stream');
    Route::post('songs/{song}/play', [SongController::class, 'recordPlay'])->name('songs.play');

    // Search — publik
    Route::get('search', [SearchController::class, 'search']);

    // User-authenticated endpoints
    Route::middleware('auth:sanctum')->group(function () {
        // Playlists
        Route::apiResource('playlists', PlaylistController::class);
        Route::post('playlists/{playlist}/songs', [PlaylistController::class, 'addSong']);
        Route::delete('playlists/{playlist}/songs/{song}', [PlaylistController::class, 'removeSong']);
        Route::put('playlists/{playlist}/reorder', [PlaylistController::class, 'reorder']);

        // Likes (toggle)
        Route::get('likes', [LikeController::class, 'index']);
        Route::post('likes', [LikeController::class, 'store']);

        // Play History
        Route::get('history', [PlayHistoryController::class, 'index']);
        Route::post('history', [PlayHistoryController::class, 'store']);
    });

});



