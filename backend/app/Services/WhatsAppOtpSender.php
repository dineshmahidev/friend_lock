<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Sends login codes. The `log` driver is the default so the whole flow works locally
 * with zero credentials; switch WHATSAPP_DRIVER=meta and fill WHATSAPP_* to go live.
 */
class WhatsAppOtpSender
{
    public function driver(): string
    {
        return (string) config('services.whatsapp.driver', 'log');
    }

    public function send(string $phone, string $code): void
    {
        if ($this->driver() !== 'meta') {
            Log::info('OTP code issued', ['phone' => $phone, 'code' => $code]);

            return;
        }

        $token = config('services.whatsapp.token');
        $phoneId = config('services.whatsapp.phone_id');

        if (! $token || ! $phoneId) {
            throw new \RuntimeException('WhatsApp driver is meta but WHATSAPP_TOKEN / WHATSAPP_PHONE_ID are missing.');
        }

        $response = Http::withToken($token)->acceptJson()->post(
            "https://graph.facebook.com/v21.0/{$phoneId}/messages",
            [
                'messaging_product' => 'whatsapp',
                'to' => '91'.$phone,
                'type' => 'template',
                'template' => [
                    'name' => config('services.whatsapp.template', 'friend_lock_otp'),
                    'language' => ['code' => config('services.whatsapp.language', 'en')],
                    'components' => [[
                        'type' => 'body',
                        'parameters' => [['type' => 'text', 'text' => $code]],
                    ]],
                ],
            ],
        );

        if ($response->failed()) {
            Log::error('WhatsApp OTP delivery failed', ['status' => $response->status(), 'body' => $response->json()]);

            throw new \RuntimeException('Could not deliver the WhatsApp code.');
        }
    }
}
