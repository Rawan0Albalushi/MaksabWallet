<?php

namespace App\Services\Maksab;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class MaksabLogin
{
    /**
     * @var list<string>
     */
    private const ADMIN_ROLES = ['admin', 'manager'];

    public function configured(): bool
    {
        return filled(config('maksab.url'));
    }

    /**
     * @return User|'rejected'|'unavailable'|null
     */
    public function attempt(string $email, string $password): User|string|null
    {
        if (! $this->configured() || $email === '' || $password === '') {
            return null;
        }

        if (session()->isStarted()) {
            session()->save();
        }

        try {
            $response = Http::baseUrl(rtrim((string) config('maksab.url'), '/'))
                ->acceptJson()
                ->connectTimeout(3)
                ->timeout((int) config('maksab.timeout', 8))
                ->post('/api/v1/auth/login', [
                    'email' => $email,
                    'password' => $password,
                ]);
        } catch (ConnectionException) {
            return 'unavailable';
        } catch (Throwable) {
            return 'unavailable';
        }

        if ($response->serverError() || $response->status() === 429) {
            return 'unavailable';
        }

        $token = $response->json('data.access_token');
        $role = strtolower((string) $response->json('data.user.role'));

        if (! $response->successful() || ! is_string($token) || $token === '') {
            return null;
        }

        if (! in_array($role, self::ADMIN_ROLES, true)) {
            return 'rejected';
        }

        return $this->userFrom($email, $token, $response->json('data.user'));
    }

    /**
     * @param  array<string, mixed>|null  $profile
     */
    private function userFrom(string $email, string $token, ?array $profile): User
    {
        $accountEmail = strtolower(trim((string) (is_array($profile) ? ($profile['email'] ?? $email) : $email)));
        $first = trim((string) (is_array($profile) ? ($profile['firstname'] ?? '') : ''));
        $last = trim((string) (is_array($profile) ? ($profile['lastname'] ?? '') : ''));
        $name = trim($first.' '.$last);

        $user = User::query()->firstOrNew(['email' => $accountEmail !== '' ? $accountEmail : strtolower($email)]);
        $user->forceFill([
            'name' => $name !== '' ? $name : ($user->name ?: $accountEmail),
            'role' => UserRole::Admin,
            'email_verified_at' => $user->email_verified_at ?? now(),
            'maksab_access_token' => $token,
        ]);

        if (! $user->exists) {
            $user->password = Str::password(40);
        }

        $user->save();

        return $user;
    }
}
