<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function __construct(private OtpService $otp) {}

    public function sendOtp(Request $request): JsonResponse
    {
        $data = $request->validate(['phone' => ['required', 'string', 'max:20']]);
        $result = $this->otp->send($data['phone']);

        if (! (app()->environment(['local', 'testing']) || config('app.debug'))) {
            unset($result['code']);
        }

        return response()->json($result);
    }

    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:20'],
            'code' => ['required', 'digits:6'],
        ]);

        $user = $this->otp->verify($data['phone'], $data['code']);

        return response()->json($this->sessionPayload($user));
    }

    /** Test shortcut used by the app's "Skip for now" buttons. */
    public function demo(): JsonResponse
    {
        $user = User::query()->where('phone', config('app.demo_phone'))->first()
            ?? User::query()->where('profile_completed', true)->first();

        abort_if(! $user, 404, 'Run `php artisan db:seed` to create the demo account.');

        return response()->json($this->sessionPayload($user));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Signed out.']);
    }

    public function destroyAccount(Request $request): JsonResponse
    {
        $request->user()->tokens()->delete();
        $request->user()->delete();

        return response()->json(['message' => 'Account deleted.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            ...UserResource::make($user),
            'phone' => (string) $user->phone,
        ]);
    }

    private function sessionPayload(User $user): array
    {
        $token = $user->createToken('mobile')->plainTextToken;

        return [
            'token' => $token,
            'userId' => (string) $user->id,
            'phone' => (string) $user->phone,
            'profileComplete' => $user->isProfileComplete(),
            'user' => UserResource::make($user),
        ];
    }
}
