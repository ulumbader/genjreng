<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'avatar',
        'role',
        'is_active',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'is_active' => 'boolean',
    ];

    public function artist(): HasOne
    {
        return $this->hasOne(Artist::class);
    }

    public function albums(): HasManyThrough
    {
        return $this->hasManyThrough(Album::class, Artist::class);
    }

    public function songs(): HasManyThrough
    {
        return $this->hasManyThrough(Song::class, Artist::class);
    }

    public function isArtist(): bool
    {
        return $this->role === 'user';
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function playlists()
    {
        return $this->hasMany(Playlist::class);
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
