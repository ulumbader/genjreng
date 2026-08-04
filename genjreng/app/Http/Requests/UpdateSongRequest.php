<?php

namespace App\Http\Requests;

use App\Models\Album;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class UpdateSongRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $song = $this->route('song');
        $albumId = $this->has('album_id') ? $this->input('album_id') : $song?->album_id;
        $audioExtensions = implode(',', config('uploads.audio.extensions'));
        $coverExtensions = implode(',', config('uploads.cover.extensions'));

        return [
            'title' => 'sometimes|required|string|max:255',
            'artist_id' => 'sometimes|required|integer|exists:artists,id',
            'album_id' => 'nullable|integer|exists:albums,id',
            'genre_id' => 'nullable|integer|exists:genres,id',
            'file_path' => 'nullable|file|mimes:'.$audioExtensions.'|max:'.config('uploads.audio.max_kilobytes'),
            'cover_image' => 'nullable|image|mimes:'.$coverExtensions.'|max:'.config('uploads.cover.max_kilobytes'),
            'duration' => 'sometimes|required|integer|min:1',
            'track_number' => [
                'sometimes',
                'required',
                'integer',
                'min:1',
                Rule::unique('songs', 'track_number')
                    ->where(fn ($query) => $query->where('album_id', $albumId))
                    ->ignore($song),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'track_number.unique' => 'Track number tersebut sudah digunakan pada album yang dipilih.',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->hasAny(['album_id', 'artist_id'])) {
                return;
            }

            $song = $this->route('song');
            $albumId = $this->has('album_id') ? $this->input('album_id') : $song?->album_id;
            $artistId = $this->has('artist_id') ? $this->input('artist_id') : $song?->artist_id;

            if (! $albumId || ! $artistId) {
                return;
            }

            $album = Album::find($albumId);
            if ($album && $album->artist_id !== (int) $artistId) {
                $validator->errors()->add(
                    'artist_id',
                    'Artist lagu harus sama dengan Artist pemilik album.',
                );
            }
        });
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validasi gagal.',
            'errors' => $validator->errors(),
        ], 422));
    }
}
