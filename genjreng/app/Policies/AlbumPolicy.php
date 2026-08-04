<?php

namespace App\Policies;

use App\Models\Album;
use App\Models\User;

class AlbumPolicy
{
    public function view(User $user, Album $album): bool
    {
        return $album->artist()->where('user_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->isArtist() && $user->is_active && $user->artist()->exists();
    }

    public function update(User $user, Album $album): bool
    {
        return $this->view($user, $album);
    }

    public function delete(User $user, Album $album): bool
    {
        return $this->view($user, $album);
    }
}
