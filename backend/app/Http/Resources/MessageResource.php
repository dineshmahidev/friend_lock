<?php

namespace App\Http\Resources;

use App\Models\Message;

class MessageResource
{
    public static function make(Message $message, int $viewerId): array
    {
        return [
            'id' => (string) $message->id,
            'conversationId' => (string) $message->conversation_id,
            'senderId' => (string) $message->sender_id,
            'kind' => $message->kind,
            'text' => $message->text,
            'imageUri' => $message->image_url,
            'audioUri' => $message->audio_url,
            'durationSec' => $message->duration_sec,
            'createdAt' => $message->created_at?->toIso8601String(),
            'status' => $message->read_at !== null
                ? 'read'
                : ($message->sender_id === $viewerId ? 'sent' : 'sent'),
        ];
    }
}
