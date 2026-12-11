<?php

namespace App\Services;

use App\Models\OtpCode;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class OtpService
{
    public const TTL_SECONDS = 300;

    public function __construct(private WhatsAppOtpSender $sender) {}

    public static function normalisePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';

        if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
            $digits = substr($digits, 2);
        }

        return $digits;
    }

    public function send(string $phone): array
    {
        $phone = self::normalisePhone($phone);

        if (strlen($phone) !== 10) {
            throw ValidationException::withMessages([
                'phone' => 'Enter a valid 10-digit mobile number.',
            ]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        OtpCode::query()->where('phone', $phone)->whereNull('consumed_at')->delete();

        $otp = OtpCode::create([
            'phone' => $phone,
            'code_hash' => Hash::make($code),
            'expires_at' => now()->addSeconds(self::TTL_SECONDS),
        ]);

        $this->sender->send($phone, $code);

        return [
            'requestId' => (string) $otp->id,
            'expiresIn' => self::TTL_SECONDS,
            'isMock' => $this->sender->driver() !== 'meta',
            // Never exposed outside local/testing; see OtpController.
            'code' => $code,
        ];
    }

    public function verify(string $phone, string $code): User
    {
        $phone = self::normalisePhone($phone);

        $otp = OtpCode::query()
            ->where('phone', $phone)
            ->whereNull('consumed_at')
            ->latest('id')
            ->first();

        if (! $otp || ! $otp->isUsable()) {
            throw ValidationException::withMessages([
                'code' => 'That code has expired. Request a new one.',
            ]);
        }

        if (! Hash::check($code, $otp->code_hash)) {
            $otp->increment('attempts');

            throw ValidationException::withMessages([
                'code' => 'That code does not match. Check the digits and try again.',
            ]);
        }

        $otp->forceFill(['consumed_at' => now()])->save();

        $user = User::firstOrCreate(
            ['phone' => $phone],
            ['name' => '', 'online' => true, 'last_active_at' => now()],
        );

        $user->forceFill(['online' => true, 'last_active_at' => now()])->save();

        return $user;
    }
}
