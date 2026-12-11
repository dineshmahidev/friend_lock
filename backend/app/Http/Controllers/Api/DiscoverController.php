<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Like;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DiscoverController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'gender' => ['nullable', 'in:male,female,other,everyone'],
            'online' => ['nullable', 'boolean'],
            'interests' => ['nullable', 'string', 'max:300'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'radius' => ['nullable', 'numeric', 'min:1', 'max:500'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $passed = Like::query()
            ->where('sender_id', $viewer->id)
            ->where('type', 'pass')
            ->pluck('receiver_id')
            ->all();

        $query = User::query()
            ->where('id', '!=', $viewer->id)
            ->where('profile_completed', true)
            ->whereNotIn('id', $viewer->hiddenUserIds())
            ->whereNotIn('id', $passed);

        if (! empty($validated['q'])) {
            $needle = '%'.$validated['q'].'%';
            $query->where(fn ($builder) => $builder
                ->where('name', 'like', $needle)
                ->orWhere('city', 'like', $needle)
                ->orWhere('bio', 'like', $needle));
        }

        if (! empty($validated['gender']) && $validated['gender'] !== 'everyone') {
            $query->where('gender', $validated['gender']);
        }

        if (($validated['online'] ?? null) === true || $request->boolean('online')) {
            $query->where('online', true);
        }

        $wantedInterests = collect(explode(',', (string) ($validated['interests'] ?? '')))
            ->map(fn ($value) => trim($value))
            ->filter()
            ->values();

        $candidates = $query->orderByDesc('online')->orderBy('id')->limit(200)->get();

        $lat = isset($validated['lat']) ? (float) $validated['lat'] : $viewer->latitude;
        $lng = isset($validated['lng']) ? (float) $validated['lng'] : $viewer->longitude;
        $radius = isset($validated['radius']) ? (float) $validated['radius'] : null;

        $filtered = $candidates->filter(function (User $candidate) use ($lat, $lng, $radius) {
            if ($radius !== null && $lat !== null && $lng !== null) {
                return $candidate->distanceTo($lat, $lng) <= $radius;
            }

            return true;
        });

        if ($wantedInterests->isNotEmpty()) {
            $filtered = $filtered->filter(
                fn (User $candidate) => count(array_intersect($candidate->interestsList(), $wantedInterests->all())) > 0,
            );
        }

        $perPage = 10;
        $page = (int) ($validated['page'] ?? 1);
        $total = $filtered->count();
        $items = $filtered->slice(($page - 1) * $perPage, $perPage)->values();

        return response()->json([
            'data' => $items->map(fn (User $user) => UserResource::make($user, $viewer))->all(),
            'currentPage' => $page,
            'nextPage' => $page * $perPage < $total ? $page + 1 : null,
            'total' => $total,
        ]);
    }
}
