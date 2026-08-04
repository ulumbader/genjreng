<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudioAlbumResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'cover_image' => $this->cover_image,
            'release_date' => $this->release_date?->toDateString(),
            'artist' => new ArtistResource($this->whenLoaded('artist')),
            'genre' => new GenreResource($this->whenLoaded('genre')),
            'songs_count' => (int) ($this->songs_count ?? $this->songs()->count()),
            'songs' => SongResource::collection($this->whenLoaded('songs')),
            'next_track_number' => $this->when(
                $this->relationLoaded('songs'),
                fn (): int => $this->nextTrackNumber(),
            ),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }

    private function nextTrackNumber(): int
    {
        $used = $this->songs
            ->pluck('track_number')
            ->filter(fn ($number) => $number !== null)
            ->mapWithKeys(fn ($number) => [(int) $number => true]);

        $next = 1;
        while ($used->has($next)) {
            $next++;
        }

        return $next;
    }
}
