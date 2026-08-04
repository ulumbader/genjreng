<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStudioAlbumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $coverExtensions = implode(',', config('uploads.cover.extensions'));

        return [
            'title' => 'sometimes|required|string|max:255',
            'genre_id' => 'sometimes|nullable|integer|exists:genres,id',
            'cover_image' => 'sometimes|nullable|image|mimes:'.$coverExtensions.'|max:'.config('uploads.cover.max_kilobytes'),
            'release_date' => 'sometimes|nullable|date',
            'artist_id' => 'prohibited',
        ];
    }
}
