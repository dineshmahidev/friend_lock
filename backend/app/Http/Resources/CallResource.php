<?php

namespace App\Http\Resources;

use App\Models\CallLog;
use App\Models\User;

class CallResource
{
    public static function make(CallLog $call, User $viewer): array
    {
        $outgoing = $call->caller_id === $viewer->id;
        $otherId = $outgoing ? $call->callee_id : $call->caller_id;
        $other = $outgoing ? $call->callee : $call->caller;

        $direction = $call->status === 'missed' && ! $outgoing
            ? 'missed'
            : ($outgoing ? 'outgoing' : 'incoming');

        return [
            'id' => (string) $call->id,
            'user' => UserResource::make($other, $viewer),
            'direction' => $direction,
            'type' => $call->type === 'video' ? 'video' : 'voice',
            'createdAt' => $call->created_at?->toIso8601String(),
            'durationSec' => (int) $call->duration_sec,
            'roomName' => $call->room_name,
            'status' => $call->status,
        ];
    }
}
