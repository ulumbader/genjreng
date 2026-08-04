<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStudioSongRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $audioExtensions = implode(',', config('uploads.audio.extensions'));
        $coverExtensions = implode(',', config('uploads.cover.extensions'));
        $durationRules = $this->hasFile('file_path')
            ? ['required', 'integer', 'min:1']
            : ['sometimes', 'required', 'integer', 'min:1'];

        return [
            'title' => 'sometimes|required|string|max:255',
            'album_id' => 'sometimes|required|integer|exists:albums,id',
            'genre_id' => 'sometimes|nullable|integer|exists:genres,id',
            'file_path' => 'sometimes|nullable|file|mimes:'.$audioExtensions.'|max:'.config('uploads.audio.max_kilobytes'),
            'cover_image' => 'sometimes|nullable|image|mimes:'.$coverExtensions.'|max:'.config('uploads.cover.max_kilobytes'),
            'duration' => $durationRules,
            'track_number' => 'sometimes|required|integer|min:1',
            'artist_id' => 'prohibited',
            'mode' => 'prohibited',
        ];
    }
}
