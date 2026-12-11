<?php

namespace Database\Seeders;

use App\Models\AppNotification;
use App\Models\CallLog;
use App\Models\Conversation;
use App\Models\FriendshipMatch;
use App\Models\Like;
use App\Models\LiveRoom;
use App\Models\Message;
use App\Models\User;
use App\Models\WalletTransaction;
use Illuminate\Database\Seeder;

class DemoDataSeeder extends Seeder
{
    private const UNSPLASH = 'https://images.unsplash.com/photo-';

    private function portrait(string $id, int $width = 900, int $height = 1200): string
    {
        return self::UNSPLASH.$id."?auto=format&fit=crop&w={$width}&h={$height}&q=80";
    }

    public function run(): void
    {
        $demo = $this->person('9876543210', [
            'name' => 'Riya Sharma',
            'birthdate' => now()->subYears(24),
            'gender' => 'female',
            'bio' => 'Designer by day, playlist curator by night. Looking for people who say yes to spontaneous plans.',
            'city' => 'Bandra West, Mumbai',
            'photo' => '1524250502761-1ac6f2e30d43',
            'interests' => ['art', 'music', 'coffee', 'travel'],
            'lat' => 19.0596,
            'lng' => 72.8295,
            'online' => true,
            'verified' => true,
            'coins' => 240,
        ]);

        $people = [
            'u1' => $this->person('9000000001', [
                'name' => 'Anna', 'age' => 24, 'gender' => 'female',
                'bio' => 'Sunset chaser, cold brew addict. Show me your favourite hidden cafe.',
                'city' => 'Bandra, Mumbai', 'photo' => '1524504388940-b1c1722653e1',
                'interests' => ['travel', 'music', 'coffee'], 'lat' => 19.0760, 'lng' => 72.8400,
                'online' => true, 'verified' => true,
            ]),
            'u2' => $this->person('9000000002', [
                'name' => 'Rhea', 'age' => 26, 'gender' => 'female',
                'bio' => 'Bookstore wanderer. I will absolutely drag you to a gallery opening.',
                'city' => 'Powai, Mumbai', 'photo' => '1494790108377-be9c29b29330',
                'interests' => ['coffee', 'art', 'books'], 'lat' => 19.1176, 'lng' => 72.9060,
                'online' => false, 'verified' => true,
            ]),
            'u3' => $this->person('9000000003', [
                'name' => 'Kabir', 'age' => 27, 'gender' => 'male',
                'bio' => 'Co-op games and street food. Weekend football, weekday build sessions.',
                'city' => 'Andheri, Mumbai', 'photo' => '1506794778202-cad84cf45f1d',
                'interests' => ['gaming', 'tech', 'football'], 'lat' => 19.1136, 'lng' => 72.8697,
                'online' => true, 'verified' => false,
            ]),
            'u4' => $this->person('9000000004', [
                'name' => 'Mira', 'age' => 23, 'gender' => 'female',
                'bio' => 'Rooftop gigs, neon lights and very questionable karaoke choices.',
                'city' => 'Colaba, Mumbai', 'photo' => '1534528741775-53994a69daeb',
                'interests' => ['music', 'nightlife', 'fashion'], 'lat' => 18.9067, 'lng' => 72.8147,
                'online' => true, 'verified' => true,
            ]),
            'u5' => $this->person('9000000005', [
                'name' => 'Aditya', 'age' => 29, 'gender' => 'male',
                'bio' => 'Gym at 6, biryani at 8. Looking for a running partner who talks.',
                'city' => 'Juhu, Mumbai', 'photo' => '1500648767791-00dcc994a43e',
                'interests' => ['gym', 'football', 'food'], 'lat' => 19.1075, 'lng' => 72.8263,
                'online' => false, 'verified' => true,
            ]),
            'u6' => $this->person('9000000006', [
                'name' => 'Sana', 'age' => 25, 'gender' => 'female',
                'bio' => 'Yoga teacher, dog person, constantly rescuing plants.',
                'city' => 'Versova, Mumbai', 'photo' => '1517841905240-472988babdf9',
                'interests' => ['books', 'yoga', 'pets'], 'lat' => 19.1316, 'lng' => 72.8146,
                'online' => true, 'verified' => true,
            ]),
            'u7' => $this->person('9000000007', [
                'name' => 'Ishaan', 'age' => 28, 'gender' => 'male',
                'bio' => 'Film photographer. I know every terrace with a good view.',
                'city' => 'Lower Parel, Mumbai', 'photo' => '1529626455594-4ff0802cfb7e',
                'interests' => ['photography', 'travel', 'food'], 'lat' => 18.9988, 'lng' => 72.8302,
                'online' => false, 'verified' => false,
            ]),
            'u8' => $this->person('9000000008', [
                'name' => 'Tanya', 'age' => 22, 'gender' => 'female',
                'bio' => 'Thrift hauls and latte art. Let us go to that new ceramics studio.',
                'city' => 'BKC, Mumbai', 'photo' => '1544005313-94ddf0286df2',
                'interests' => ['art', 'fashion', 'coffee'], 'lat' => 19.0659, 'lng' => 72.8675,
                'online' => true, 'verified' => true,
            ]),
            'u9' => $this->person('9000000009', [
                'name' => 'Neil', 'age' => 30, 'gender' => 'male',
                'bio' => 'Vinyl collector. Ask me about the 1979 record nobody bought.',
                'city' => 'Dadar, Mumbai', 'photo' => '1519085360753-af0119f7cbe7',
                'interests' => ['music', 'movies', 'gaming'], 'lat' => 19.0186, 'lng' => 72.8442,
                'online' => false, 'verified' => true,
            ]),
            'u10' => $this->person('9000000010', [
                'name' => 'Dev', 'age' => 27, 'gender' => 'male',
                'bio' => 'Cycling the coast road before sunrise. Coffee after, always.',
                'city' => 'Worli, Mumbai', 'photo' => '1531123897727-8f129e1688ce',
                'interests' => ['travel', 'tech', 'coffee'], 'lat' => 19.0176, 'lng' => 72.8172,
                'online' => true, 'verified' => false,
            ]),
        ];

        // Incoming likes -------------------------------------------------------
        foreach (['u5', 'u7', 'u10', 'u9'] as $index => $key) {
            Like::updateOrCreate(
                ['sender_id' => $people[$key]->id, 'receiver_id' => $demo->id],
                ['type' => 'like', 'created_at' => now()->subMinutes(12 + $index * 60)],
            );
        }

        // Likes the demo user sent --------------------------------------------
        foreach (['u4', 'u6', 'u3'] as $index => $key) {
            Like::updateOrCreate(
                ['sender_id' => $demo->id, 'receiver_id' => $people[$key]->id],
                ['type' => 'like', 'created_at' => now()->subMinutes(90 + $index * 400)],
            );
        }

        // Matches --------------------------------------------------------------
        foreach (['u1', 'u6'] as $key) {
            [$one, $two] = FriendshipMatch::pair($demo->id, $people[$key]->id);
            FriendshipMatch::firstOrCreate(['user_one_id' => $one, 'user_two_id' => $two]);
        }

        // Conversations --------------------------------------------------------
        $this->conversation($demo, $people['u1'], [
            ['from' => 'u1', 'text' => 'Heyy! Your gallery shots from Kala Ghoda were so good.', 'minutes' => 58, 'read' => true],
            ['from' => 'me', 'text' => 'Thank you! Shot them on a very old film camera actually.', 'minutes' => 54, 'read' => true],
            ['from' => 'u1', 'kind' => 'image', 'image' => $this->portrait('1524504388940-b1c1722653e1', 600, 700), 'minutes' => 20, 'read' => true],
            ['from' => 'u1', 'text' => 'This is the cafe I meant. Look at that light!', 'minutes' => 19, 'read' => true],
            ['from' => 'u1', 'text' => 'Okay but that cafe closes at 11, we should leave by 7?', 'minutes' => 2, 'read' => false],
        ]);

        $this->conversation($demo, $people['u3'], [
            ['from' => 'me', 'text' => 'Do you play anything other than shooters?', 'minutes' => 41, 'read' => true],
            ['from' => 'u3', 'kind' => 'voice', 'duration' => 12, 'minutes' => 36, 'read' => true],
            ['from' => 'u3', 'text' => 'Sending the clan invite now 🎮', 'minutes' => 35, 'read' => false],
        ]);

        $this->conversation($demo, $people['u6'], [
            ['from' => 'u6', 'text' => 'Sunday morning yoga on the terrace, bring a mat.', 'minutes' => 180, 'read' => true],
        ]);

        $this->conversation($demo, $people['u8'], [
            ['from' => 'me', 'text' => 'that ceramics place looks unreal', 'minutes' => 60 * 26, 'read' => true],
        ]);

        $this->conversation($demo, $people['u2'], [
            ['from' => 'u2', 'text' => 'Adding it to my list right now.', 'minutes' => 60 * 52, 'read' => true],
        ]);

        // Call log -------------------------------------------------------------
        $calls = [
            ['u1', 'incoming', 'voice', 8, 312],
            ['u3', 'outgoing', 'video', 46, 88],
            ['u5', 'missed', 'voice', 140, 0],
            ['u6', 'incoming', 'voice', 220, 96],
            ['u10', 'outgoing', 'voice', 360, 640],
            ['u2', 'missed', 'video', 60 * 22, 0],
            ['u7', 'incoming', 'video', 60 * 30, 145],
            ['u8', 'outgoing', 'voice', 60 * 50, 38],
        ];

        foreach ($calls as [$key, $direction, $type, $minutes, $duration]) {
            $other = $people[$key];
            $incoming = $direction === 'incoming';
            $missed = $direction === 'missed';

            $call = CallLog::create([
                'caller_id' => $incoming || $missed ? $other->id : $demo->id,
                'callee_id' => $incoming || $missed ? $demo->id : $other->id,
                'type' => $type,
                'status' => $missed ? 'missed' : 'ended',
                'duration_sec' => $duration,
            ]);

            $call->forceFill([
                'created_at' => now()->subMinutes($minutes),
                'updated_at' => now()->subMinutes($minutes),
            ])->save();
        }

        // Live rooms -----------------------------------------------------------
        $rooms = [
            ['r1', 'Sunday Slow Jams', 'Vinyl picks, zero judgement', 'music', ['u9', 'u4'], 248, true, ['music', 'chill']],
            ['r2', 'First Date Confessions', 'Tell us your worst opener', 'talk', ['u2', 'u6'], 512, true, ['stories', 'dating']],
            ['r3', 'Late Night FIFA', '2v2, loser leaves the room', 'games', ['u3'], 96, true, ['gaming', 'competitive']],
            ['r4', 'Breathe & Reset', '10 minute guided decompression', 'wellness', ['u6'], 134, true, ['yoga', 'calm']],
            ['r5', '3AM Overthinkers Club', 'No advice, just listening', 'late-night', ['u9', 'u1'], 389, false, ['deep talk', 'late']],
            ['r6', 'Camera Roll Critics', 'We rate your best six photos', 'talk', ['u7', 'u8'], 173, true, ['photography', 'roast']],
        ];

        foreach ($rooms as [$slug, $title, $topic, $category, $hostKeys, $listeners, $live, $tags]) {
            LiveRoom::updateOrCreate(['room_name' => 'fl_seed_'.$slug], [
                'host_id' => $people[$hostKeys[0]]->id,
                'title' => $title,
                'topic' => $topic,
                'category' => $category,
                'tags' => $tags,
                'is_live' => $live,
                'listeners' => $listeners,
            ]);
        }

        // Notifications --------------------------------------------------------
        $notifications = [
            ['like', 'Aditya liked your profile', 'Open Likes to say hi back.', 10, false, $people['u5']],
            ['match', 'You and Anna matched', 'You both like travel and coffee. Start the conversation.', 32, false, $people['u1']],
            ['message', 'Kabir sent a voice note', '12 seconds · Reply while it is fresh.', 35, true, $people['u3']],
            ['room', 'First Date Confessions is live', '512 people listening right now.', 75, true, null],
            ['system', 'Backend connected', 'Profiles, likes, chat and call history now come from Laravel.', 200, true, null],
        ];

        foreach ($notifications as [$kind, $title, $body, $minutes, $read, $person]) {
            $notification = AppNotification::create([
                'user_id' => $demo->id,
                'kind' => $kind,
                'title' => $title,
                'body' => $body,
                'avatar_url' => $person?->avatar_url,
                'read_at' => $read ? now()->subMinutes($minutes) : null,
            ]);

            $notification->forceFill([
                'created_at' => now()->subMinutes($minutes),
                'updated_at' => now()->subMinutes($minutes),
            ])->save();
        }

        WalletTransaction::updateOrCreate(['reference' => 'seed-welcome'], [
            'user_id' => $demo->id,
            'amount' => 240,
            'type' => 'credit',
            'description' => 'Welcome coins',
        ]);
    }

    private function person(string $phone, array $data): User
    {
        $photo = $this->portrait($data['photo']);

        return User::updateOrCreate(['phone' => $phone], [
            'name' => $data['name'],
            'birthdate' => isset($data['age'])
                ? now()->subYears($data['age'])->startOfDay()
                : $data['birthdate'],
            'gender' => $data['gender'],
            'bio' => $data['bio'],
            'city' => $data['city'],
            'avatar_url' => $photo,
            'photos' => [$photo],
            'interests' => $data['interests'],
            'latitude' => $data['lat'],
            'longitude' => $data['lng'],
            'online' => $data['online'],
            'verified' => $data['verified'],
            'coins' => $data['coins'] ?? 0,
            'profile_completed' => true,
            'last_active_at' => $data['online'] ? now() : now()->subMinutes(random_int(5, 240)),
        ]);
    }

    /** @param array<int, array<string, mixed>> $messages */
    private function conversation(User $demo, User $other, array $messages): void
    {
        [$one, $two] = FriendshipMatch::pair($demo->id, $other->id);

        $conversation = Conversation::firstOrCreate(
            ['user_one_id' => $one, 'user_two_id' => $two],
            ['last_message_at' => now()],
        );

        if ($conversation->messages()->exists()) {
            return;
        }

        $lastText = '';

        foreach ($messages as $entry) {
            $sender = $entry['from'] === 'me' ? $demo : $other;
            $createdAt = now()->subMinutes($entry['minutes']);

            $message = Message::create([
                'conversation_id' => $conversation->id,
                'sender_id' => $sender->id,
                'kind' => $entry['kind'] ?? 'text',
                'text' => $entry['text'] ?? null,
                'image_url' => $entry['image'] ?? null,
                'duration_sec' => $entry['duration'] ?? null,
                'read_at' => ($entry['read'] ?? false) ? $createdAt : null,
            ]);

            $message->forceFill(['created_at' => $createdAt, 'updated_at' => $createdAt])->save();
            $lastText = $message->preview();
        }

        $conversation->forceFill([
            'last_message' => $lastText,
            'last_message_at' => now()->subMinutes($messages[count($messages) - 1]['minutes']),
        ])->save();
    }
}
