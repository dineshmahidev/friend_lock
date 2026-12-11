<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WalletTransaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WalletController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        $transactions = WalletTransaction::query()
            ->where('user_id', $user->id)
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (WalletTransaction $t) => [
                'id' => (string) $t->id,
                'amount' => $t->amount,
                'type' => $t->type,
                'description' => (string) $t->description,
                'createdAt' => $t->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'balance' => (int) $user->coins,
            'isPremium' => (bool) $user->is_premium,
            'transactions' => $transactions,
        ]);
    }

    /**
     * Credits coins. The Play Billing purchase token is accepted but not verified here:
     * production must call Google Play Developer API before crediting (docs/KEYS.md).
     */
    public function topUp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'coins' => ['required', 'integer', 'min:1', 'max:100000'],
            'reference' => ['nullable', 'string', 'max:191'],
        ]);

        $user = $request->user();

        if (! empty($data['reference']) && WalletTransaction::where('reference', $data['reference'])->exists()) {
            return response()->json(['message' => 'This purchase was already credited.'], 422);
        }

        DB::transaction(function () use ($user, $data) {
            $user->increment('coins', $data['coins']);

            WalletTransaction::create([
                'user_id' => $user->id,
                'amount' => $data['coins'],
                'type' => 'credit',
                'description' => 'Coin top-up',
                'reference' => $data['reference'] ?? null,
            ]);
        });

        return response()->json([
            'balance' => (int) $user->fresh()->coins,
            'credited' => (int) $data['coins'],
        ], 201);
    }
}
