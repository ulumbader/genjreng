<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdateAlbumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $coverExtensions = implode(',', config('uploads.cover.extensions'));

        return [
            'artist_id' => 'sometimes|required|integer|exists:artists,id',
            'genre_id' => 'nullable|integer|exists:genres,id',
            'title' => 'sometimes|required|string|max:255',
            'cover_image' => 'nullable|image|mimes:'.$coverExtensions.'|max:'.config('uploads.cover.max_kilobytes'),
            'release_date' => 'nullable|date',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->has('artist_id') || ! $this->has('artist_id')) {
                return;
            }

            $album = $this->route('album');
            if ($album
                && $album->artist_id !== $this->integer('artist_id')
                && $album->songs()->exists()) {
                $validator->errors()->add(
                    'artist_id',
                    'Artist album tidak dapat diubah selama album masih memiliki lagu.',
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
