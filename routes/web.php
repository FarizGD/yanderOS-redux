<?php

use App\Http\Controllers\Admin\AlbumController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\CommentController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\PhotoController;
use App\Http\Controllers\CDriveController;
use App\Http\Controllers\DDriveController;
use App\Http\Controllers\DesktopController;
use App\Http\Controllers\PhotoInteractionController;
use Illuminate\Support\Facades\Route;

Route::get('/', DesktopController::class)->name('desktop');
Route::get('/d-drive', [DDriveController::class, 'index'])->name('d-drive.index');
Route::get('/c-drive', [CDriveController::class, 'index'])->name('c-drive.index');

Route::post('/photos/{photo}/like', [PhotoInteractionController::class, 'toggleLike'])
    ->middleware('throttle:60,1')
    ->name('photos.like');

Route::get('/photos/{photo}/comments', [PhotoInteractionController::class, 'comments'])
    ->middleware('throttle:60,1')
    ->name('photos.comments.index');

Route::post('/photos/{photo}/comments', [PhotoInteractionController::class, 'storeComment'])
    ->middleware('throttle:12,1')
    ->name('photos.comments.store');

Route::prefix('admin')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::get('login', [AuthController::class, 'showLogin'])->name('login');
        Route::post('login', [AuthController::class, 'login'])
            ->middleware('throttle:10,1')
            ->name('login.attempt');
    });

    Route::post('logout', [AuthController::class, 'logout'])
        ->middleware('auth')
        ->name('admin.logout');

    Route::middleware(['auth', 'admin'])->group(function () {
        Route::get('/', DashboardController::class)->name('admin.dashboard');

        Route::post('albums', [AlbumController::class, 'store'])->name('admin.albums.store');
        Route::patch('albums/{album}', [AlbumController::class, 'update'])->name('admin.albums.update');
        Route::delete('albums/{album}', [AlbumController::class, 'destroy'])->name('admin.albums.destroy');

        Route::post('photos', [PhotoController::class, 'store'])->name('admin.photos.store');
        Route::delete('photos/{photo}', [PhotoController::class, 'destroy'])->name('admin.photos.destroy');

        Route::patch('comments/{comment}/toggle', [CommentController::class, 'toggle'])->name('admin.comments.toggle');
        Route::delete('comments/{comment}', [CommentController::class, 'destroy'])->name('admin.comments.destroy');
    });
});
