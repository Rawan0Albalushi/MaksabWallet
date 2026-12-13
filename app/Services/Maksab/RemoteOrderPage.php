<?php

namespace App\Services\Maksab;

final readonly class RemoteOrderPage
{
    /**
     * @param  list<RemoteOrder>  $orders
     */
    public function __construct(
        public array $orders,
        public int $currentPage,
        public int $lastPage,
        public int $total,
        public ?string $error,
    ) {}

    public static function failed(string $error): self
    {
        return new self([], 1, 1, 0, $error);
    }
}
