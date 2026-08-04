<?php

namespace App\Services\Studio;

use App\Models\Artist;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;

class StudioArtistResolver
{
    public function requireFor(User $user): Artist
    {
        $artist = $user->artist()->first();

        if (! $artist) {
            throw new HttpResponseException(response()->json([
                'success' => false,
                'message' => 'Profil Artist belum tersedia. Lengkapi profil terlebih dahulu.',
                'errors' => [
                    'artist' => ['Profil Artist belum tersedia.'],
                ],
            ], 409));
        }

        return $artist;
    }
}
