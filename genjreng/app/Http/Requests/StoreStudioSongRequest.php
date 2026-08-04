<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudioSongRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $audioExtensions = implode(',', config('uploads.audio.extensions'));
        $coverExtensions = implode(',', config('uploads.cover.extensions'));

        return [
            'mode' => ['required', Rule::in(['single', 'album'])],
            'title' => 'required|string|max:255',
            'file_path' => 'required|file|mimes:'.$audioExtensions.'|max:'.config('uploads.audio.max_kilobytes'),
            'duration' => 'required|integer|min:1',
            'album_id' => 'prohibited_if:mode,single|required_if:mode,album|nullable|integer|exists:albums,id',
            'genre_id' => 'required_if:mode,single|nullable|integer|exists:genres,id',
            'cover_image' => 'required_if:mode,single|nullable|image|mimes:'.$coverExtensions.'|max:'.config('uploads.cover.max_kilobytes'),
            'track_number' => 'prohibited_if:mode,single|nullable|integer|min:1',
            'artist_id' => 'prohibited',
        ];
    }
}
