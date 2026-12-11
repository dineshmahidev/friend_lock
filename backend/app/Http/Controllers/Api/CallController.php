<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CallResource;
use App\Models\CallLog;
use App\Models\User;
use App\Services\LiveKitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CallController extends Controller
{
    public function __construct(private LiveKitService $livekit) {}

    public function history(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $calls = CallLog::query()
            ->with(['caller', 'callee'])
            ->where('caller_id', $viewer->id)
            ->orWhere('callee_id', $viewer->id)
            ->latest()
            ->limit(100)
            ->get();

        return response()->json($calls->map(fn (CallLog $call) => CallResource::make($call, $viewer))->all());
    }

    public function token(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $data = $request->validate([
            'kind' => ['required', Rule::in(['audio', 'video', 'room'])],
            'roomName' => ['nullable', 'string', 'max:100'],
        ]);

        $roomName = $this->livekit->roomNameFor($data['kind'], $data['roomName'] ?? null, $viewer->id);

        if (! $this->livekit->configured()) {
            return response()->json([
                'message' => 'LiveKit is not configured on the backend. Set LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET.',
                'configured' => false,
                'roomName' => $roomName,
            ], 503);
        }

        return response()->json($this->livekit->token($viewer, $roomName, $data['kind']));
    }

    public function log(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $data = $request->validate([
            'userId' => ['required', 'integer', 'exists:users,id'],
            'type' => ['required', Rule::in(['voice', 'video'])],
            'direction' => ['required', Rule::in(['outgoing', 'incoming'])],
            'status' => ['nullable', Rule::in(['ended', 'missed', 'rejected'])],
            'durationSec' => ['nullable', 'integer', 'min:0', 'max:86400'],
            'roomName' => ['nullable', 'string', 'max:120'],
        ]);

        $outgoing = $data['direction'] === 'outgoing';
        $otherId = (int) $data['userId'];

        $call = CallLog::create([
            'caller_id' => $outgoing ? $viewer->id : $otherId,
            'callee_id' => $outgoing ? $otherId : $viewer->id,
            'type' => $data['type'],
            'status' => $data['status'] ?? 'ended',
            'duration_sec' => $data['durationSec'] ?? 0,
            'room_name' => $data['roomName'] ?? null,
        ]);

        if ($data['status'] === 'missed') {
            \App\Models\AppNotification::create([
                'user_id' => $call->callee_id,
                'kind' => 'call',
                'title' => 'Missed '.$data['type'].' call',
                'body' => $viewer->name.' tried to call you.',
                'avatar_url' => $viewer->avatar_url,
            ]);
        }

        return response()->json(CallResource::make($call->load(['caller', 'callee']), $viewer), 201);
    }
}
