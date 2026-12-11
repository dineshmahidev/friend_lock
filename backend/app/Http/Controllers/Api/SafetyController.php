<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Block;
use App\Models\Report;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SafetyController extends Controller
{
    public function blocked(Request $request): JsonResponse
    {
        $viewer = $request->user();

        $users = $viewer->blockedUsers()->get();

        return response()->json($users->map(fn (User $user) => UserResource::make($user, $viewer))->all());
    }

    public function block(Request $request, User $user): JsonResponse
    {
        $viewer = $request->user();
        abort_if($viewer->id === $user->id, 422, 'You cannot block yourself.');

        Block::firstOrCreate(['blocker_id' => $viewer->id, 'blocked_id' => $user->id]);

        return response()->json(['blocked' => true]);
    }

    public function unblock(Request $request, User $user): JsonResponse
    {
        Block::query()
            ->where('blocker_id', $request->user()->id)
            ->where('blocked_id', $user->id)
            ->delete();

        return response()->json(['blocked' => false]);
    }

    public function report(Request $request, User $user): JsonResponse
    {
        $viewer = $request->user();

        $data = $request->validate([
            'reason' => ['required', 'string', 'max:80'],
            'details' => ['nullable', 'string', 'max:1000'],
            'block' => ['nullable', 'boolean'],
        ]);

        Report::create([
            'reporter_id' => $viewer->id,
            'reported_id' => $user->id,
            'reason' => $data['reason'],
            'details' => $data['details'] ?? null,
        ]);

        if ($request->boolean('block')) {
            Block::firstOrCreate(['blocker_id' => $viewer->id, 'blocked_id' => $user->id]);
        }

        return response()->json(['reported' => true], 201);
    }
}
