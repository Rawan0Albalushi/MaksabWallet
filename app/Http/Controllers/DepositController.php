<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDepositRequest;
use App\Models\User;
use App\Services\Wallet\WalletLedger;
use Illuminate\Http\RedirectResponse;

class DepositController extends Controller
{
    public function store(StoreDepositRequest $request, WalletLedger $ledger): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $note = trim($request->string('note')->toString());

        $ledger->deposit(
            $user,
            $request->string('amount')->toString(),
            $note === '' ? null : $note,
        );

        return back()->with('status', __('ui.flash.deposit'));
    }
}
