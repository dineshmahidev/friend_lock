<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\RoomResource;
use App\Models\LiveRoom;
use App\Services\LiveKitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LiveRoomController extends Controller
{
    public function __construct(private LiveKitService $livekit) {}

    public function index(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $request->validate([
            'category' => ['nullable', Rule::in(['all', 'music', 'talk', 'games', 'wellness', 'late-night'])],
        ]);

        $category = $request->query('category', 'all');

        $rooms = LiveRoom::query()
            ->with('host')
            ->when($category !== 'all', fn ($q) => $q->where('category', $category))
            ->orderByDesc('is_live')
            ->orderByDesc('listeners')
            ->get();

        return response()->json($rooms->map(fn (LiveRoom $room) => RoomResource::make($room, $viewer))->all());
    }

    public function show(Request $request, LiveRoom $room): JsonResponse
    {
        $room->load('host');

        return response()->json(RoomResource::make($room, $request->user()));
    }

    public function join(Request $request, LiveRoom $room): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($room->is_live, 410, 'This room has ended.');

        $room->increment('listeners');

        if ($this->livekit->configured()) {
            $session = $this->livekit->token($viewer, $room->room_name, 'room');

            return response()->json([
                'room' => RoomResource::make($room->fresh('host'), $viewer),
                'livekit' => $session,
                'configured' => true,
            ]);
        }

        return response()->json([
            'room' => RoomResource::make($room->fresh('host'), $viewer),
            'livekit' => null,
            'configured' => false,
            'message' => 'Room joined in preview mode. Set the LIVEKIT_* variables to stream real audio.',
        ]);
    }

    public function leave(Request $request, LiveRoom $room): JsonResponse
    {
        if ($room->listeners > 0) {
            $room->decrement('listeners');
        }

        return response()->json(RoomResource::make($room->fresh('host'), $request->user()));
    }

    public function store(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $data = $request->validate([
            'title' => ['required', 'string', 'max:80'],
            'topic' => ['nullable', 'string', 'max:120'],
            'category' => ['required', Rule::in(['music', 'talk', 'games', 'wellness', 'late-night'])],
            'tags' => ['nullable', 'array', 'max:5'],
            'tags.*' => ['string', 'max:20'],
        ]);

        $room = LiveRoom::create([
            ...$data,
            'host_id' => $viewer->id,
            'room_name' => 'fl_room_'.$viewer->id.'_'.now()->timestamp,
            'is_live' => true,
            'listeners' => 0,
        ]);

        return response()->json(RoomResource::make($room->load('host'), $viewer), 201);
    }
}
