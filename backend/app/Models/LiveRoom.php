<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LiveRoom extends Model
{
    protected $fillable = [
        'host_id', 'title', 'topic', 'category', 'tags', 'room_name', 'is_live', 'listeners',
    ];

    protected function casts(): array
    {
        return ['tags' => 'array', 'is_live' => 'boolean'];
    }

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }
}
