<?php

namespace App\Http\Resources;

use App\Models\AppNotification;

class NotificationResource
{
    public static function make(AppNotification $notification): array
    {
        return [
            'id' => (string) $notification->id,
            'kind' => $notification->kind,
            'title' => $notification->title,
            'body' => (string) ($notification->body ?? ''),
            'createdAt' => $notification->created_at?->toIso8601String(),
            'read' => $notification->read_at !== null,
            'avatar' => $notification->avatar_url,
        ];
    }
}
