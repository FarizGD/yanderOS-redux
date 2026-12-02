<?php

namespace App\Http\Controllers;

use App\Models\Album;
use App\Models\Photo;
use App\Models\PhotoComment;
use App\Models\PhotoLike;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Str;

class DesktopController extends Controller
{
    public function __invoke(Request $request)
    {
        $visitor = $request->cookie('gso_visitor');

        if (! $visitor) {
            $visitor = (string) Str::uuid();
            Cookie::queue('gso_visitor', $visitor, 60 * 24 * 365 * 5);
        }

        $albums = Album::query()
            ->withCount('photos')
            ->orderBy('sort')
            ->orderBy('id')
            ->get();

        $categories = $albums->map(fn (Album $album) => [
            'slug' => $album->slug,
            'label' => $album->label,
            'desc' => $album->description ?? '',
            'color' => $album->color,
            'count' => $album->photos_count,
        ])->values();

        $likedIds = PhotoLike::query()
            ->where('visitor_token', $visitor)
            ->pluck('photo_id')
            ->flip();

        $photos = Photo::query()
            ->with([
                'album',
                'comments' => fn ($query) => $query->where('is_hidden', false)->latest(),
            ])
            ->withCount([
                'likes',
                'comments' => fn ($query) => $query->where('is_hidden', false),
            ])
            ->orderBy('sort')
            ->orderBy('id')
            ->get()
            ->map(fn (Photo $photo) => [
                'id' => $photo->id,
                'title' => $photo->title,
                'src' => $photo->src,
                'file' => $photo->file,
                'type' => $photo->type,
                'poster' => $photo->poster_src,
                'duration' => $photo->duration,
                'category' => $photo->album?->slug,
                'category_label' => $photo->album?->label,
                'date' => $photo->taken_at,
                'size' => $photo->size,
                'dimensions' => $photo->dimensions,
                'caption' => $photo->caption,
                'likes_count' => $photo->likes_count,
                'liked' => isset($likedIds[$photo->id]),
                'comments_count' => $photo->comments_count,
                'comments' => $photo->comments->map(fn (PhotoComment $comment) => [
                    'id' => $comment->id,
                    'name' => $comment->name ?: 'Tamu',
                    'body' => $comment->body,
                    'created_at' => $comment->created_at->toIso8601String(),
                    'created_at_human' => $comment->created_at->diffForHumans(),
                ])->values(),
            ])
            ->values();

        $school = config('gallery.school');
        $apps = collect(config('gallery.apps'))->map(function (array $app) {
            $app['icon_url'] = asset('icons/'.$app['icon']);

            return $app;
        })->all();

        return view('desktop', [
            'school' => $school,
            'apps' => $apps,
            'categories' => $categories,
            'photos' => $photos,
            'texts' => config('gallery.texts'),
            'admin' => [
                'logged_in' => (bool) $request->user()?->is_admin,
                'dashboard_url' => route('admin.dashboard'),
                'login_url' => route('login'),
            ],
            'csrf' => csrf_token(),
        ]);
    }
}
