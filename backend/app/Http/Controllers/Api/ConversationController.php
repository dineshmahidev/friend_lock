<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\AppNotification;
use App\Models\Block;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $conversations = Conversation::query()
            ->with(['userOne', 'userTwo'])
            ->where('user_one_id', $viewer->id)
            ->orWhere('user_two_id', $viewer->id)
            ->orderByDesc('last_message_at')
            ->orderByDesc('id')
            ->get();

        return response()->json(
            $conversations->map(fn (Conversation $c) => ConversationResource::make($c, $viewer))->all(),
        );
    }

    public function show(Request $request, Conversation $conversation): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($conversation->involves($viewer->id), 404);

        return response()->json(ConversationResource::make($conversation, $viewer, true));
    }

    public function store(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $data = $request->validate([
            'userId' => ['required', 'integer', 'exists:users,id'],
        ]);

        abort_if((int) $data['userId'] === $viewer->id, 422, 'You cannot message yourself.');

        [$one, $two] = $viewer->id < (int) $data['userId']
            ? [$viewer->id, (int) $data['userId']]
            : [(int) $data['userId'], $viewer->id];

        $conversation = Conversation::firstOrCreate(
            ['user_one_id' => $one, 'user_two_id' => $two],
            ['last_message' => 'Say hi 👋', 'last_message_at' => now()],
        );

        return response()->json(ConversationResource::make($conversation, $viewer, true), 201);
    }

    public function messages(Request $request, Conversation $conversation): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($conversation->involves($viewer->id), 404);

        $before = (int) $request->query('before', 0);

        $messages = $conversation->messages()
            ->when($before > 0, fn ($q) => $q->where('id', '<', $before))
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->reverse()
            ->values();

        return response()->json([
            'data' => $messages->map(fn (Message $m) => MessageResource::make($m, $viewer->id))->all(),
            'nextBefore' => $messages->isNotEmpty() && $messages->first()->id > 1
                ? (int) $messages->first()->id
                : null,
        ]);
    }

    public function send(Request $request, Conversation $conversation): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($conversation->involves($viewer->id), 404);

        $data = $request->validate([
            'kind' => ['required', Rule::in(['text', 'image', 'voice'])],
            'text' => ['nullable', 'string', 'max:2000', 'required_if:kind,text'],
            'imageUrl' => ['nullable', 'string', 'max:2048', 'required_if:kind,image'],
            'audioUrl' => ['nullable', 'string', 'max:2048', 'required_if:kind,voice'],
            'durationSec' => ['nullable', 'integer', 'min:0', 'max:600'],
        ]);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $viewer->id,
            'kind' => $data['kind'],
            'text' => $data['text'] ?? null,
            'image_url' => $data['imageUrl'] ?? null,
            'audio_url' => $data['audioUrl'] ?? null,
            'duration_sec' => $data['durationSec'] ?? null,
        ]);

        $conversation->forceFill([
            'last_message' => $message->preview(),
            'last_message_at' => now(),
        ])->save();

        $recipientId = $conversation->otherUserId($viewer->id);

        AppNotification::create([
            'user_id' => $recipientId,
            'kind' => 'message',
            'title' => $viewer->name ?: 'New message',
            'body' => $message->preview(),
            'avatar_url' => $viewer->avatar_url,
        ]);

        return response()->json(MessageResource::make($message, $viewer->id), 201);
    }

    public function read(Request $request, Conversation $conversation): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($conversation->involves($viewer->id), 404);

        $conversation->messages()
            ->where('sender_id', '!=', $viewer->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(['unreadCount' => 0]);
    }

    /** No socket yet: the endpoint stores the flag so a future websocket can broadcast it. */
    public function typing(Request $request, Conversation $conversation): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($conversation->involves($viewer->id), 404);

        $data = $request->validate(['typing' => ['required', 'boolean']]);

        return response()->json(['typing' => (bool) $data['typing']]);
    }

    public function destroy(Request $request, Conversation $conversation): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($conversation->involves($viewer->id), 404);

        $otherId = $conversation->otherUserId($viewer->id);

        Block::firstOrCreate(['blocker_id' => $viewer->id, 'blocked_id' => $otherId]);
        $conversation->delete();

        return response()->json(['message' => 'Conversation removed and user blocked.']);
    }
}
