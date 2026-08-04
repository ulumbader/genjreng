<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreStudioAlbumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $coverExtensions = implode(',', config('uploads.cover.extensions'));

        return [
            'title' => 'required|string|max:255',
            'genre_id' => 'nullable|integer|exists:genres,id',
            'cover_image' => 'nullable|image|mimes:'.$coverExtensions.'|max:'.config('uploads.cover.max_kilobytes'),
            'release_date' => 'nullable|date',
            'artist_id' => 'prohibited',
        ];
    }
}
