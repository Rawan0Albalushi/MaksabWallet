<?php

namespace App\Models;

use App\Support\Money;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $currency
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, WalletEntry> $entries
 */
#[Fillable(['name', 'currency'])]
class Wallet extends Model
{
    /**
     * @return HasMany<WalletEntry, $this>
     */
    public function entries(): HasMany
    {
        return $this->hasMany(WalletEntry::class);
    }

    public static function current(): self
    {
        return static::query()->firstOrFail();
    }

    public function balanceBaisa(): int
    {
        return (int) ($this->entries()->latest('id')->value('balance_after_baisa') ?? 0);
    }

    /**
     * @return array{balance: string, negative: bool, currency: string}
     */
    public function summary(): array
    {
        $balance = $this->balanceBaisa();

        return [
            'balance' => Money::format($balance),
            'negative' => $balance < 0,
            'currency' => $this->currency,
        ];
    }
}
