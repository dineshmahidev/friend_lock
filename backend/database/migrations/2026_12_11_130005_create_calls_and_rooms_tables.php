<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('call_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('caller_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('callee_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 10)->default('voice'); // voice, video
            $table->string('status', 12)->default('ended'); // missed, ended, rejected
            $table->unsignedInteger('duration_sec')->default(0);
            $table->string('room_name')->nullable();
            $table->timestamps();
            $table->index(['caller_id', 'callee_id']);
        });

        Schema::create('live_rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('host_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->string('topic')->nullable();
            $table->string('category', 20)->default('talk');
            $table->json('tags')->nullable();
            $table->string('room_name')->unique();
            $table->boolean('is_live')->default(true);
            $table->unsignedInteger('listeners')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('live_rooms');
        Schema::dropIfExists('call_logs');
    }
};
