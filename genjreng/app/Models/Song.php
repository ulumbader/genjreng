<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Song extends Model
{
    use HasFactory;

    protected $fillable = [
        'album_id',
        'artist_id',
        'genre_id',
        'title',
        'file_path',
        'cover_image',
        'duration',
        'track_number',
        'play_count',
    ];

    protected $casts = [
        'duration' => 'integer',
        'track_number' => 'integer',
        'play_count' => 'integer',
    ];

    public function album()
    {
        return $this->belongsTo(Album::class);
    }

    public function artist()
    {
        return $this->belongsTo(Artist::class);
    }

    public function genre()
    {
        return $this->belongsTo(Genre::class);
    }

    public function playlists()
    {
        return $this->belongsToMany(Playlist::class, 'playlist_song')
                    ->withPivot('position')
                    ->withTimestamps();
    }

    public function likes()
    {
        return $this->hasMany(Like::class);
    }

    public function playHistories()
    {
        return $this->hasMany(PlayHistory::class);
    }
}
