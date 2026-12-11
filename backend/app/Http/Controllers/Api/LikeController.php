<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\AppNotification;
use App\Models\FriendshipMatch;
use App\Models\Like;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LikeController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $data = $request->validate([
            'userId' => ['required', 'integer', 'exists:users,id'],
            'action' => ['required', Rule::in(['like', 'pass', 'favourite'])],
        ]);

        abort_if((int) $data['userId'] === $viewer->id, 422, 'You cannot like your own profile.');

        $like = Like::updateOrCreate(
            ['sender_id' => $viewer->id, 'receiver_id' => (int) $data['userId']],
            ['type' => $data['action']],
        );

        $matched = false;

        if ($data['action'] === 'like') {
            $reciprocal = Like::query()
                ->where('sender_id', (int) $data['userId'])
                ->where('receiver_id', $viewer->id)
                ->where('type', 'like')
                ->exists();

            if ($reciprocal) {
                [$one, $two] = FriendshipMatch::pair($viewer->id, (int) $data['userId']);

                FriendshipMatch::firstOrCreate(['user_one_id' => $one, 'user_two_id' => $two]);

                $other = User::find((int) $data['userId']);

                AppNotification::create([
                    'user_id' => $viewer->id,
                    'kind' => 'match',
                    'title' => 'It is a match!',
                    'body' => $other?->name.' likes you back.',
                    'avatar_url' => $other?->avatar_url,
                ]);

                $matched = true;
            }
        }

        return response()->json([
            'id' => (string) $like->id,
            'type' => $like->type,
            'matched' => $matched,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $viewer = $request->user();
        $type = $request->query('type', 'received');

        if ($type === 'matches') {
            $matches = FriendshipMatch::query()
                ->where('user_one_id', $viewer->id)
                ->orWhere('user_two_id', $viewer->id)
                ->latest()
                ->get();

            $entries = $matches->map(function (FriendshipMatch $match) use ($viewer) {
                $otherId = $match->user_one_id === $viewer->id ? $match->user_two_id : $match->user_one_id;
                $other = User::find($otherId);

                return $other ? $this->entry((string) $match->id, $other, 'match', $match->created_at, $viewer) : null;
            })->filter()->values();
        } elseif ($type === 'sent' || $type === 'favourite') {
            $likes = Like::query()
                ->where('sender_id', $viewer->id)
                ->when($type === 'favourite', fn ($q) => $q->where('type', 'favourite'))
                ->when($type === 'sent', fn ($q) => $q->whereIn('type', ['like', 'favourite']))
                ->latest()
                ->get();

            $entries = $likes->map(fn (Like $like) => $like->receiver
                ? $this->entry((string) $like->id, $like->receiver, 'sent', $like->created_at, $viewer)
                : null)->filter()->values();
        } else {
            $likes = Like::query()
                ->where('receiver_id', $viewer->id)
                ->where('type', 'like')
                ->latest()
                ->get();

            $entries = $likes->map(fn (Like $like) => $like->sender
                ? $this->entry((string) $like->id, $like->sender, 'received', $like->created_at, $viewer)
                : null)->filter()->values();
        }

        return response()->json($entries);
    }

    private function entry(string $id, User $user, string $type, $createdAt, User $viewer): array
    {
        return [
            'id' => $id,
            'user' => UserResource::make($user, $viewer),
            'type' => $type,
            'createdAt' => $createdAt?->toIso8601String(),
            'isNew' => $createdAt?->isAfter(now()->subDay()) ?? false,
            // Received likes are blurred until the viewer is premium, per product rules.
            'premiumLocked' => $type === 'received' && ! $viewer->is_premium,
        ];
    }
}
