<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'phone', 'name', 'email', 'password', 'gender', 'birthdate', 'bio', 'city',
        'avatar_url', 'photos', 'interests', 'latitude', 'longitude', 'online', 'verified',
        'is_premium', 'coins', 'preferences', 'profile_completed', 'last_active_at',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'birthdate' => 'date',
            'photos' => 'array',
            'interests' => 'array',
            'latitude' => 'float',
            'longitude' => 'float',
            'online' => 'boolean',
            'verified' => 'boolean',
            'is_premium' => 'boolean',
            'preferences' => 'array',
            'profile_completed' => 'boolean',
            'last_active_at' => 'datetime',
        ];
    }

    public function age(): ?int
    {
        return $this->birthdate?->age;
    }

    public function interestsList(): array
    {
        return $this->interests ?? [];
    }

    public function photosList(): array
    {
        $photos = $this->photos ?? [];

        if ($photos === [] && $this->avatar_url) {
            return [$this->avatar_url];
        }

        return $photos;
    }

    public function hasBlocked(int $userId): bool
    {
        return Block::query()
            ->where('blocker_id', $this->id)
            ->where('blocked_id', $userId)
            ->exists();
    }

    public function isBlockedBy(int $userId): bool
    {
        return Block::query()
            ->where('blocker_id', $userId)
            ->where('blocked_id', $this->id)
            ->exists();
    }

    /** Ids this user should never see: people they blocked or who blocked them. */
    public function hiddenUserIds(): array
    {
        $blocked = Block::query()->where('blocker_id', $this->id)->pluck('blocked_id')->all();
        $blockedBy = Block::query()->where('blocked_id', $this->id)->pluck('blocker_id')->all();

        return array_values(array_unique([...$blocked, ...$blockedBy]));
    }

    public function deviceTokens(): HasMany
    {
        return $this->hasMany(DeviceToken::class);
    }

    public function blockedUsers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'blocks', 'blocker_id', 'blocked_id')
            ->withTimestamps();
    }

    public function isProfileComplete(): bool
    {
        return $this->profile_completed && filled($this->name);
    }

    public function markActive(): void
    {
        $this->forceFill(['online' => true, 'last_active_at' => now()])->save();
    }

    /**
     * Approximate distance in km, using the haversine formula when both sides have
     * coordinates. Returns 0 when the answer is unknown (matches the app's "nearby" UI).
     */
    public function distanceTo(?float $lat, ?float $lng): float
    {
        if ($lat === null || $lng === null || $this->latitude === null || $this->longitude === null) {
            return 0.0;
        }

        $earth = 6371;
        $dLat = deg2rad($this->latitude - $lat);
        $dLng = deg2rad($this->longitude - $lng);
        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat)) * cos(deg2rad($this->latitude)) * sin($dLng / 2) ** 2;

        return round($earth * 2 * atan2(sqrt($a), sqrt(1 - $a)), 1);
    }
}
