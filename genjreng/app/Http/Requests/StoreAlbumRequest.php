<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreAlbumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $coverExtensions = implode(',', config('uploads.cover.extensions'));

        return [
            'artist_id' => 'required|integer|exists:artists,id',
            'genre_id' => 'nullable|integer|exists:genres,id',
            'title' => 'required|string|max:255',
            'cover_image' => 'nullable|image|mimes:'.$coverExtensions.'|max:'.config('uploads.cover.max_kilobytes'),
            'release_date' => 'nullable|date',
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
