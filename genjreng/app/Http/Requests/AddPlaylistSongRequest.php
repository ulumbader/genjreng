<?php

namespace App\Http\Requests;

use App\Models\Playlist;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class AddPlaylistSongRequest extends FormRequest
{
    public function authorize(): bool
    {
        $playlist = $this->route('playlist');

        return $playlist instanceof Playlist
            && $this->user() !== null
            && (int) $playlist->user_id === (int) $this->user()->getAuthIdentifier();
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'song_id' => ['required', 'integer', 'exists:songs,id'],
        ];
    }

    protected function failedAuthorization(): void
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Akses ditolak. Playlist ini bukan milik Anda.',
            'errors' => (object) [],
        ], 403));
    }
}
