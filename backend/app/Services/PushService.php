<?php

namespace App\Services;

use App\Models\AppNotification;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Delivers an in-app notification row to the user's devices through Expo's push
 * service. Tokens are registered by the app via `POST /api/devices`.
 *
 * Expo relays to FCM / APNs, so no Firebase credentials are needed on the server for
 * Expo push tokens; the Android build still needs `google-services.json`.
 * Disabled unless EXPO_PUSH_ENABLED=true so tests and local runs stay offline.
 */
class PushService
{
    public function enabled(): bool
    {
        return (bool) config('services.expo.push_enabled');
    }

    public function send(AppNotification $notification): void
    {
        if (! $this->enabled()) {
            return;
        }

        $tokens = $notification->user?->deviceTokens()->pluck('token')->all() ?? [];

        if ($tokens === []) {
            return;
        }

        $messages = array_map(fn (string $token) => [
            'to' => $token,
            'title' => $notification->title,
            'body' => (string) ($notification->body ?? ''),
            'sound' => $notification->kind === 'call' ? 'ringtone.wav' : 'default',
            'priority' => 'high',
            'channelId' => $notification->kind === 'call' ? 'incoming_calls' : 'default',
            'data' => [
                'notificationId' => (string) $notification->id,
                'kind' => $notification->kind,
            ],
        ], $tokens);

        foreach (array_chunk($messages, 100) as $chunk) {
            try {
                Http::timeout(5)
                    ->acceptJson()
                    ->withHeaders($this->headers())
                    ->post((string) config('services.expo.push_url'), $chunk)
                    ->json();
            } catch (\Throwable $error) {
                Log::warning('Expo push failed: '.$error->getMessage());
            }
        }
    }

    /** @return array<string, string> */
    private function headers(): array
    {
        $accessToken = config('services.expo.access_token');

        return filled($accessToken)
            ? ['Authorization' => 'Bearer '.$accessToken]
            : [];
    }
}
