<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PhotoComment;
use Illuminate\Http\RedirectResponse;

class CommentController extends Controller
{
    public function toggle(PhotoComment $comment): RedirectResponse
    {
        $comment->update(['is_hidden' => ! $comment->is_hidden]);

        return back()->with('status', $comment->is_hidden ? 'Komentar disembunyikan.' : 'Komentar ditampilkan kembali.');
    }

    public function destroy(PhotoComment $comment): RedirectResponse
    {
        $comment->delete();

        return back()->with('status', 'Komentar dihapus permanen.');
    }
}
