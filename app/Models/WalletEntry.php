<?php

namespace App\Models;

use App\Enums\WalletEntryType;
use App\Support\Money;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $wallet_id
 * @property int $user_id
 * @property WalletEntryType $type
 * @property int $amount_baisa
 * @property int $effect_baisa
 * @property int $balance_after_baisa
 * @property int|null $maksab_order_id
 * @property string|null $order_status
 * @property int|null $deliveryman_id
 * @property string|null $deliveryman_name
 * @property string|null $shop_name
 * @property int|null $customer_delivery_fee_baisa
 * @property string|null $note
 * @property int|null $reverses_entry_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 * @property-read WalletEntry|null $reversal
 */
#[Fillable([
    'wallet_id',
    'user_id',
    'type',
    'amount_baisa',
    'effect_baisa',
    'balance_after_baisa',
    'maksab_order_id',
    'order_status',
    'deliveryman_id',
    'deliveryman_name',
    'shop_name',
    'customer_delivery_fee_baisa',
    'note',
    'reverses_entry_id',
])]
class WalletEntry extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => WalletEntryType::class,
            'amount_baisa' => 'integer',
            'effect_baisa' => 'integer',
            'balance_after_baisa' => 'integer',
            'maksab_order_id' => 'integer',
            'deliveryman_id' => 'integer',
            'customer_delivery_fee_baisa' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Wallet, $this>
     */
    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class);
    }

    /**
     * @return HasOne<WalletEntry, $this>
     */
    public function reversal(): HasOne
    {
        return $this->hasOne(self::class, 'reverses_entry_id');
    }

    /**
     * @return BelongsTo<WalletEntry, $this>
     */
    public function reversedEntry(): BelongsTo
    {
        return $this->belongsTo(self::class, 'reverses_entry_id');
    }

    /**
     * @param  Builder<WalletEntry>  $query
     * @param  array{type?: string|null, deliveryman_id?: int|null, order_id?: int|null, date_from?: string|null, date_to?: string|null}  $filters
     */
    public function scopeFiltered(Builder $query, array $filters): void
    {
        $query
            ->when($filters['type'] ?? null, fn (Builder $inner, string $type) => $inner->where('type', $type))
            ->when($filters['deliveryman_id'] ?? null, fn (Builder $inner, int $id) => $inner->where('deliveryman_id', $id))
            ->when($filters['order_id'] ?? null, fn (Builder $inner, int $id) => $inner->where('maksab_order_id', $id))
            ->when($filters['date_from'] ?? null, fn (Builder $inner, string $date) => $inner->whereDate('created_at', '>=', $date))
            ->when($filters['date_to'] ?? null, fn (Builder $inner, string $date) => $inner->whereDate('created_at', '<=', $date));
    }

    /**
     * @param  list<int>  $orderIds
     * @return Collection<int, static>
     */
    public static function activePayoutsFor(array $orderIds): Collection
    {
        if ($orderIds === []) {
            return new Collection;
        }

        return static::query()
            ->whereIn('maksab_order_id', $orderIds)
            ->where('type', WalletEntryType::Payout)
            ->whereDoesntHave('reversal')
            ->get()
            ->keyBy(fn (self $entry): int => (int) $entry->maksab_order_id);
    }

    public static function activePayoutFor(int $orderId): ?self
    {
        return static::activePayoutsFor([$orderId])->get($orderId);
    }

    public function canReverse(): bool
    {
        if (! in_array($this->type, [WalletEntryType::Deposit, WalletEntryType::Payout], true)) {
            return false;
        }

        if ($this->relationLoaded('reversal')) {
            return $this->reversal === null;
        }

        return ! $this->reversal()->exists();
    }

    /**
     * @return array<string, mixed>
     */
    public function toLedgerArray(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'amount' => Money::format($this->effect_baisa),
            'absolute_amount' => Money::format($this->amount_baisa),
            'balance_after' => Money::format($this->balance_after_baisa),
            'order_id' => $this->maksab_order_id,
            'order_status' => $this->order_status,
            'deliveryman_id' => $this->deliveryman_id,
            'deliveryman_name' => $this->deliveryman_name,
            'shop_name' => $this->shop_name,
            'customer_delivery_fee' => $this->customer_delivery_fee_baisa === null
                ? null
                : Money::format($this->customer_delivery_fee_baisa),
            'note' => $this->note,
            'user_name' => $this->user?->name,
            'created_at' => $this->created_at?->timezone(config('app.timezone'))->format('Y-m-d H:i'),
        ];
    }
}
