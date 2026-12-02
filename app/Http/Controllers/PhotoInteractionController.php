<?php

namespace App\Http\Controllers;

use App\Models\Photo;
use App\Models\PhotoComment;
use App\Models\PhotoLike;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PhotoInteractionController extends Controller
{
    public function toggleLike(Request $request, Photo $photo): JsonResponse
    {
        $token = $this->visitorToken($request);

        if (! $token) {
            return response()->json(['message' => 'Muat ulang halaman untuk menyukai foto.'], 422);
        }

        $like = PhotoLike::where('photo_id', $photo->id)
            ->where('visitor_token', $token)
            ->first();

        if ($like) {
            $like->delete();
            $liked = false;
        } else {
            PhotoLike::create([
                'photo_id' => $photo->id,
                'visitor_token' => $token,
            ]);
            $liked = true;
        }

        return response()->json([
            'liked' => $liked,
            'likes_count' => $photo->likes()->count(),
        ]);
    }

    public function storeComment(Request $request, Photo $photo): JsonResponse
    {
        $token = $this->visitorToken($request);

        if (! $token) {
            return response()->json(['message' => 'Muat ulang halaman untuk mengirim komentar.'], 422);
        }

        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:40'],
            'body' => ['required', 'string', 'min:2', 'max:500'],
        ], [
            'body.required' => 'Tulis komentar dulu ya.',
            'body.min' => 'Komentar minimal 2 karakter.',
            'body.max' => 'Komentar maksimal 500 karakter.',
        ]);

        $comment = PhotoComment::create([
            'photo_id' => $photo->id,
            'name' => trim((string) ($data['name'] ?? '')) ?: null,
            'body' => trim($data['body']),
            'visitor_token' => $token,
        ]);

        $name = trim((string) ($data['name'] ?? ''));

        return response()->json([
            'comment' => [
                'id' => $comment->id,
                'name' => $name !== '' ? $name : 'Tamu',
                'body' => $comment->body,
                'created_at' => $comment->created_at->toIso8601String(),
                'created_at_human' => $comment->created_at->diffForHumans(),
            ],
            'comments_count' => $photo->comments()->where('is_hidden', false)->count(),
        ], 201);
    }

    public function comments(Photo $photo): JsonResponse
    {
        $comments = $photo->comments()
            ->where('is_hidden', false)
            ->latest()
            ->get();

        return response()->json([
            'comments' => $comments->map(fn (PhotoComment $comment) => [
                'id' => $comment->id,
                'name' => $comment->name ?: 'Tamu',
                'body' => $comment->body,
                'created_at' => $comment->created_at->toIso8601String(),
                'created_at_human' => $comment->created_at->diffForHumans(),
            ]),
            'likes_count' => $photo->likes()->count(),
            'comments_count' => $comments->count(),
        ]);
    }

    private function visitorToken(Request $request): ?string
    {
        $token = $request->cookie('gso_visitor') ?: $request->input('visitor_token');

        if (! is_string($token) || strlen($token) < 8 || strlen($token) > 64) {
            return null;
        }

        return $token;
    }
}
