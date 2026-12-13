<?php

namespace App\Services\Maksab;

use App\Exceptions\MaksabException;
use App\Models\User;
use Generator;
use Illuminate\Contracts\Cache\Repository;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class MaksabClient
{
    public function configured(): bool
    {
        return filled(config('maksab.url')) && $this->token() !== '';
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function orders(array $filters): RemoteOrderPage
    {
        if (! $this->configured()) {
            return RemoteOrderPage::failed('unconfigured');
        }

        $query = array_filter([
            'lang' => app()->getLocale(),
            'page' => $filters['page'] ?? 1,
            'perPage' => $filters['perPage'] ?? 12,
            'status' => $filters['status'] ?? null,
            'deliveryman' => $filters['deliveryman'] ?? null,
            'search' => $filters['search'] ?? null,
            'date_from' => $filters['date_from'] ?? null,
            'date_to' => $filters['date_to'] ?? null,
        ], fn (mixed $value): bool => $value !== null && $value !== '');

        $cacheKey = 'maksab.orders.'.md5((string) json_encode($query));

        $cached = $this->cache()->get($cacheKey);

        if ($cached instanceof RemoteOrderPage) {
            return $cached;
        }

        $page = $this->fetchOrders($query);

        if ($page->error === null) {
            $this->cache()->put($cacheKey, $page, now()->addSeconds(45));
        }

        return $page;
    }

    /**
     * The orders screen shows one page. A report has to walk the same filters
     * until Maksab says the result is finished.
     *
     * @param  array<string, mixed>  $filters
     * @return Generator<int, RemoteOrderPage>
     */
    public function orderPages(array $filters, int $perPage = 100, int $maxPages = 50): Generator
    {
        $pageNumber = 1;

        do {
            $page = $this->orders([
                'search' => $filters['search'] ?? null,
                'status' => $filters['status'] ?? null,
                'deliveryman' => $filters['deliveryman'] ?? null,
                'date_from' => $filters['date_from'] ?? null,
                'date_to' => $filters['date_to'] ?? null,
                'page' => $pageNumber,
                'perPage' => $perPage,
            ]);

            yield $page;

            if ($page->error !== null || $page->orders === []) {
                return;
            }

            $pageNumber++;
        } while ($pageNumber <= $page->lastPage && $pageNumber <= $maxPages);
    }

    /**
     * @return list<array{id: int, name: string}>
     */
    public function deliverymen(): array
    {
        if (! $this->configured()) {
            return [];
        }

        $cacheKey = 'maksab.deliverymen.'.app()->getLocale();
        $cached = $this->cache()->get($cacheKey);

        if (is_array($cached)) {
            /** @var list<array{id: int, name: string}> $cached */
            return $cached;
        }

        $people = $this->fetchDeliverymen();

        if ($people !== []) {
            $this->cache()->put($cacheKey, $people, now()->addMinutes(5));
        }

        return $people;
    }

    public function order(int $id): RemoteOrder
    {
        if (! $this->configured()) {
            throw new MaksabException('unconfigured');
        }

        try {
            $response = $this->request()->get('/api/v1/dashboard/admin/orders/'.$id, [
                'lang' => app()->getLocale(),
            ]);
        } catch (Throwable) {
            throw new MaksabException('api');
        }

        if ($response->status() === 404) {
            throw new MaksabException('order_missing');
        }

        if (in_array($response->status(), [401, 403], true)) {
            throw new MaksabException('forbidden');
        }

        if (! $response->successful()) {
            throw new MaksabException('api');
        }

        $data = $response->json('data');

        if (! is_array($data) || ! is_numeric($data['id'] ?? null)) {
            throw new MaksabException('order_missing');
        }

        /** @var array<string, mixed> $data */
        return RemoteOrder::fromPayload($data);
    }

    /**
     * @param  array<string, mixed>  $query
     */
    private function fetchOrders(array $query): RemoteOrderPage
    {
        try {
            $response = $this->request()->get('/api/v1/dashboard/admin/orders/paginate', $query);
        } catch (Throwable) {
            return RemoteOrderPage::failed('api');
        }

        if (in_array($response->status(), [401, 403], true)) {
            return RemoteOrderPage::failed('forbidden');
        }

        if (! $response->successful()) {
            return RemoteOrderPage::failed('api');
        }

        $rows = data_get($response->json(), 'data.orders.data', data_get($response->json(), 'data.orders', []));

        if (! is_array($rows)) {
            return RemoteOrderPage::failed('api');
        }

        $orders = [];

        foreach ($rows as $row) {
            if (! is_array($row) || ! is_numeric($row['id'] ?? null)) {
                continue;
            }

            /** @var array<string, mixed> $row */
            $orders[] = RemoteOrder::fromPayload($row);
        }

        return new RemoteOrderPage(
            orders: $orders,
            currentPage: (int) data_get($response->json(), 'data.meta.current_page', 1),
            lastPage: max(1, (int) data_get($response->json(), 'data.meta.last_page', 1)),
            total: (int) data_get($response->json(), 'data.meta.total', count($orders)),
            error: null,
        );
    }

    /**
     * @return list<array{id: int, name: string}>
     */
    private function fetchDeliverymen(): array
    {
        try {
            $response = $this->request()->get('/api/v1/dashboard/admin/users/paginate', [
                'lang' => app()->getLocale(),
                'role' => 'deliveryman',
                'perPage' => 100,
                'page' => 1,
            ]);
        } catch (Throwable) {
            return [];
        }

        if (! $response->successful()) {
            return [];
        }

        $rows = data_get($response->json(), 'data', []);

        if (! is_array($rows)) {
            return [];
        }

        $people = [];

        foreach ($rows as $row) {
            if (! is_array($row) || ! is_numeric($row['id'] ?? null)) {
                continue;
            }

            $name = trim(((string) ($row['firstname'] ?? '')).' '.((string) ($row['lastname'] ?? '')));

            if ($name === '') {
                continue;
            }

            $people[] = [
                'id' => (int) $row['id'],
                'name' => $name,
            ];
        }

        return $people;
    }

    private function token(): string
    {
        $user = auth()->user();

        if ($user instanceof User && filled($user->maksab_access_token)) {
            return $user->maksab_access_token;
        }

        return (string) config('maksab.token');
    }

    private function request(): PendingRequest
    {
        $pending = Http::baseUrl(rtrim((string) config('maksab.url'), '/'))
            ->acceptJson()
            ->withToken($this->token())
            ->connectTimeout(3)
            ->timeout((int) config('maksab.timeout', 8))
            ->retry(2, 200, function (Throwable $exception): bool {
                return $exception instanceof ConnectionException
                    || ($exception instanceof RequestException
                        && ($exception->response->serverError() || $exception->response->status() === 429));
            });

        // Maksab can take several seconds. Drop the session lock before that
        // wait so another page request is not queued behind it.
        if (session()->isStarted()) {
            session()->save();
        }

        return $pending;
    }

    /**
     * The database cache store shares SQLite with sessions. A cache write there
     * locks the whole file and makes the next click wait.
     */
    private function cache(): Repository
    {
        $store = (string) config('cache.default');

        if ($store === 'database') {
            return Cache::store('file');
        }

        return Cache::store($store);
    }
}
