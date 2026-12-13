<?php

namespace App\Enums;

enum WalletEntryType: string
{
    case Deposit = 'deposit';
    case Payout = 'payout';
    case Reversal = 'reversal';
}
