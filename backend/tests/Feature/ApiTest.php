<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\Conversation;
use App\Models\FriendshipMatch;
use App\Models\LiveRoom;
use App\Models\Like;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApiTest extends TestCase
{
    use RefreshDatabase;

    private function user(array $overrides = []): User
    {
        return User::create(array_merge([
            'phone' => '9'.random_int(100000000, 999999999),
            'name' => 'Test User',
            'birthdate' => now()->subYears(25),
            'gender' => 'female',
            'bio' => 'Testing bio',
            'city' => 'Mumbai',
            'avatar_url' => 'https://example.com/a.jpg',
            'photos' => ['https://example.com/a.jpg'],
            'interests' => ['music', 'coffee'],
            'latitude' => 19.0760,
            'longitude' => 72.8777,
            'online' => true,
            'profile_completed' => true,
            'last_active_at' => now(),
        ], $overrides));
    }

    public function test_otp_send_and_verify_issues_a_token(): void
    {
        $send = $this->postJson('/api/auth/otp/send', ['phone' => '9876543210']);

        $send->assertOk()->assertJsonStructure(['requestId', 'expiresIn', 'code']);
        $code = $send->json('code');

        $this->postJson('/api/auth/otp/verify', ['phone' => '9876543210', 'code' => '000000'])
            ->assertStatus(422);

        $verify = $this->postJson('/api/auth/otp/verify', ['phone' => '9876543210', 'code' => $code]);

        $verify->assertOk()->assertJsonStructure([
            'token', 'userId', 'phone', 'profileComplete', 'user' => ['id', 'name', 'interests'],
        ]);

        $this->assertSame('9876543210', $verify->json('phone'));
        $this->assertFalse($verify->json('profileComplete'));
    }

    public function test_otp_is_consumed_after_use(): void
    {
        $code = $this->postJson('/api/auth/otp/send', ['phone' => '9876543211'])->json('code');

        $this->postJson('/api/auth/otp/verify', ['phone' => '9876543211', 'code' => $code])->assertOk();
        $this->postJson('/api/auth/otp/verify', ['phone' => '9876543211', 'code' => $code])->assertStatus(422);
    }

    public function test_demo_session_returns_a_completed_profile(): void
    {
        $this->seed(\Database\Seeders\DemoDataSeeder::class);

        $response = $this->postJson('/api/auth/demo');

        $response->assertOk()->assertJsonPath('profileComplete', true);
        $this->assertNotEmpty($response->json('token'));
    }

    public function test_discover_excludes_viewer_and_filters_gender_and_interests(): void
    {
        $viewer = $this->user(['interests' => ['music']]);
        $this->user(['name' => 'Match', 'gender' => 'female', 'interests' => ['music']]);
        $this->user(['name' => 'Wrong gender', 'gender' => 'male', 'interests' => ['music']]);
        $this->user(['name' => 'Wrong interest', 'gender' => 'female', 'interests' => ['gaming']]);

        Sanctum::actingAs($viewer);

        $response = $this->getJson('/api/discover?gender=female&interests=music&online=1');

        $response->assertOk();
        $names = collect($response->json('data'))->pluck('name');
        $this->assertTrue($names->contains('Match'));
        $this->assertFalse($names->contains('Wrong gender'));
        $this->assertFalse($names->contains('Wrong interest'));
        $this->assertFalse($names->contains('Test User'));
    }

    public function test_like_creates_a_match_when_reciprocated(): void
    {
        $viewer = $this->user();
        $other = $this->user(['name' => 'Reciprocal']);

        Like::create(['sender_id' => $other->id, 'receiver_id' => $viewer->id, 'type' => 'like']);

        Sanctum::actingAs($viewer);

        $this->postJson('/api/likes', ['userId' => $other->id, 'action' => 'like'])
            ->assertOk()
            ->assertJsonPath('matched', true);

        $this->assertDatabaseCount('matches', 1);
        $this->assertDatabaseHas('app_notifications', ['user_id' => $viewer->id, 'kind' => 'match']);
    }

    public function test_blocked_profiles_disappear_from_discover(): void
    {
        $viewer = $this->user();
        $other = $this->user(['name' => 'Blocked person']);

        Sanctum::actingAs($viewer);

        $this->postJson("/api/users/{$other->id}/block")->assertOk();
        $this->assertCount(0, $this->getJson('/api/discover')->json('data'));

        $this->deleteJson("/api/users/{$other->id}/block")->assertOk();
        $this->assertCount(1, $this->getJson('/api/discover')->json('data'));
    }

    public function test_conversation_flow_send_list_and_read(): void
    {
        $viewer = $this->user();
        $other = $this->user(['name' => 'Chat partner']);

        Sanctum::actingAs($viewer);

        $conversation = $this->postJson('/api/conversations', ['userId' => $other->id])
            ->assertCreated()
            ->json();

        $id = $conversation['id'];

        $message = $this->postJson("/api/conversations/{$id}/messages", [
            'kind' => 'text',
            'text' => 'Hey there',
        ])->assertCreated()->json();

        $this->assertSame((string) $viewer->id, $message['senderId']);
        $this->assertSame('Hey there', $message['text']);

        $list = $this->getJson('/api/conversations')->assertOk()->json();
        $this->assertCount(1, $list);
        $this->assertSame('Chat partner', $list[0]['participant']['name']);
        $this->assertSame('Hey there', $list[0]['lastMessage']);

        $this->assertDatabaseHas('app_notifications', ['user_id' => $other->id, 'kind' => 'message']);

        Sanctum::actingAs($other);
        $this->assertSame(1, $this->getJson('/api/conversations')->json()[0]['unreadCount']);

        $this->postJson("/api/conversations/{$id}/read")->assertOk();
        $this->assertSame(0, $this->getJson('/api/conversations')->json()[0]['unreadCount']);
    }

    public function test_other_users_cannot_read_a_conversation(): void
    {
        $owner = $this->user();
        $other = $this->user();
        $stranger = $this->user();

        [$one, $two] = FriendshipMatch::pair($owner->id, $other->id);
        $conversation = Conversation::create(['user_one_id' => $one, 'user_two_id' => $two]);

        Sanctum::actingAs($stranger);

        $this->getJson("/api/conversations/{$conversation->id}")->assertNotFound();
        $this->postJson("/api/conversations/{$conversation->id}/messages", [
            'kind' => 'text', 'text' => 'nope',
        ])->assertNotFound();
    }

    public function test_call_token_returns_503_when_livekit_is_not_configured(): void
    {
        config(['services.livekit.url' => null, 'services.livekit.api_key' => null, 'services.livekit.api_secret' => null]);

        Sanctum::actingAs($this->user());

        $this->postJson('/api/calls/token', ['kind' => 'audio'])
            ->assertStatus(503)
            ->assertJsonPath('configured', false);
    }

    public function test_call_token_is_signed_when_livekit_is_configured(): void
    {
        config([
            'services.livekit.url' => 'wss://example.livekit.cloud',
            'services.livekit.api_key' => 'test-key',
            'services.livekit.api_secret' => str_repeat('a', 64),
        ]);

        Sanctum::actingAs($this->user());

        $response = $this->postJson('/api/calls/token', ['kind' => 'video', 'roomName' => 'Demo Room'])
            ->assertOk();

        $this->assertSame('fl_demo-room', $response->json('roomName'));
        $this->assertSame('wss://example.livekit.cloud', $response->json('url'));
        $this->assertSame(2, substr_count($response->json('token'), '.'));
    }

    public function test_call_log_returns_history_and_missed_notification(): void
    {
        $viewer = $this->user();
        $other = $this->user(['name' => 'Caller']);

        Sanctum::actingAs($viewer);

        $this->postJson('/api/calls/log', [
            'userId' => $other->id,
            'type' => 'voice',
            'direction' => 'incoming',
            'status' => 'missed',
        ])->assertCreated();

        $history = $this->getJson('/api/calls/history')->assertOk()->json();

        $this->assertCount(1, $history);
        $this->assertSame('missed', $history[0]['direction']);
        $this->assertSame('Caller', $history[0]['user']['name']);
        $this->assertDatabaseHas('app_notifications', ['user_id' => $viewer->id, 'kind' => 'call']);
    }

    public function test_live_rooms_join_and_leave_adjust_listeners_and_return_tokens(): void
    {
        config([
            'services.livekit.url' => 'wss://example.livekit.cloud',
            'services.livekit.api_key' => 'test-key',
            'services.livekit.api_secret' => str_repeat('a', 64),
        ]);

        $host = $this->user();
        $viewer = $this->user();

        $room = LiveRoom::create([
            'host_id' => $host->id,
            'title' => 'Room',
            'category' => 'talk',
            'room_name' => 'fl_room_seed',
            'is_live' => true,
            'listeners' => 4,
        ]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/live/rooms')->assertOk()->assertJsonCount(1);
        $this->postJson("/api/live/rooms/{$room->id}/join")
            ->assertOk()
            ->assertJsonPath('configured', true)
            ->assertJsonPath('room.listeners', 5)
            ->assertJsonStructure(['livekit' => ['token', 'url']]);
        $this->assertSame(5, $room->fresh()->listeners);

        $this->postJson("/api/live/rooms/{$room->id}/leave")->assertOk();
        $this->assertSame(4, $room->fresh()->listeners);
    }

    public function test_notifications_can_be_listed_and_marked_read(): void
    {
        $viewer = $this->user();

        AppNotification::create(['user_id' => $viewer->id, 'kind' => 'like', 'title' => 'Hello']);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/notifications')->assertOk()->assertJsonCount(1);
        $this->getJson('/api/notifications/unread-count')->assertJsonPath('unreadCount', 1);

        $this->postJson('/api/notifications/read')->assertOk();
        $this->getJson('/api/notifications/unread-count')->assertJsonPath('unreadCount', 0);
    }

    public function test_wallet_top_up_credits_once_per_reference(): void
    {
        $viewer = $this->user(['coins' => 10]);

        Sanctum::actingAs($viewer);

        $this->postJson('/api/wallet/topup', ['coins' => 100, 'reference' => 'order-1'])
            ->assertCreated()
            ->assertJsonPath('balance', 110);

        $this->postJson('/api/wallet/topup', ['coins' => 100, 'reference' => 'order-1'])
            ->assertStatus(422);

        $this->getJson('/api/wallet')->assertJsonPath('balance', 110);
    }

    public function test_me_endpoint_returns_the_authenticated_profile(): void
    {
        $viewer = $this->user(['name' => 'Riya']);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/me')->assertOk()->assertJsonPath('name', 'Riya');
    }

    public function test_profile_update_normalises_age_and_photo(): void
    {
        $viewer = $this->user();

        Sanctum::actingAs($viewer);

        $response = $this->patchJson('/api/me', [
            'name' => 'Updated Name',
            'age' => 30,
            'gender' => 'other',
            'interests' => ['tech', 'gaming'],
            'photoUrl' => 'https://example.com/new.jpg',
        ]);

        $response->assertOk()
            ->assertJsonPath('name', 'Updated Name')
            ->assertJsonPath('age', 30)
            ->assertJsonPath('photo', 'https://example.com/new.jpg');

        $this->assertDatabaseHas('users', ['id' => $viewer->id, 'gender' => 'other']);
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/discover')->assertUnauthorized();
        $this->getJson('/api/conversations')->assertUnauthorized();
    }
}
