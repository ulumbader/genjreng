<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user() !== null && ! $request->user()->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun telah dinonaktifkan.',
                'errors' => (object) [],
            ], 403);
        }

        return $next($request);
    }
}
