<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Enums\WalletEntryType;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletEntry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WalletLedgerTest extends TestCase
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

    public function test_dashboard_uses_the_selected_direction(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('locale.update'), ['locale' => 'ar'])
            ->assertRedirect();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('i18n.locale', 'ar')
                ->where('i18n.dir', 'rtl')
                ->where('wallet.balance', '0.000')
                ->has('summary')
                ->has('catalogs.ar')
                ->has('catalogs.en')
                ->missing('openOrders'));
    }

    public function test_locale_can_be_saved_without_reloading_the_page(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('locale.update'), ['locale' => 'ar'])
            ->assertNoContent();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('i18n.locale', 'ar')
                ->where('i18n.dir', 'rtl'));
    }

    public function test_operator_cannot_add_funds(): void
    {
        $operator = User::factory()->create();

        $this->actingAs($operator)
            ->post(route('wallet.deposits.store'), ['amount' => '5.000'])
            ->assertForbidden();
    }

    public function test_payout_can_take_the_balance_negative_and_cannot_be_duplicated(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $this->fakeOrder(88, 'delivered');

        $this->actingAs($admin)->post(route('wallet.deposits.store'), [
            'amount' => '1.000',
            'note' => 'March float',
        ])->assertRedirect();

        $this->actingAs($admin)->post(route('orders.payouts.store', 88), [
            'amount' => '2.500',
            'note' => 'Courier transfer',
        ])->assertRedirect();

        $this->assertDatabaseHas('wallet_entries', [
            'maksab_order_id' => 88,
            'type' => 'payout',
            'amount_baisa' => 2500,
            'balance_after_baisa' => -1500,
        ]);

        $this->actingAs($admin)->from(route('orders.show', 88))->post(route('orders.payouts.store', 88), [
            'amount' => '1.000',
        ])->assertSessionHasErrors('amount');

        $this->assertSame(2, WalletEntry::query()->count());
    }

    public function test_payout_requires_a_delivered_order_with_a_courier(): void
    {
        $operator = User::factory()->create();
        $this->fakeOrder(41, 'on_a_way');

        $this->actingAs($operator)->from(route('orders.show', 41))->post(route('orders.payouts.store', 41), [
            'amount' => '1.000',
        ])->assertSessionHasErrors('amount');

        $this->assertSame(0, WalletEntry::query()->count());
    }

    public function test_dashboard_filters_movements_by_date(): void
    {
        $user = User::factory()->create();
        $wallet = Wallet::current();

        $deposit = WalletEntry::query()->create([
            'wallet_id' => $wallet->id,
            'user_id' => $user->id,
            'type' => WalletEntryType::Deposit,
            'amount_baisa' => 4000,
            'effect_baisa' => 4000,
            'balance_after_baisa' => 4000,
        ]);
        $deposit->forceFill([
            'created_at' => now()->subDays(40),
            'updated_at' => now()->subDays(40),
        ])->save();

        WalletEntry::query()->create([
            'wallet_id' => $wallet->id,
            'user_id' => $user->id,
            'type' => WalletEntryType::Payout,
            'amount_baisa' => 2500,
            'effect_baisa' => -2500,
            'balance_after_baisa' => 1500,
            'deliveryman_id' => 9,
            'deliveryman_name' => 'Ali Said',
            'maksab_order_id' => 88,
        ]);

        $today = now()->toDateString();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.scoped', false)
                ->where('summary.month_in', '0.000')
                ->where('summary.month_out', '2.500')
                ->has('recent', 2)
                ->where('filters.date_from', '')
                ->missing('couriers')
                ->missing('filters.type'));

        $this->actingAs($user)
            ->get(route('dashboard', ['date_from' => $today, 'date_to' => $today]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.scoped', true)
                ->where('summary.month_in', '0.000')
                ->where('summary.month_out', '2.500')
                ->has('recent', 1)
                ->where('recent.0.type', 'payout')
                ->where('filters.date_from', $today)
                ->where('filters.date_to', $today));

        $this->actingAs($user)
            ->get(route('dashboard', ['period' => 'today']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.period', 'today')
                ->where('filters.date_from', $today)
                ->where('filters.date_to', $today)
                ->has('recent', 1));

        $this->actingAs($user)
            ->get(route('dashboard', ['date_from' => $today, 'date_to' => now()->subDays(40)->toDateString()]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.date_from', now()->subDays(40)->toDateString())
                ->where('filters.date_to', $today)
                ->has('recent', 2));

        $this->actingAs($user)
            ->get(route('dashboard', ['date_from' => 'not-a-date']))
            ->assertInvalid(['date_from']);
    }

    private function fakeOrder(int $id, string $status): void
    {
        Http::fake([
            "https://maksab.test/api/v1/dashboard/admin/orders/{$id}*" => Http::response([
                'status' => true,
                'data' => [
                    'id' => $id,
                    'status' => $status,
                    'delivery_fee' => 0.8,
                    'username' => 'Customer',
                    'address' => 'Muscat',
                    'deliveryman' => $status === 'delivered'
                        ? ['id' => 9, 'firstname' => 'Ali', 'lastname' => 'Said']
                        : null,
                    'shop' => ['translation' => ['title' => 'Baker']],
                    'created_at' => '2026-12-01 10:00:00',
                ],
            ]),
        ]);
    }
}
