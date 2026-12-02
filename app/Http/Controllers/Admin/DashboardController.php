<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Album;
use App\Models\Photo;
use App\Models\PhotoComment;
use App\Models\PhotoLike;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function __invoke(): View
    {
        $albums = Album::query()
            ->withCount('photos')
            ->orderBy('sort')
            ->orderBy('id')
            ->get();

        $photos = Photo::query()
            ->with('album')
            ->withCount([
                'likes',
                'comments' => fn ($query) => $query->where('is_hidden', false),
            ])
            ->latest()
            ->get();

        $comments = PhotoComment::query()
            ->with(['photo.album'])
            ->latest()
            ->limit(80)
            ->get();

        return view('admin.dashboard', [
            'albums' => $albums,
            'photos' => $photos,
            'comments' => $comments,
            'stats' => [
                'albums' => $albums->count(),
                'photos' => Photo::count(),
                'likes' => PhotoLike::count(),
                'comments' => PhotoComment::count(),
                'hidden' => PhotoComment::where('is_hidden', true)->count(),
            ],
        ]);
    }
}
