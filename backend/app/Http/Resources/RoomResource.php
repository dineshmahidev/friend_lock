<?php

namespace App\Http\Resources;

use App\Models\LiveRoom;
use App\Models\User;

class RoomResource
{
    public static function make(LiveRoom $room, ?User $viewer = null): array
    {
        return [
            'id' => (string) $room->id,
            'title' => $room->title,
            'topic' => (string) ($room->topic ?? ''),
            'category' => $room->category,
            'hosts' => $room->host ? [UserResource::make($room->host, $viewer)] : [],
            'listeners' => (int) $room->listeners,
            'isLive' => (bool) $room->is_live,
            'tags' => $room->tags ?? [],
        ];
    }
}
