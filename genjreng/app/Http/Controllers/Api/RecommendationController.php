<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\HomeRecommendationResource;
use App\Services\Recommendations\HomeRecommendationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecommendationController extends Controller
{
    public function home(Request $request, HomeRecommendationService $service): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Rekomendasi beranda berhasil diambil.',
            'data' => new HomeRecommendationResource($service->recommendationsFor($request->user())),
        ]);
    }
}
