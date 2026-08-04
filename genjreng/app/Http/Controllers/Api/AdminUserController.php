<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AssignArtistRequest;
use App\Http\Requests\IndexAdminUsersRequest;
use App\Http\Requests\UpdateAdminUserRequest;
use App\Http\Resources\AdminAvailableArtistResource;
use App\Http\Resources\AdminUserResource;
use App\Models\Artist;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminUserController extends Controller
{
    public function index(IndexAdminUsersRequest $request): JsonResponse
    {
        $query = User::query()
            ->with('artist')
            ->withCount(['albums', 'songs'])
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', '%'.$search.'%')
                    ->orWhere('email', 'like', '%'.$search.'%');
            });
        }

        if ($request->input('status') === 'active') {
            $query->where('is_active', true);
        } elseif ($request->input('status') === 'inactive') {
            $query->where('is_active', false);
        }

        if ($request->input('artist') === 'assigned') {
            $query->whereHas('artist');
        } elseif ($request->input('artist') === 'unassigned') {
            $query->whereDoesntHave('artist');
        }

        $users = $query->paginate((int) $request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'message' => 'Daftar user berhasil diambil.',
            'data' => AdminUserResource::collection($users),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ],
        ]);
    }

    public function show(User $user): JsonResponse
    {
        $user->load('artist')->loadCount(['albums', 'songs']);
        $availableArtists = Artist::query()
            ->whereNull('user_id')
            ->withCount(['albums', 'songs'])
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Detail user berhasil diambil.',
            'data' => [
                'user' => new AdminUserResource($user),
                'available_artists' => AdminAvailableArtistResource::collection($availableArtists),
            ],
        ]);
    }

    public function update(UpdateAdminUserRequest $request, User $user): JsonResponse
    {
        $user->update($request->validated());
        $user->load('artist')->loadCount(['albums', 'songs']);

        return response()->json([
            'success' => true,
            'message' => 'Data user berhasil diperbarui.',
            'data' => new AdminUserResource($user),
        ]);
    }

    public function activate(User $user): JsonResponse
    {
        $user->update(['is_active' => true]);
        $user->load('artist')->loadCount(['albums', 'songs']);

        return response()->json([
            'success' => true,
            'message' => 'User berhasil diaktifkan.',
            'data' => new AdminUserResource($user),
        ]);
    }

    public function deactivate(User $user): JsonResponse
    {
        if ($user->is(auth()->user())) {
            throw ValidationException::withMessages([
                'user' => ['Admin tidak dapat menonaktifkan akunnya sendiri.'],
            ]);
        }

        DB::transaction(function () use ($user): void {
            $user->update(['is_active' => false]);
            $user->tokens()->delete();
        });

        $user->load('artist')->loadCount(['albums', 'songs']);

        return response()->json([
            'success' => true,
            'message' => 'User berhasil dinonaktifkan.',
            'data' => new AdminUserResource($user),
        ]);
    }

    public function assignArtist(AssignArtistRequest $request, User $user): JsonResponse
    {
        $assignedUser = DB::transaction(function () use ($request, $user): User {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);
            $lockedArtist = Artist::query()->lockForUpdate()->findOrFail($request->integer('artist_id'));

            if (! $lockedUser->isArtist()) {
                throw ValidationException::withMessages([
                    'user' => ['Hanya user dengan role user yang dapat dihubungkan ke Artist.'],
                ]);
            }

            if ($lockedUser->artist()->exists()) {
                throw ValidationException::withMessages([
                    'artist_id' => ['User tersebut sudah memiliki profil Artist.'],
                ]);
            }

            if ($lockedArtist->user_id !== null) {
                throw ValidationException::withMessages([
                    'artist_id' => ['Artist tersebut sudah terhubung ke user lain.'],
                ]);
            }

            $lockedArtist->update(['user_id' => $lockedUser->id]);

            return $lockedUser;
        });

        $assignedUser->load('artist')->loadCount(['albums', 'songs']);

        return response()->json([
            'success' => true,
            'message' => 'User berhasil dihubungkan ke Artist.',
            'data' => new AdminUserResource($assignedUser),
        ]);
    }
}
