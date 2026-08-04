<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSongRequest;
use App\Http\Requests\UpdateSongRequest;
use App\Http\Resources\SongResource;
use App\Models\Song;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class SongController extends Controller
{
    /**
     * Display a listing of songs.
     * Supports optional filters: ?album_id=, ?artist_id=, ?genre_id=
     * Paginated: 20 per page.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Song::with(['artist', 'album', 'genre']);

        if ($request->filled('album_id')) {
            $query->where('album_id', $request->input('album_id'));
        }

        if ($request->filled('artist_id')) {
            $query->where('artist_id', $request->input('artist_id'));
        }

        if ($request->filled('genre_id')) {
            $query->where('genre_id', $request->input('genre_id'));
        }

        // Optional sort: 'id' (default, newest first) or 'play_count' (most played first)
        $allowedSorts = ['id', 'play_count'];
        $sort = $request->input('sort', 'id');
        $sortColumn = in_array($sort, $allowedSorts) ? $sort : 'id';

        $perPage = min((int) $request->input('per_page', 20), 100);

        $songs = $query->orderByDesc($sortColumn)->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Daftar lagu berhasil diambil.',
            'data' => SongResource::collection($songs),
            'meta' => [
                'current_page' => $songs->currentPage(),
                'last_page' => $songs->lastPage(),
                'per_page' => $songs->perPage(),
                'total' => $songs->total(),
            ],
        ], 200);
    }

    /**
     * Store a newly created song.
     */
    public function store(StoreSongRequest $request): JsonResponse
    {
        $this->authorize('create', Song::class);
        $data = $request->validated();

        if ($request->hasFile('file_path')) {
            $data['file_path'] = $request->file('file_path')->store('songs', 'public');
        }

        if ($request->hasFile('cover_image')) {
            $data['cover_image'] = $request->file('cover_image')->store('song-covers', 'public');
        }

        $song = Song::create($data);
        $song->load(['artist', 'album', 'genre']);

        return response()->json([
            'success' => true,
            'message' => 'Lagu berhasil ditambahkan.',
            'data' => new SongResource($song),
        ], 201);
    }

    /**
     * Display the specified song.
     */
    public function show(Song $song): JsonResponse
    {
        $song->load(['artist', 'album', 'genre']);

        return response()->json([
            'success' => true,
            'message' => 'Detail lagu berhasil diambil.',
            'data' => new SongResource($song),
        ], 200);
    }

    /**
     * Update the specified song.
     */
    public function update(UpdateSongRequest $request, Song $song): JsonResponse
    {
        $this->authorize('update', $song);
        $data = $request->validated();

        if ($request->hasFile('file_path')) {
            // Hapus file audio lama
            if ($song->file_path) {
                Storage::disk('public')->delete($song->file_path);
            }
            $data['file_path'] = $request->file('file_path')->store('songs', 'public');
        }

        if ($request->hasFile('cover_image')) {
            if ($song->cover_image) {
                Storage::disk('public')->delete($song->cover_image);
            }
            $data['cover_image'] = $request->file('cover_image')->store('song-covers', 'public');
        }

        $song->update($data);
        $song->load(['artist', 'album', 'genre']);

        return response()->json([
            'success' => true,
            'message' => 'Lagu berhasil diperbarui.',
            'data' => new SongResource($song),
        ], 200);
    }

    /**
     * Remove the specified song.
     */
    public function destroy(Song $song): JsonResponse
    {
        $this->authorize('delete', $song);
        // Hapus file audio
        if ($song->file_path) {
            Storage::disk('public')->delete($song->file_path);
        }

        if ($song->cover_image) {
            Storage::disk('public')->delete($song->cover_image);
        }

        $song->delete();

        return response()->json([
            'success' => true,
            'message' => 'Lagu berhasil dihapus.',
            'data' => null,
        ], 200);
    }

    /**
     * Stream audio file with HTTP Range Request support.
     */
    public function stream(Request $request, Song $song): JsonResponse|Response
    {
        $filePath = Storage::disk('public')->path($song->file_path);

        if (! file_exists($filePath)) {
            return response()->json([
                'success' => false,
                'message' => 'File audio tidak ditemukan.',
                'errors' => (object) [],
            ], 404);
        }

        $fileSize = filesize($filePath);
        $mimeType = mime_content_type($filePath) ?: 'audio/mpeg';

        if (! $request->hasHeader('Range')) {
            return response()->file($filePath, [
                'Content-Type' => $mimeType,
                'Content-Length' => $fileSize,
                'Accept-Ranges' => 'bytes',
            ]);
        }

        // Parse a single byte range. Browser audio elements do not need
        // multipart byte-range responses for this endpoint.
        $range = $request->header('Range');
        if (! preg_match('/^bytes=(\d*)-(\d*)$/', $range, $matches)
            || ($matches[1] === '' && $matches[2] === '')) {
            return $this->rangeNotSatisfiable($fileSize);
        }

        if ($matches[1] === '') {
            $suffixLength = (int) $matches[2];
            if ($suffixLength <= 0) {
                return $this->rangeNotSatisfiable($fileSize);
            }

            $start = max(0, $fileSize - $suffixLength);
            $end = $fileSize - 1;
        } else {
            $start = (int) $matches[1];
            $end = $matches[2] !== '' ? (int) $matches[2] : $fileSize - 1;
        }

        // Validasi range
        if ($start > $end || $start >= $fileSize) {
            return $this->rangeNotSatisfiable($fileSize);
        }

        $end = min($end, $fileSize - 1);
        $length = $end - $start + 1;

        return response()->stream(function () use ($filePath, $start, $length): void {
            $file = fopen($filePath, 'rb');
            if ($file === false) {
                return;
            }

            try {
                fseek($file, $start);
                $remaining = $length;

                while ($remaining > 0 && ! feof($file)) {
                    $chunk = fread($file, min(8192, $remaining));
                    if ($chunk === false || $chunk === '') {
                        break;
                    }

                    echo $chunk;
                    $remaining -= strlen($chunk);
                }
            } finally {
                fclose($file);
            }
        }, 206, [
            'Content-Type' => $mimeType,
            'Content-Length' => $length,
            'Content-Range' => "bytes $start-$end/$fileSize",
            'Accept-Ranges' => 'bytes',
        ]);
    }

    private function rangeNotSatisfiable(int $fileSize): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Range request tidak valid.',
            'errors' => [
                'range' => ['Header Range berada di luar ukuran file audio.'],
            ],
        ], 416, [
            'Content-Range' => "bytes */$fileSize",
        ]);
    }

    /**
     * Record one qualified playback independently from HTTP range requests.
     */
    public function recordPlay(Song $song): JsonResponse
    {
        $song->increment('play_count');
        $song->refresh();

        return response()->json([
            'success' => true,
            'message' => 'Pemutaran lagu berhasil dicatat.',
            'data' => [
                'song_id' => $song->id,
                'play_count' => $song->play_count,
            ],
        ], 200);
    }
}
