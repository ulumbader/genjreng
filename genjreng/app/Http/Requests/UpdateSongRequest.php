<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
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

        return [
            'title' => 'sometimes|required|string|max:255',
            'artist_id' => 'sometimes|required|integer|exists:artists,id',
            'album_id' => 'nullable|integer|exists:albums,id',
            'genre_id' => 'nullable|integer|exists:genres,id',
            'file_path' => 'nullable|file|mimes:mp3,wav,ogg|max:20480',
            'cover_image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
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

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validasi gagal.',
            'errors' => $validator->errors(),
        ], 422));
    }
}
