<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MaksabLoginTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['maksab.url' => 'https://maksab.test', 'maksab.token' => null]);
    }

    public function test_maksab_admin_can_sign_in(): void
    {
        Http::fake([
            'https://maksab.test/api/v1/auth/login' => Http::response([
                'status' => true,
                'data' => [
                    'access_token' => '99|admin-token',
                    'user' => [
                        'email' => 'admin@maksab.om',
                        'firstname' => 'Maksab',
                        'lastname' => 'Admin',
                        'role' => 'admin',
                    ],
                ],
            ]),
        ]);

        $this->post(route('login.store'), [
            'email' => 'admin@maksab.om',
            'password' => 'secret-password',
        ])->assertRedirect(route('dashboard', absolute: false));

        $this->assertAuthenticated();

        $user = User::query()->where('email', 'admin@maksab.om')->first();
        $this->assertNotNull($user);
        $this->assertSame(UserRole::Admin, $user->role);
        $this->assertSame('Maksab Admin', $user->name);
        $this->assertSame('99|admin-token', $user->maksab_access_token);
        $this->assertNotSame('secret-password', $user->password);
    }

    public function test_maksab_staff_who_is_not_an_admin_is_rejected(): void
    {
        Http::fake([
            'https://maksab.test/api/v1/auth/login' => Http::response([
                'status' => true,
                'data' => [
                    'access_token' => '5|seller-token',
                    'user' => [
                        'email' => 'shop@maksab.om',
                        'role' => 'seller',
                    ],
                ],
            ]),
        ]);

        $this->from(route('login'))->post(route('login.store'), [
            'email' => 'shop@maksab.om',
            'password' => 'secret-password',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
        $this->assertDatabaseMissing('users', ['email' => 'shop@maksab.om']);
    }
}
