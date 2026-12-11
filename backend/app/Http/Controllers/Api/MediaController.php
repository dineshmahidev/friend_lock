<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Stores chat attachments (photos and voice notes) on the public disk and returns
 * an absolute URL the app sends back to `/conversations/{id}/messages`.
 */
class MediaController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'kind' => ['required', 'in:image,audio'],
            'file' => [
                'required',
                'file',
                'max:20480',
                $request->input('kind') === 'audio'
                    ? 'mimetypes:audio/*,video/mp4,application/octet-stream'
                    : 'mimetypes:image/*',
            ],
        ]);

        $folder = $data['kind'] === 'audio' ? 'chat/voice' : 'chat/images';
        $path = $request->file('file')->store($folder, 'public');

        return response()->json([
            'url' => url(Storage::disk('public')->url($path)),
            'kind' => $data['kind'],
            'name' => basename($path),
            'size' => $request->file('file')->getSize(),
            'mime' => Str::before((string) $request->file('file')->getClientMimeType(), ';'),
        ], 201);
    }
}
