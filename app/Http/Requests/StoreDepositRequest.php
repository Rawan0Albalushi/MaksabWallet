<?php

namespace App\Http\Requests;

use App\Enums\UserRole;

class StoreDepositRequest extends StoreWalletMovementRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === UserRole::Admin;
    }
}
