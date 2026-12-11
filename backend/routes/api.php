<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CallController;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\DeviceController;
use App\Http\Controllers\Api\DiscoverController;
use App\Http\Controllers\Api\LikeController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\LiveRoomController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SafetyController;
use App\Http\Controllers\Api\WalletController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['ok' => true, 'time' => now()->toIso8601String()]));

Route::prefix('auth')->group(function () {
    Route::post('/otp/send', [AuthController::class, 'sendOtp'])->middleware('throttle:6,1');
    Route::post('/otp/verify', [AuthController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::post('/demo', [AuthController::class, 'demo']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::delete('/auth/account', [AuthController::class, 'destroyAccount']);

    Route::get('/me', [ProfileController::class, 'show']);
    Route::patch('/me', [ProfileController::class, 'update']);
    Route::post('/me/photo', [ProfileController::class, 'updatePhoto']);
    Route::patch('/me/preferences', [ProfileController::class, 'updatePreferences']);
    Route::post('/media', [MediaController::class, 'store']);
    Route::get('/users/{user}', [ProfileController::class, 'showUser']);

    Route::get('/discover', [DiscoverController::class, 'index']);
    Route::get('/likes', [LikeController::class, 'index']);
    Route::post('/likes', [LikeController::class, 'store']);
    Route::get('/favourites', fn () => app(LikeController::class)->index(request()->merge(['type' => 'favourite'])));

    Route::get('/conversations', [ConversationController::class, 'index']);
    Route::post('/conversations', [ConversationController::class, 'store']);
    Route::get('/conversations/{conversation}', [ConversationController::class, 'show']);
    Route::delete('/conversations/{conversation}', [ConversationController::class, 'destroy']);
    Route::get('/conversations/{conversation}/messages', [ConversationController::class, 'messages']);
    Route::post('/conversations/{conversation}/messages', [ConversationController::class, 'send']);
    Route::post('/conversations/{conversation}/read', [ConversationController::class, 'read']);
    Route::post('/conversations/{conversation}/typing', [ConversationController::class, 'typing']);

    Route::get('/calls/history', [CallController::class, 'history']);
    Route::get('/calls/incoming', [CallController::class, 'incoming']);
    Route::post('/calls/token', [CallController::class, 'token']);
    Route::post('/calls/invite', [CallController::class, 'invite']);
    Route::post('/calls/{call}/accept', [CallController::class, 'accept']);
    Route::post('/calls/{call}/decline', [CallController::class, 'decline']);
    Route::post('/calls/{call}/cancel', [CallController::class, 'cancel']);
    Route::post('/calls/log', [CallController::class, 'log']);

    Route::get('/live/rooms', [LiveRoomController::class, 'index']);
    Route::post('/live/rooms', [LiveRoomController::class, 'store']);
    Route::get('/live/rooms/{room}', [LiveRoomController::class, 'show']);
    Route::post('/live/rooms/{room}/join', [LiveRoomController::class, 'join']);
    Route::post('/live/rooms/{room}/leave', [LiveRoomController::class, 'leave']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/read', [NotificationController::class, 'read']);

    Route::post('/devices', [DeviceController::class, 'store']);
    Route::delete('/devices', [DeviceController::class, 'destroy']);

    Route::get('/wallet', [WalletController::class, 'show']);
    Route::post('/wallet/topup', [WalletController::class, 'topUp']);

    Route::get('/blocked', [SafetyController::class, 'blocked']);
    Route::post('/users/{user}/block', [SafetyController::class, 'block']);
    Route::delete('/users/{user}/block', [SafetyController::class, 'unblock']);
    Route::post('/users/{user}/report', [SafetyController::class, 'report']);
});
