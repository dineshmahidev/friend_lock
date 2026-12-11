<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Support\Interests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            ...UserResource::make($user),
            'phone' => (string) $user->phone,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:50'],
            'age' => ['sometimes', 'integer', 'min:18', 'max:99'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:500'],
            'city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'gender' => ['sometimes', Rule::in(['male', 'female', 'other'])],
            'interests' => ['sometimes', 'array'],
            'interests.*' => [Rule::in(Interests::ALL)],
            'latitude' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'photoUrl' => ['sometimes', 'nullable', 'url', 'max:2048'],
        ]);

        if (array_key_exists('age', $data)) {
            $data['birthdate'] = now()->subYears((int) $data['age'])->startOfDay();
            unset($data['age']);
        }

        if (array_key_exists('photoUrl', $data)) {
            $data['avatar_url'] = $data['photoUrl'];
            $data['photos'] = $data['photoUrl'] ? [$data['photoUrl']] : [];
            unset($data['photoUrl']);
        }

        $user->fill($data);
        $user->profile_completed = filled($user->name) && $user->birthdate !== null;
        $user->save();

        return response()->json(UserResource::make($user->fresh()));
    }

    public function updatePhoto(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => ['required', 'image', 'max:5120'],
        ]);

        $user = $request->user();
        $path = $request->file('photo')->store('avatars', 'public');
        $url = url(Storage::disk('public')->url($path));

        $user->forceFill([
            'avatar_url' => $url,
            'photos' => [$url],
        ])->save();

        return response()->json(UserResource::make($user->fresh()));
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $data = $request->validate([
            'likes' => ['sometimes', 'boolean'],
            'messages' => ['sometimes', 'boolean'],
            'rooms' => ['sometimes', 'boolean'],
            'showDistance' => ['sometimes', 'boolean'],
            'showOnline' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();
        $current = $user->preferences ?? [];
        $current = array_merge($current, $data);
        $user->forceFill(['preferences' => $current])->save();

        return response()->json(['preferences' => $user->fresh()->preferences ?? []]);
    }

    public function showUser(Request $request, User $user): JsonResponse
    {
        abort_if($request->user()->hasBlocked($user->id) || $request->user()->isBlockedBy($user->id), 404);

        return response()->json(UserResource::make($user, $request->user()));
    }
}
