<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AssignArtistRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'artist_id' => 'required|integer|exists:artists,id',
        ];
    }
}
