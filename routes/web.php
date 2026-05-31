<?php

use App\Http\Controllers\Auth\AuthenticateController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\UserExportController;
use App\Http\Controllers\UserImportController;
use App\Http\Controllers\UserProfileController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth')->group(function (): void {
    Route::get('/', HomeController::class)->name('home');
    Route::get('/users/exports', [UserExportController::class, 'index'])->middleware('admin')->name('users.exports.index');
    Route::post('/users/exports', [UserExportController::class, 'store'])->middleware('admin')->name('users.exports.store');
    Route::get('/users/exports/{export}/download', [UserExportController::class, 'download'])->middleware('admin')->name('users.exports.download');
    Route::get('/users/imports', [UserImportController::class, 'index'])->middleware('admin')->name('users.imports.index');
    Route::get('/users/imports/create', [UserImportController::class, 'create'])->middleware('admin')->name('users.imports.create');
    Route::post('/users/imports/preview', [UserImportController::class, 'preview'])->middleware('admin')->name('users.imports.preview');
    Route::post('/users/imports/confirm', [UserImportController::class, 'confirm'])->middleware('admin')->name('users.imports.confirm');
    Route::post('/users/{user}/password-setup-link', [UserController::class, 'sendPasswordSetupLink'])
        ->middleware('admin')
        ->name('users.password-setup-link');
    Route::patch('/users/{user}/status', [UserController::class, 'updateStatus'])
        ->middleware('admin')
        ->name('users.status');
    Route::resource('users', UserController::class)->middleware('admin');
    Route::get('/profile', [UserProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [UserProfileController::class, 'update'])->name('profile.update');
    Route::patch('/profile/password', [UserProfileController::class, 'updatePassword'])->name('profile.password.update');
    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/dropdown', [NotificationController::class, 'dropdown'])->name('notifications.dropdown');
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllAsRead'])->name('notifications.mark-all-read');
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markAsRead'])->name('notifications.mark-as-read');
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount'])->name('notifications.unread-count');
});

Route::middleware('guest')->group(function (): void {
    Route::get('/login', LoginController::class)->name('login');
    Route::post('/login', AuthenticateController::class)->middleware('throttle:login')->name('login.store');
    Route::get('/register', [RegisterController::class, 'create'])->name('register');
    Route::get('/register/account-name', [RegisterController::class, 'checkAccountName'])->middleware('throttle:register.account-name')->name('register.account-name');
    Route::post('/register/setup-link', [RegisterController::class, 'resendSetupLink'])->middleware('throttle:register.setup-link')->name('register.setup-link');
    Route::post('/register/email', [RegisterController::class, 'correctRegistrationEmail'])->name('register.email');
    Route::get('/register/setup-password/{token}', [RegisterController::class, 'setupPassword'])->name('register.password.setup');
    Route::post('/register/setup-password', [RegisterController::class, 'completePasswordSetup'])->name('register.password.complete');
    Route::post('/register', [RegisterController::class, 'store'])->middleware('throttle:register.store')->name('register.store');
});

Route::post('/logout', LogoutController::class)->middleware('auth')->name('logout');
