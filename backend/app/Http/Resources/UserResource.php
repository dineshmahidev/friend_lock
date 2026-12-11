<?php

namespace App\Http\Resources;

use App\Models\User;
use Carbon\CarbonInterface;

class UserResource
{
    public function __construct(private User $user, private ?User $viewer = null) {}

    public static function make(User $user, ?User $viewer = null): array
    {
        return (new self($user, $viewer))->toArray();
    }

    public function toArray(): array
    {
        $user = $this->user;
        $distance = $this->viewer && $this->viewer->id !== $user->id
            ? $user->distanceTo($this->viewer->latitude, $this->viewer->longitude)
            : 0.0;

        return [
            'id' => (string) $user->id,
            'name' => (string) $user->name,
            'age' => $user->age() ?? 18,
            'bio' => (string) ($user->bio ?? ''),
            'city' => (string) ($user->city ?? ''),
            'distanceKm' => (int) round($distance),
            'photo' => (string) ($user->avatar_url ?? ''),
            'photos' => $user->photosList(),
            'interests' => $user->interestsList(),
            'gender' => $user->gender ?? 'other',
            'online' => (bool) $user->online,
            'verified' => (bool) $user->verified,
            'lastActive' => $this->lastActive(),
            'locationShared' => $user->latitude !== null && $user->longitude !== null,
            'preferences' => $user->preferences ?? [],
        ];
    }

    private function lastActive(): string
    {
        if ($this->user->online) {
            return 'Online now';
        }

        $last = $this->user->last_active_at;

        if (! $last instanceof CarbonInterface) {
            return 'Recently active';
        }

        $minutes = (int) $last->diffInMinutes(now());

        return match (true) {
            $minutes < 1 => 'Just now',
            $minutes < 60 => $minutes.'m ago',
            $minutes < 60 * 24 => intdiv($minutes, 60).'h ago',
            default => intdiv($minutes, 60 * 24).'d ago',
        };
    }
}
