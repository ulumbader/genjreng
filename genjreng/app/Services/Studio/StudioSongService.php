<?php

namespace App\Services\Studio;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Song;
use App\Services\MediaStorage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class StudioSongService
{
    public function __construct(private readonly MediaStorage $mediaStorage) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function storeSingle(
        Artist $artist,
        array $data,
        UploadedFile $audio,
        UploadedFile $cover,
    ): Song {
        $storedPaths = [];

        try {
            $audioPath = $this->mediaStorage->store($audio, 'songs');
            $storedPaths[] = $audioPath;
            $albumCoverPath = $this->mediaStorage->store($cover, 'albums');
            $storedPaths[] = $albumCoverPath;

            $song = DB::transaction(function () use ($artist, $data, $audioPath, $albumCoverPath): Song {
                $album = Album::create([
                    'artist_id' => $artist->id,
                    'genre_id' => $data['genre_id'],
                    'title' => $data['title'],
                    'cover_image' => $albumCoverPath,
                    'release_date' => now()->toDateString(),
                ]);

                return Song::create([
                    'album_id' => $album->id,
                    'artist_id' => $artist->id,
                    'genre_id' => $data['genre_id'],
                    'title' => $data['title'],
                    'file_path' => $audioPath,
                    'cover_image' => null,
                    'duration' => $data['duration'],
                    'track_number' => 1,
                ]);
            });

            return $song->load(['artist', 'album.artist', 'album.genre', 'genre']);
        } catch (Throwable $exception) {
            $this->mediaStorage->deleteMany($storedPaths);
            throw $exception;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function storeAlbumSong(
        Artist $artist,
        Album $album,
        array $data,
        UploadedFile $audio,
        ?UploadedFile $cover,
    ): Song {
        $storedPaths = [];

        try {
            $audioPath = $this->mediaStorage->store($audio, 'songs');
            $storedPaths[] = $audioPath;
            $songCoverPath = $cover ? $this->mediaStorage->store($cover, 'song-covers') : null;
            $storedPaths[] = $songCoverPath;

            $song = DB::transaction(function () use (
                $artist,
                $album,
                $data,
                $audioPath,
                $songCoverPath,
            ): Song {
                $lockedAlbum = Album::query()->lockForUpdate()->findOrFail($album->id);
                $this->ensureAlbumOwnership($lockedAlbum, $artist);

                $trackNumber = isset($data['track_number'])
                    ? (int) $data['track_number']
                    : $this->nextTrackNumber($lockedAlbum);

                $this->ensureTrackAvailable($lockedAlbum, $trackNumber);

                return Song::create([
                    'album_id' => $lockedAlbum->id,
                    'artist_id' => $artist->id,
                    'genre_id' => $data['genre_id'] ?? $lockedAlbum->genre_id,
                    'title' => $data['title'],
                    'file_path' => $audioPath,
                    'cover_image' => $songCoverPath,
                    'duration' => $data['duration'],
                    'track_number' => $trackNumber,
                ]);
            });

            return $song->load(['artist', 'album.artist', 'album.genre', 'genre']);
        } catch (Throwable $exception) {
            $this->mediaStorage->deleteMany($storedPaths);
            throw $exception;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(
        Artist $artist,
        Song $song,
        array $data,
        ?UploadedFile $audio,
        ?UploadedFile $cover,
    ): Song {
        $storedPaths = [];
        $newAudioPath = null;
        $newCoverPath = null;

        try {
            if ($audio) {
                $newAudioPath = $this->mediaStorage->store($audio, 'songs');
                $storedPaths[] = $newAudioPath;
            }

            if ($cover) {
                $newCoverPath = $this->mediaStorage->store($cover, 'song-covers');
                $storedPaths[] = $newCoverPath;
            }

            $oldAudioPath = $song->file_path;
            $oldCoverPath = $song->cover_image;

            $updatedSong = DB::transaction(function () use (
                $artist,
                $song,
                $data,
                $newAudioPath,
                $newCoverPath,
            ): Song {
                $lockedSong = Song::query()->lockForUpdate()->findOrFail($song->id);
                $albumId = isset($data['album_id']) ? (int) $data['album_id'] : $lockedSong->album_id;

                if (! $albumId) {
                    throw ValidationException::withMessages([
                        'album_id' => ['Lagu Studio harus berada dalam sebuah album.'],
                    ]);
                }

                $lockedAlbum = Album::query()->lockForUpdate()->findOrFail($albumId);
                $this->ensureAlbumOwnership($lockedAlbum, $artist);

                $albumChanged = $lockedSong->album_id !== $lockedAlbum->id;

                $trackNumber = isset($data['track_number'])
                    ? (int) $data['track_number']
                    : ($albumChanged
                        ? $this->nextTrackNumber($lockedAlbum)
                        : ($lockedSong->track_number ?: $this->nextTrackNumber($lockedAlbum, $lockedSong->id)));

                $this->ensureTrackAvailable($lockedAlbum, $trackNumber, $lockedSong->id);

                $genreId = array_key_exists('genre_id', $data)
                    ? ($data['genre_id'] ?? $lockedAlbum->genre_id)
                    : ($albumChanged ? $lockedAlbum->genre_id : $lockedSong->genre_id);

                $updates = [
                    'album_id' => $lockedAlbum->id,
                    'artist_id' => $artist->id,
                    'genre_id' => $genreId,
                    'track_number' => $trackNumber,
                ];

                foreach (['title', 'duration'] as $field) {
                    if (array_key_exists($field, $data)) {
                        $updates[$field] = $data[$field];
                    }
                }

                if ($newAudioPath) {
                    $updates['file_path'] = $newAudioPath;
                }

                if ($newCoverPath) {
                    $updates['cover_image'] = $newCoverPath;
                }

                $lockedSong->update($updates);

                return $lockedSong;
            });

            if ($newAudioPath) {
                $this->mediaStorage->delete($oldAudioPath);
            }

            if ($newCoverPath) {
                $this->mediaStorage->delete($oldCoverPath);
            }

            return $updatedSong->load(['artist', 'album.artist', 'album.genre', 'genre']);
        } catch (Throwable $exception) {
            $this->mediaStorage->deleteMany($storedPaths);
            throw $exception;
        }
    }

    public function delete(Song $song): void
    {
        $audioPath = $song->file_path;
        $coverPath = $song->cover_image;

        DB::transaction(fn () => $song->delete());
        $this->mediaStorage->deleteMany([$audioPath, $coverPath]);
    }

    private function ensureAlbumOwnership(Album $album, Artist $artist): void
    {
        if ($album->artist_id !== $artist->id) {
            throw ValidationException::withMessages([
                'album_id' => ['Album tidak dimiliki oleh Artist yang sedang login.'],
            ]);
        }
    }

    private function ensureTrackAvailable(Album $album, int $trackNumber, ?int $ignoreSongId = null): void
    {
        $exists = $album->songs()
            ->where('track_number', $trackNumber)
            ->when($ignoreSongId, fn ($query) => $query->whereKeyNot($ignoreSongId))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'track_number' => ['Track number tersebut sudah digunakan pada album yang dipilih.'],
            ]);
        }
    }

    private function nextTrackNumber(Album $album, ?int $ignoreSongId = null): int
    {
        $used = $album->songs()
            ->when($ignoreSongId, fn ($query) => $query->whereKeyNot($ignoreSongId))
            ->whereNotNull('track_number')
            ->pluck('track_number')
            ->mapWithKeys(fn ($number) => [(int) $number => true]);

        $next = 1;
        while ($used->has($next)) {
            $next++;
        }

        return $next;
    }
}
