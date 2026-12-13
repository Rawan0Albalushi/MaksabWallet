<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LocaleController extends Controller
{
    public function update(Request $request): RedirectResponse|Response
    {
        $locale = $request->string('locale')->toString();

        abort_unless(in_array($locale, ['ar', 'en'], true), 422);

        $request->session()->put('locale', $locale);

        $cookie = cookie()->forever('locale', $locale);

        if ($request->expectsJson()) {
            return response()->noContent()->withCookie($cookie);
        }

        return back()->withCookie($cookie);
    }
}
