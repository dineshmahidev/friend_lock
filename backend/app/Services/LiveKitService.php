<?php

namespace App\Services;

use Agence104\LiveKit\AccessToken;
use Agence104\LiveKit\AccessTokenOptions;
use Agence104\LiveKit\VideoGrant;
use App\Models\User;
use Illuminate\Support\Str;

/**
 * Mints short-lived LiveKit access tokens. The API secret never leaves the server,
 * and every token is scoped to one room and one participant.
 */
class LiveKitService
{
    public function configured(): bool
    {
        return filled(config('services.livekit.url'))
            && filled(config('services.livekit.api_key'))
            && filled(config('services.livekit.api_secret'));
    }

    public function roomNameFor(string $kind, ?string $requested, int $userId): string
    {
        $slug = Str::slug((string) $requested);

        if ($slug === '') {
            $slug = $kind.'-'.$userId.'-'.Str::lower(Str::random(8));
        }

        return 'fl_'.$slug;
    }

    public function token(User $user, string $roomName, string $kind = 'audio'): array
    {
        if (! $this->configured()) {
            throw new \RuntimeException('LiveKit is not configured.');
        }

        $ttl = (int) config('services.livekit.ttl', 3600);
        $canPublish = $kind !== 'room';

        $options = new AccessTokenOptions([
            'identity' => (string) $user->id,
            'name' => (string) ($user->name ?: 'Friend Lock user'),
            'ttl' => $ttl,
        ]);

        $grant = (new VideoGrant())
            ->setRoomJoin(true)
            ->setRoomName($roomName)
            ->setCanSubscribe(true)
            ->setCanPublish($canPublish)
            ->setCanPublishData(true);

        $token = (new AccessToken(
            config('services.livekit.api_key'),
            config('services.livekit.api_secret'),
            $options,
        ))->setGrant($grant)->toJwt();

        return [
            'token' => $token,
            'url' => config('services.livekit.url'),
            'roomName' => $roomName,
            'identity' => (string) $user->id,
            'kind' => $kind,
            'expiresIn' => $ttl,
        ];
    }
}
