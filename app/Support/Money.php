<?php

namespace App\Support;

use InvalidArgumentException;

final class Money
{
    public static function toBaisa(string $amount): int
    {
        if (! preg_match('/^\d{1,9}(\.\d{1,3})?$/', $amount)) {
            throw new InvalidArgumentException('Invalid amount.');
        }

        [$whole, $fraction] = array_pad(explode('.', $amount, 2), 2, '0');
        $fraction = str_pad(substr($fraction, 0, 3), 3, '0');
        $baisa = ((int) $whole * 1000) + (int) $fraction;

        if ($baisa < 1 || $baisa > 100_000_000) {
            throw new InvalidArgumentException('Invalid amount.');
        }

        return $baisa;
    }

    public static function fromApi(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_int($value)) {
            $string = $value.'.000';
        } elseif (is_float($value)) {
            $string = number_format($value, 3, '.', '');
        } elseif (is_string($value) && is_numeric($value)) {
            $string = $value;
        } else {
            return null;
        }

        if (! preg_match('/^\d+(\.\d+)?$/', $string)) {
            return null;
        }

        [$whole, $fraction] = array_pad(explode('.', $string, 2), 2, '0');
        $fraction = str_pad(substr($fraction, 0, 3), 3, '0');

        return ((int) $whole * 1000) + (int) $fraction;
    }

    public static function format(int $baisa): string
    {
        $negative = $baisa < 0;
        $absolute = abs($baisa);
        $whole = intdiv($absolute, 1000);
        $fraction = $absolute % 1000;

        return ($negative ? '-' : '').$whole.'.'.str_pad((string) $fraction, 3, '0', STR_PAD_LEFT);
    }
}
