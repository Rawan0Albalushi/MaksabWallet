<?php

namespace Tests\Feature;

use App\Enums\WalletEntryType;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletEntry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class OrderExportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'maksab.url' => 'https://maksab.test',
            'maksab.token' => 'test-token',
        ]);
    }

    public function test_guests_cannot_export_orders(): void
    {
        $this->get(route('orders.export'))
            ->assertRedirect(route('login'));
    }

    public function test_export_downloads_every_matching_page_with_payouts(): void
    {
        $user = User::factory()->create();
        $this->recordPayout($user, 10, 1500);
        $this->fakePages();

        $response = $this->actingAs($user)->get(route('orders.export', [
            'status' => 'delivered',
            'date_from' => '2026-12-01',
            'date_to' => '2026-12-13',
            'deliveryman' => 9,
            'search' => 'Ali',
        ]));

        $response->assertOk();
        $response->assertDownload('delivery-orders-'.now()->toDateString().'.csv');

        $csv = $response->streamedContent();

        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $this->assertStringContainsString('Order,Date,Status,Shop,Courier,"Customer fee","Paid to courier"', $csv);
        $this->assertStringContainsString('10,"2026-12-01 10:00",Delivered,Baker,"Ali Said",0.800,1.500', $csv);
        $this->assertStringContainsString("11,\"2026-12-02 11:30\",Delivered,'=cmd|calc,,0.800,\"Not recorded\"", $csv);

        Http::assertSent(function (Request $request): bool {
            $data = $request->data();

            return str_contains($request->url(), '/orders/paginate')
                && ($data['status'] ?? null) === 'delivered'
                && ($data['date_from'] ?? null) === '2026-12-01'
                && ($data['date_to'] ?? null) === '2026-12-13'
                && (string) ($data['deliveryman'] ?? '') === '9'
                && ($data['search'] ?? null) === 'Ali'
                && (int) ($data['perPage'] ?? 0) === 100
                && (int) ($data['page'] ?? 0) === 2
                && ! array_key_exists('settlement', $data);
        });
    }

    public function test_export_can_keep_only_recorded_or_open_orders(): void
    {
        $user = User::factory()->create();
        $this->recordPayout($user, 10, 1500);
        $this->fakePages();

        $recorded = $this->actingAs($user)
            ->get(route('orders.export', ['settlement' => 'recorded']))
            ->assertOk()
            ->streamedContent();

        $this->assertStringContainsString('Baker', $recorded);
        $this->assertStringNotContainsString('=cmd|calc', $recorded);

        $open = $this->actingAs($user)
            ->get(route('orders.export', ['settlement' => 'open']))
            ->assertOk()
            ->streamedContent();

        $this->assertStringContainsString('=cmd|calc', $open);
        $this->assertStringNotContainsString('Baker', $open);
    }

    public function test_export_returns_to_the_orders_page_when_maksab_fails(): void
    {
        $user = User::factory()->create();

        Http::fake([
            'https://maksab.test/api/v1/dashboard/admin/orders/paginate*' => Http::response([], 500),
        ]);

        $this->actingAs($user)
            ->get(route('orders.export', ['status' => 'delivered']))
            ->assertRedirect(route('orders.index', ['status' => 'delivered']))
            ->assertSessionHas('status', __('ui.errors.api'));
    }

    public function test_export_rejects_an_invalid_date(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('orders.export', ['date_from' => 'not-a-date']))
            ->assertInvalid(['date_from']);
    }

    private function recordPayout(User $user, int $orderId, int $baisa): void
    {
        WalletEntry::query()->create([
            'wallet_id' => Wallet::current()->id,
            'user_id' => $user->id,
            'type' => WalletEntryType::Payout,
            'amount_baisa' => $baisa,
            'effect_baisa' => -$baisa,
            'balance_after_baisa' => -$baisa,
            'maksab_order_id' => $orderId,
            'deliveryman_id' => 9,
            'deliveryman_name' => 'Ali Said',
        ]);
    }

    private function fakePages(): void
    {
        Http::fake(function (Request $request) {
            $page = (int) ($request->data()['page'] ?? 1);

            $orders = match ($page) {
                1 => [$this->orderPayload(10, 'Baker', '2026-12-01 10:00:00', 'Ali', 'Said')],
                2 => [$this->orderPayload(11, '=cmd|calc', '2026-12-02 11:30:00', null, null)],
                default => [],
            };

            return Http::response([
                'data' => [
                    'orders' => ['data' => $orders],
                    'meta' => [
                        'current_page' => $page,
                        'last_page' => 2,
                        'total' => 2,
                    ],
                ],
            ]);
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function orderPayload(int $id, string $shop, string $createdAt, ?string $first, ?string $last): array
    {
        return [
            'id' => $id,
            'status' => 'delivered',
            'delivery_fee' => 0.8,
            'username' => 'Customer',
            'created_at' => $createdAt,
            'deliveryman' => $first === null ? null : [
                'id' => 9,
                'firstname' => $first,
                'lastname' => $last,
            ],
            'shop' => ['translation' => ['title' => $shop]],
        ];
    }
}
