<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Enums\WalletEntryType;
use App\Models\Wallet;
use App\Models\WalletEntry;
use App\Services\Maksab\MaksabClient;
use App\Support\Money;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DeskController extends Controller
{
    public function index(Request $request, MaksabClient $maksab): Response
    {
        $wallet = Wallet::current();
        $filters = $this->filters($request);
        $scoped = $filters['date_from'] !== null || $filters['date_to'] !== null;
        $movementFilters = [
            'date_from' => $filters['date_from'],
            'date_to' => $filters['date_to'],
        ];

        $totals = WalletEntry::query()
            ->where('wallet_id', $wallet->id)
            ->when($scoped, fn (Builder $query) => $query->filtered($movementFilters))
            ->unless($scoped, fn (Builder $query) => $query->where('created_at', '>=', now()->startOfMonth()))
            ->selectRaw(
                'SUM(CASE WHEN type = ? THEN amount_baisa ELSE 0 END) as month_in, SUM(CASE WHEN type = ? THEN amount_baisa ELSE 0 END) as month_out',
                [WalletEntryType::Deposit->value, WalletEntryType::Payout->value],
            )
            ->first();

        $recent = WalletEntry::query()
            ->where('wallet_id', $wallet->id)
            ->when($scoped, fn (Builder $query) => $query->filtered($movementFilters))
            ->with('user:id,name')
            ->latest('id')
            ->limit($scoped ? 20 : 8)
            ->get()
            ->map(fn (WalletEntry $entry): array => $entry->toLedgerArray())
            ->all();

        $remote = null;

        $loadRemote = function () use (&$remote, $maksab): array {
            if (is_array($remote)) {
                return $remote;
            }

            $open = [];
            $ordersError = null;

            if ($maksab->configured()) {
                $page = $maksab->orders([
                    'status' => 'delivered',
                    'perPage' => 20,
                    'page' => 1,
                ]);
                $ordersError = $page->error;

                if ($page->error === null) {
                    $payouts = WalletEntry::activePayoutsFor(array_map(
                        fn ($order): int => $order->id,
                        $page->orders,
                    ));

                    foreach ($page->orders as $order) {
                        if ($payouts->has($order->id)) {
                            continue;
                        }

                        $open[] = $order->toArray();

                        if (count($open) === 6) {
                            break;
                        }
                    }
                }
            } else {
                $ordersError = 'unconfigured';
            }

            return $remote = [
                'openOrders' => $open,
                'ordersError' => $ordersError,
            ];
        };

        return Inertia::render('dashboard', [
            'summary' => [
                'month_in' => Money::format((int) data_get($totals, 'month_in', 0)),
                'month_out' => Money::format((int) data_get($totals, 'month_out', 0)),
                'scoped' => $scoped,
            ],
            'filters' => [
                'period' => $filters['period'] ?? '',
                'date_from' => $filters['date_from'] ?? '',
                'date_to' => $filters['date_to'] ?? '',
            ],
            'recent' => $recent,
            'openOrders' => Inertia::defer(fn (): array => $loadRemote()['openOrders']),
            'ordersError' => Inertia::defer(fn (): ?string => $loadRemote()['ordersError']),
            'canFund' => $request->user()?->role === UserRole::Admin,
        ]);
    }

    /**
     * @return array{period: string|null, date_from: string|null, date_to: string|null}
     */
    private function filters(Request $request): array
    {
        $validated = $request->validate([
            'period' => ['nullable', Rule::in(['today', 'week', 'month'])],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date'],
        ]);

        $period = isset($validated['period']) ? (string) $validated['period'] : null;
        $today = now();
        $from = isset($validated['date_from']) ? (string) $validated['date_from'] : null;
        $to = isset($validated['date_to']) ? (string) $validated['date_to'] : null;

        if ($period === 'today') {
            $from = $to = $today->toDateString();
        } elseif ($period === 'week') {
            $from = $today->copy()->subDays(6)->toDateString();
            $to = $today->toDateString();
        } elseif ($period === 'month') {
            $from = $today->copy()->startOfMonth()->toDateString();
            $to = $today->toDateString();
        }

        if ($period === null && $from !== null && $to !== null && $from > $to) {
            [$from, $to] = [$to, $from];
        }

        return [
            'period' => $period,
            'date_from' => $from,
            'date_to' => $to,
        ];
    }
}
