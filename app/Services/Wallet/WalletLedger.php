<?php

namespace App\Services\Wallet;

use App\Enums\WalletEntryType;
use App\Exceptions\MaksabException;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletEntry;
use App\Services\Maksab\MaksabClient;
use App\Services\Maksab\RemoteOrder;
use App\Support\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

class WalletLedger
{
    public function __construct(private MaksabClient $maksab) {}

    public function deposit(User $actor, string $amount, ?string $note): WalletEntry
    {
        $baisa = $this->parse($amount);

        return $this->post(
            $actor,
            WalletEntryType::Deposit,
            $baisa,
            $baisa,
            [
                'note' => $note,
            ],
            function (): void {},
        );
    }

    public function recordPayout(User $actor, int $orderId, string $amount, ?string $note): WalletEntry
    {
        $baisa = $this->parse($amount);

        try {
            $order = $this->maksab->order($orderId);
        } catch (MaksabException $exception) {
            throw $this->orderError($exception);
        }

        $this->assertPayable($order);

        return $this->post(
            $actor,
            WalletEntryType::Payout,
            $baisa,
            -$baisa,
            [
                'maksab_order_id' => $order->id,
                'order_status' => $order->status,
                'deliveryman_id' => $order->deliverymanId,
                'deliveryman_name' => $order->deliverymanName,
                'shop_name' => $order->shopName,
                'customer_delivery_fee_baisa' => $order->deliveryFeeBaisa,
                'note' => $note,
            ],
            function () use ($order): void {
                if (WalletEntry::activePayoutFor($order->id) !== null) {
                    throw ValidationException::withMessages([
                        'amount' => __('ui.errors.already_paid'),
                    ]);
                }
            },
        );
    }

    private function assertPayable(RemoteOrder $order): void
    {
        if ($order->status !== 'delivered') {
            throw ValidationException::withMessages([
                'amount' => __('ui.errors.not_delivered'),
            ]);
        }

        if ($order->deliverymanId === null) {
            throw ValidationException::withMessages([
                'amount' => __('ui.errors.no_courier'),
            ]);
        }
    }

    private function orderError(MaksabException $exception): ValidationException
    {
        $key = in_array($exception->errorKey, ['unconfigured', 'order_missing', 'forbidden', 'api'], true)
            ? $exception->errorKey
            : 'api';

        return ValidationException::withMessages([
            'amount' => __('ui.errors.'.$key),
        ]);
    }

    private function parse(string $amount): int
    {
        try {
            return Money::toBaisa($amount);
        } catch (InvalidArgumentException) {
            throw ValidationException::withMessages([
                'amount' => __('ui.errors.amount'),
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @param  callable(): void  $guard
     */
    private function post(
        User $actor,
        WalletEntryType $type,
        int $absolute,
        int $effect,
        array $attributes,
        callable $guard,
    ): WalletEntry {
        return DB::transaction(function () use ($actor, $type, $absolute, $effect, $attributes, $guard): WalletEntry {
            $wallet = Wallet::query()->lockForUpdate()->firstOrFail();
            $guard();

            $balance = (int) (WalletEntry::query()
                ->where('wallet_id', $wallet->id)
                ->orderByDesc('id')
                ->lockForUpdate()
                ->value('balance_after_baisa') ?? 0);

            return WalletEntry::query()->create([
                ...$attributes,
                'wallet_id' => $wallet->id,
                'user_id' => $actor->id,
                'type' => $type,
                'amount_baisa' => $absolute,
                'effect_baisa' => $effect,
                'balance_after_baisa' => $balance + $effect,
            ]);
        });
    }
}
