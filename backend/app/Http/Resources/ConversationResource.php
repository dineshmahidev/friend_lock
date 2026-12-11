<?php

namespace App\Http\Resources;

use App\Models\Conversation;
use App\Models\User;

class ConversationResource
{
    public static function make(Conversation $conversation, User $viewer, bool $withMessages = false): array
    {
        $otherId = $conversation->otherUserId($viewer->id);
        $other = $conversation->user_one_id === $otherId
            ? $conversation->userOne
            : $conversation->userTwo;

        $messages = $withMessages
            ? $conversation->messages()->orderBy('id')->get()
            : collect();

        return [
            'id' => (string) $conversation->id,
            'participant' => UserResource::make($other, $viewer),
            'lastMessage' => (string) ($conversation->last_message ?? 'Say hi 👋'),
            'lastMessageAt' => ($conversation->last_message_at ?? $conversation->created_at)?->toIso8601String(),
            'unreadCount' => $conversation->unreadFor($viewer->id),
            'typing' => false,
            'messages' => $messages
                ->map(fn ($message) => MessageResource::make($message, $viewer->id))
                ->values()
                ->all(),
        ];
    }
}
