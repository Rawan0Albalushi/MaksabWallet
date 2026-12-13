<?php

namespace App\Http\Controllers;

use App\Exceptions\MaksabException;
use App\Models\WalletEntry;
use App\Services\Maksab\MaksabClient;
use App\Services\Maksab\RemoteOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MaksabOrderController extends Controller
{
    /**
     * @var array{order: array<string, mixed>|null, error: string|null}|null
     */
    private ?array $shownOrder = null;

    public function index(Request $request, MaksabClient $maksab): Response
    {
        $filters = $this->validatedFilters($request);

        $loaded = null;

        $load = function () use (&$loaded, $filters, $maksab): array {
            if (is_array($loaded)) {
                return $loaded;
            }

            $page = $maksab->orders([
                'search' => $filters['search'] ?? null,
                'status' => $filters['status'] ?? null,
                'deliveryman' => $filters['deliveryman'] ?? null,
                'date_from' => $filters['date_from'] ?? null,
                'date_to' => $filters['date_to'] ?? null,
                'page' => $filters['page'] ?? 1,
                'perPage' => 12,
            ]);

            return $loaded = [
                'orders' => $this->presentOrders($page->orders, $filters['settlement'] ?? null),
                'meta' => [
                    'current_page' => $page->currentPage,
                    'last_page' => $page->lastPage,
                    'total' => $page->total,
                ],
                'deliverymen' => $maksab->deliverymen(),
                'error' => $page->error,
            ];
        };

        return Inertia::render('orders/index', [
            'orders' => Inertia::defer(fn (): array => $load()['orders']),
            'meta' => Inertia::defer(fn (): array => $load()['meta']),
            'filters' => [
                'search' => $filters['search'] ?? '',
                'status' => $filters['status'] ?? '',
                'deliveryman' => isset($filters['deliveryman']) ? (string) $filters['deliveryman'] : '',
                'date_from' => $filters['date_from'] ?? '',
                'date_to' => $filters['date_to'] ?? '',
                'settlement' => $filters['settlement'] ?? '',
            ],
            'deliverymen' => Inertia::defer(fn (): array => $load()['deliverymen']),
            'error' => Inertia::defer(fn (): ?string => $load()['error']),
        ]);
    }

    public function export(Request $request, MaksabClient $maksab): StreamedResponse|RedirectResponse
    {
        $filters = $this->validatedFilters($request);

        set_time_limit(120);

        /** @var array<int, RemoteOrder> $remote */
        $remote = [];

        foreach ($maksab->orderPages($filters) as $page) {
            if ($page->error !== null) {
                return $this->exportFailed($filters, $page->error);
            }

            foreach ($page->orders as $order) {
                $remote[$order->id] = $order;
            }
        }

        $rows = $this->presentOrders(array_values($remote), $filters['settlement'] ?? null);

        $headers = [
            __('ui.orders.order'),
            __('ui.orders.placed'),
            __('ui.orders.status'),
            __('ui.orders.shop'),
            __('ui.orders.courier'),
            __('ui.orders.customer_fee'),
            __('ui.orders.paid'),
        ];

        return response()->streamDownload(function () use ($rows, $headers): void {
            $out = fopen('php://output', 'w');

            if ($out === false) {
                return;
            }

            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $headers);

            foreach ($rows as $row) {
                $createdAt = is_string($row['created_at'] ?? null) ? $row['created_at'] : null;

                fputcsv($out, [
                    $row['id'],
                    $this->placed($createdAt),
                    $this->statusLabel(is_string($row['status'] ?? null) ? $row['status'] : 'unknown'),
                    $this->csvCell($row['shop_name'] ?? null),
                    $this->csvCell($row['deliveryman_name'] ?? null),
                    $this->csvCell($row['delivery_fee'] ?? null),
                    $this->csvCell($row['payout_amount'] ?? __('ui.orders.open')),
                ]);
            }

            fclose($out);
        }, 'delivery-orders-'.now()->toDateString().'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function show(int $order, MaksabClient $maksab): Response
    {
        return Inertia::render('orders/show', [
            'order' => Inertia::defer(fn (): ?array => $this->presentOrder($order, $maksab)['order']),
            'error' => Inertia::defer(fn (): ?string => $this->presentOrder($order, $maksab)['error']),
        ]);
    }

    /**
     * @return array{order: array<string, mixed>|null, error: string|null}
     */
    private function presentOrder(int $order, MaksabClient $maksab): array
    {
        if ($this->shownOrder !== null) {
            return $this->shownOrder;
        }

        try {
            $remote = $maksab->order($order);
        } catch (MaksabException $exception) {
            return $this->shownOrder = [
                'order' => null,
                'error' => $exception->errorKey,
            ];
        }

        $payout = WalletEntry::query()
            ->with(['user:id,name', 'reversal'])
            ->where('maksab_order_id', $remote->id)
            ->where('type', 'payout')
            ->latest('id')
            ->first();

        $active = $payout !== null && $payout->canReverse() ? $payout : null;

        return $this->shownOrder = [
            'order' => [
                ...$remote->toArray(),
                'payout' => $active?->toLedgerArray(),
            ],
            'error' => null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedFilters(Request $request): array
    {
        return $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', 'max:40'],
            'deliveryman' => ['nullable', 'integer'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date'],
            'settlement' => ['nullable', 'in:open,recorded'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
    }

    /**
     * @param  list<RemoteOrder>  $orders
     * @return list<array<string, mixed>>
     */
    private function presentOrders(array $orders, mixed $settlement): array
    {
        $settlement = is_string($settlement) && $settlement !== '' ? $settlement : null;

        $payouts = WalletEntry::activePayoutsFor(array_map(
            fn (RemoteOrder $order): int => $order->id,
            $orders,
        ));

        $rows = [];

        foreach ($orders as $order) {
            $payout = $payouts->get($order->id);
            $recorded = $payout !== null;

            if ($settlement === 'open' && $recorded) {
                continue;
            }

            if ($settlement === 'recorded' && ! $recorded) {
                continue;
            }

            $rows[] = [
                ...$order->toArray(),
                'payout_amount' => $payout?->toLedgerArray()['absolute_amount'],
            ];
        }

        return $rows;
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function exportFailed(array $filters, string $error): RedirectResponse
    {
        $query = array_filter([
            'search' => $filters['search'] ?? null,
            'status' => $filters['status'] ?? null,
            'deliveryman' => $filters['deliveryman'] ?? null,
            'date_from' => $filters['date_from'] ?? null,
            'date_to' => $filters['date_to'] ?? null,
            'settlement' => $filters['settlement'] ?? null,
        ], fn (mixed $value): bool => $value !== null && $value !== '');

        return redirect()
            ->route('orders.index', $query)
            ->with('status', __('ui.errors.'.$error));
    }

    private function placed(?string $value): string
    {
        if ($value === null || $value === '') {
            return '';
        }

        if (preg_match('/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/', $value, $match) === 1) {
            return $match[1].' '.$match[2];
        }

        return $value;
    }

    private function statusLabel(string $status): string
    {
        $known = ['new', 'accepted', 'cooking', 'ready', 'on_a_way', 'delivered', 'canceled'];

        return in_array($status, $known, true)
            ? __('ui.status.'.$status)
            : __('ui.status.unknown');
    }

    private function csvCell(mixed $value): string
    {
        $text = trim((string) ($value ?? ''));

        if ($text !== '' && preg_match('/^[=+@-]/', $text) === 1 && preg_match('/^-?\d+(\.\d+)?$/', $text) !== 1) {
            return "'".$text;
        }

        return $text;
    }
}
