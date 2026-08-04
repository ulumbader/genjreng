<?php

namespace App\Policies;

use App\Models\Artist;
use App\Models\User;

class ArtistPolicy
{
    public function view(User $user, Artist $artist): bool
    {
        return $artist->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return $user->isArtist() && $user->is_active && ! $user->artist()->exists();
    }

    public function update(User $user, Artist $artist): bool
    {
        return $artist->user_id === $user->id;
    }

    public function delete(User $user, Artist $artist): bool
    {
        return false;
    }
}
