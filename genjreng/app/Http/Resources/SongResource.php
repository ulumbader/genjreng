<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SongResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'duration' => $this->duration,
            'track_number' => $this->track_number,
            'play_count' => $this->play_count,
            'stream_url' => route('songs.stream', $this->id),
            'cover_image' => $this->cover_image,
            'artist' => new ArtistResource($this->whenLoaded('artist')),
            'album' => new AlbumResource($this->whenLoaded('album')),
            'genre' => new GenreResource($this->whenLoaded('genre')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
