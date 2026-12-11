<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Message extends Model
{
    protected $fillable = [
        'conversation_id', 'sender_id', 'kind', 'text', 'image_url', 'audio_url', 'duration_sec', 'read_at',
    ];

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function preview(): string
    {
        return match ($this->kind) {
            'image' => 'Photo',
            'voice' => 'Voice message',
            default => (string) $this->text,
        };
    }
}
