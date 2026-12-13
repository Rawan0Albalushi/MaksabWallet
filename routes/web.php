<?php

use App\Http\Controllers\DepositController;
use App\Http\Controllers\DeskController;
use App\Http\Controllers\LedgerController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\MaksabOrderController;
use App\Http\Controllers\PayoutController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect()->route(auth()->check() ? 'dashboard' : 'login');
})->name('home');

Route::post('locale', [LocaleController::class, 'update'])->name('locale.update');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DeskController::class, 'index'])->name('dashboard');
    Route::get('orders', [MaksabOrderController::class, 'index'])->name('orders.index');
    Route::get('orders/export', [MaksabOrderController::class, 'export'])->name('orders.export');
    Route::get('orders/{order}', [MaksabOrderController::class, 'show'])->whereNumber('order')->name('orders.show');
    Route::post('orders/{order}/payouts', [PayoutController::class, 'store'])->whereNumber('order')->name('orders.payouts.store');
    Route::get('ledger', [LedgerController::class, 'index'])->name('ledger.index');
    Route::get('ledger/export', [LedgerController::class, 'export'])->name('ledger.export');

    Route::middleware('admin')->group(function () {
        Route::post('wallet/deposits', [DepositController::class, 'store'])->name('wallet.deposits.store');
    });
});
