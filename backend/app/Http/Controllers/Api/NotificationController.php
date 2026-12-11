<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationResource;
use App\Models\AppNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $notifications = AppNotification::query()
            ->where('user_id', $request->user()->id)
            ->latest()
            ->limit(100)
            ->get();

        return response()->json(
            $notifications->map(fn (AppNotification $n) => NotificationResource::make($n))->all(),
        );
    }

    public function read(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['nullable', 'array'],
            'ids.*' => ['integer'],
        ]);

        $query = AppNotification::query()
            ->where('user_id', $request->user()->id)
            ->whereNull('read_at');

        if (! empty($data['ids'])) {
            $query->whereIn('id', $data['ids']);
        }

        $updated = $query->update(['read_at' => now()]);

        return response()->json(['updated' => $updated, 'unreadCount' => 0]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $count = AppNotification::query()
            ->where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->count();

        return response()->json(['unreadCount' => $count]);
    }
}
