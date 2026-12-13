<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreWalletMovementRequest;
use App\Models\User;
use App\Services\Wallet\WalletLedger;
use Illuminate\Http\RedirectResponse;

class PayoutController extends Controller
{
    public function store(StoreWalletMovementRequest $request, int $order, WalletLedger $ledger): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $ledger->recordPayout(
            $user,
            $order,
            $request->string('amount')->toString(),
            $this->note($request),
        );

        return back()->with('status', __('ui.flash.payout'));
    }

    private function note(StoreWalletMovementRequest $request): ?string
    {
        $note = trim($request->string('note')->toString());

        return $note === '' ? null : $note;
    }
}
