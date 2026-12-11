<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 20)->nullable()->unique()->after('id');
            $table->string('name')->nullable()->change();
            $table->string('email')->nullable()->change();
            $table->string('password')->nullable()->change();
            $table->string('gender', 10)->nullable();
            $table->date('birthdate')->nullable();
            $table->text('bio')->nullable();
            $table->string('city')->nullable();
            $table->string('avatar_url', 2048)->nullable();
            $table->json('photos')->nullable();
            $table->json('interests')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->boolean('online')->default(false);
            $table->boolean('verified')->default(false);
            $table->boolean('is_premium')->default(false);
            $table->unsignedInteger('coins')->default(0);
            $table->boolean('profile_completed')->default(false);
            $table->timestamp('last_active_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['phone']);
            $table->dropColumn([
                'phone', 'gender', 'birthdate', 'bio', 'city', 'avatar_url', 'photos',
                'interests', 'latitude', 'longitude', 'online', 'verified', 'is_premium',
                'coins', 'profile_completed', 'last_active_at',
            ]);
        });
    }
};
