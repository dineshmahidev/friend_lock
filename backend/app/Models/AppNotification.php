<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AppNotification extends Model
{
    protected $fillable = ['user_id', 'kind', 'title', 'body', 'avatar_url', 'read_at'];

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }

    protected static function booted(): void
    {
        static::created(function (self $notification): void {
            try {
                app(\App\Services\PushService::class)->send($notification->load('user'));
            } catch (\Throwable $error) {
                \Illuminate\Support\Facades\Log::warning('Push dispatch failed: '.$error->getMessage());
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
