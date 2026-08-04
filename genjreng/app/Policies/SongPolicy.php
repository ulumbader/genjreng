<?php

namespace App\Policies;

use App\Models\Song;
use App\Models\User;

class SongPolicy
{
    public function view(User $user, Song $song): bool
    {
        return $song->artist()->where('user_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->isArtist() && $user->is_active && $user->artist()->exists();
    }

    public function update(User $user, Song $song): bool
    {
        return $this->view($user, $song);
    }

    public function delete(User $user, Song $song): bool
    {
        return $this->view($user, $song);
    }
}
