<?php

use App\Http\Controllers\CDriveController;
use App\Http\Controllers\DDriveController;
use App\Http\Controllers\DesktopController;
use Illuminate\Support\Facades\Route;

Route::get('/', DesktopController::class)->name('desktop');
Route::get('/c-drive', [CDriveController::class, 'index'])->name('c-drive.index');
Route::get('/d-drive', [DDriveController::class, 'index'])->name('d-drive.index');
