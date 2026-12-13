<?php

namespace App\Http\Controllers;

use App\Enums\WalletEntryType;
use App\Models\Wallet;
use App\Models\WalletEntry;
use App\Support\Money;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LedgerController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->filters($request);
        $base = $this->base($filters);

        $entries = (clone $base)
            ->with('user:id,name')
            ->latest('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (WalletEntry $entry): array => $entry->toLedgerArray());

        return Inertia::render('ledger/index', [
            'entries' => $entries,
            'filters' => [
                'type' => $filters['type'] ?? '',
                'deliveryman_id' => isset($filters['deliveryman_id']) ? (string) $filters['deliveryman_id'] : '',
                'order_id' => isset($filters['order_id']) ? (string) $filters['order_id'] : '',
                'date_from' => $filters['date_from'] ?? '',
                'date_to' => $filters['date_to'] ?? '',
            ],
            'totals' => $this->totals($base),
            'couriers' => $this->knownCouriers(),
            'byCourier' => $this->byCourier($base),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $filters = $this->filters($request);
        $entries = $this->base($filters)
            ->with('user:id,name')
            ->latest('id')
            ->get();

        $headers = [
            __('ui.ledger.when'),
            __('ui.ledger.type'),
            __('ui.ledger.who'),
            __('ui.ledger.order'),
            __('ui.ledger.courier'),
            __('ui.ledger.shop'),
            __('ui.ledger.customer_fee'),
            __('ui.ledger.amount'),
            __('ui.ledger.balance'),
            __('ui.ledger.note'),
        ];

        return response()->streamDownload(function () use ($entries, $headers): void {
            $out = fopen('php://output', 'w');

            if ($out === false) {
                return;
            }

            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $headers);

            foreach ($entries as $entry) {
                $row = $entry->toLedgerArray();
                fputcsv($out, [
                    $row['created_at'],
                    __('ui.type.'.$row['type']),
                    $row['user_name'],
                    $row['order_id'],
                    $row['deliveryman_name'],
                    $row['shop_name'],
                    $row['customer_delivery_fee'],
                    $row['amount'],
                    $row['balance_after'],
                    $row['note'],
                ]);
            }

            fclose($out);
        }, 'wallet-ledger.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array{type: string|null, deliveryman_id: int|null, order_id: int|null, date_from: string|null, date_to: string|null}
     */
    private function filters(Request $request): array
    {
        $validated = $request->validate([
            'type' => ['nullable', Rule::enum(WalletEntryType::class)],
            'deliveryman_id' => ['nullable', 'integer'],
            'order_id' => ['nullable', 'integer'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date'],
        ]);

        $type = $validated['type'] ?? null;

        return [
            'type' => $type instanceof WalletEntryType ? $type->value : (is_string($type) ? $type : null),
            'deliveryman_id' => isset($validated['deliveryman_id']) ? (int) $validated['deliveryman_id'] : null,
            'order_id' => isset($validated['order_id']) ? (int) $validated['order_id'] : null,
            'date_from' => isset($validated['date_from']) ? (string) $validated['date_from'] : null,
            'date_to' => isset($validated['date_to']) ? (string) $validated['date_to'] : null,
        ];
    }

    /**
     * @param  array{type: string|null, deliveryman_id: int|null, order_id: int|null, date_from: string|null, date_to: string|null}  $filters
     * @return Builder<WalletEntry>
     */
    private function base(array $filters): Builder
    {
        return WalletEntry::query()
            ->where('wallet_id', Wallet::current()->id)
            ->filtered($filters);
    }

    /**
     * @param  Builder<WalletEntry>  $base
     * @return array{deposits: string, payouts: string}
     */
    private function totals(Builder $base): array
    {
        return [
            'deposits' => Money::format((int) (clone $base)->where('type', WalletEntryType::Deposit)->sum('amount_baisa')),
            'payouts' => Money::format((int) (clone $base)->where('type', WalletEntryType::Payout)->sum('amount_baisa')),
        ];
    }

    /**
     * @param  Builder<WalletEntry>  $base
     * @return list<array{id: int, name: string, effect: string, count: int}>
     */
    private function byCourier(Builder $base): array
    {
        $rows = (clone $base)
            ->whereIn('type', [WalletEntryType::Payout, WalletEntryType::Reversal])
            ->whereNotNull('deliveryman_id')
            ->groupBy('deliveryman_id', 'deliveryman_name')
            ->selectRaw(
                'deliveryman_id, deliveryman_name, SUM(effect_baisa) as net_baisa, SUM(CASE WHEN type = ? THEN 1 ELSE 0 END) as payout_count',
                [WalletEntryType::Payout->value],
            )
            ->orderBy('deliveryman_name')
            ->get()
            ->map(function (WalletEntry $row): array {
                return [
                    'id' => (int) $row->deliveryman_id,
                    'name' => (string) $row->deliveryman_name,
                    'effect' => Money::format((int) $row->getAttribute('net_baisa')),
                    'count' => (int) $row->getAttribute('payout_count'),
                ];
            })
            ->all();

        return array_values($rows);
    }

    /**
     * @return list<array{id: int, name: string}>
     */
    private function knownCouriers(): array
    {
        $couriers = WalletEntry::query()
            ->where('wallet_id', Wallet::current()->id)
            ->whereNotNull('deliveryman_id')
            ->select('deliveryman_id', 'deliveryman_name')
            ->distinct()
            ->orderBy('deliveryman_name')
            ->get()
            ->map(fn (WalletEntry $entry): array => [
                'id' => (int) $entry->deliveryman_id,
                'name' => (string) $entry->deliveryman_name,
            ])
            ->all();

        return array_values($couriers);
    }
}
