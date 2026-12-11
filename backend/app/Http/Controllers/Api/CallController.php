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
            'callId' => ['nullable', 'integer', 'exists:call_logs,id'],
            'userId' => ['required_without:callId', 'integer', 'exists:users,id'],
            'type' => ['required_without:callId', Rule::in(['voice', 'video'])],
            'direction' => ['required_without:callId', Rule::in(['outgoing', 'incoming'])],
            'status' => ['nullable', Rule::in(['ended', 'missed', 'rejected', 'ringing', 'accepted', 'cancelled'])],
            'durationSec' => ['nullable', 'integer', 'min:0', 'max:86400'],
            'roomName' => ['nullable', 'string', 'max:120'],
        ]);

        if (! empty($data['callId'])) {
            $call = CallLog::query()
                ->where('id', $data['callId'])
                ->where(fn ($q) => $q->where('caller_id', $viewer->id)->orWhere('callee_id', $viewer->id))
                ->firstOrFail();

            $call->forceFill([
                'status' => $data['status'] ?? $call->status,
                'duration_sec' => array_key_exists('durationSec', $data) ? ($data['durationSec'] ?? $call->duration_sec) : $call->duration_sec,
                'room_name' => $data['roomName'] ?? $call->room_name,
            ])->save();

            return response()->json(CallResource::make($call->load(['caller', 'callee']), $viewer), 200);
        }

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

        if (($data['status'] ?? null) === 'missed') {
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

    public function invite(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $data = $request->validate([
            'userId' => ['required', 'integer', 'exists:users,id'],
            'type' => ['required', Rule::in(['voice', 'video'])],
        ]);

        $otherId = (int) $data['userId'];
        abort_if($otherId === $viewer->id, 422, 'You cannot call yourself.');
        abort_if($viewer->hasBlocked($otherId) || $viewer->isBlockedBy($otherId), 404);

        $roomName = 'call-'.$viewer->id.'-'.$otherId.'-'.\Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(6));

        $call = CallLog::create([
            'caller_id' => $viewer->id,
            'callee_id' => $otherId,
            'type' => $data['type'],
            'status' => 'ringing',
            'duration_sec' => 0,
            'room_name' => $roomName,
        ]);

        \App\Models\AppNotification::create([
            'user_id' => $otherId,
            'kind' => 'call',
            'title' => 'Incoming '.($data['type'] === 'video' ? 'video' : 'voice').' call',
            'body' => ($viewer->name ?: 'Someone').' is calling you',
            'avatar_url' => $viewer->avatar_url,
        ]);

        return response()->json([
            'call' => CallResource::make($call->load(['caller', 'callee']), $viewer),
            'roomName' => $roomName,
            'type' => $data['type'],
        ], 201);
    }

    public function incoming(Request $request): JsonResponse
    {
        $viewer = $request->user();
        $since = now()->subSeconds(60);

        $calls = CallLog::query()
            ->with(['caller', 'callee'])
            ->where('callee_id', $viewer->id)
            ->where('status', 'ringing')
            ->where('created_at', '>=', $since)
            ->latest()
            ->limit(10)
            ->get();

        return response()->json($calls->map(fn (CallLog $call) => [
            'id' => (string) $call->id,
            'roomName' => (string) $call->room_name,
            'type' => $call->type === 'video' ? 'video' : 'voice',
            'caller' => \App\Http\Resources\UserResource::make($call->caller, $viewer),
            'createdAt' => $call->created_at?->toIso8601String(),
        ])->all());
    }

    public function accept(Request $request, CallLog $call): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($call->callee_id === $viewer->id, 404);
        abort_unless($call->status === 'ringing', 422, 'This call is no longer ringing.');

        $call->forceFill(['status' => 'accepted'])->save();

        $kind = $call->type === 'video' ? 'video' : 'audio';
        $token = $this->livekit->token($viewer, (string) $call->room_name, $kind);

        return response()->json([
            'callId' => (string) $call->id,
            'roomName' => (string) $call->room_name,
            'token' => $token,
        ]);
    }

    public function decline(Request $request, CallLog $call): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($call->callee_id === $viewer->id, 404);
        abort_if(! in_array($call->status, ['ringing', 'accepted'], true), 422);

        $call->forceFill(['status' => 'rejected'])->save();

        \App\Models\AppNotification::create([
            'user_id' => $call->caller_id,
            'kind' => 'call',
            'title' => 'Call declined',
            'body' => ($viewer->name ?: 'Someone').' declined your call.',
            'avatar_url' => $viewer->avatar_url,
        ]);

        return response()->json(['status' => 'rejected']);
    }

    public function cancel(Request $request, CallLog $call): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($call->caller_id === $viewer->id, 404);
        abort_if(! in_array($call->status, ['ringing', 'accepted'], true), 422);

        $call->forceFill(['status' => 'cancelled'])->save();

        return response()->json(['status' => 'cancelled']);
    }
}

