<?php

namespace App\Services\Maksab;

use App\Support\Money;

final readonly class RemoteOrder
{
    public function __construct(
        public int $id,
        public string $status,
        public ?string $address,
        public ?string $phone,
        public ?string $customerName,
        public ?int $deliveryFeeBaisa,
        public ?string $createdAt,
        public ?string $shopName,
        public ?int $deliverymanId,
        public ?string $deliverymanName,
    ) {}

    /**
     * @param  array<string, mixed>  $row
     */
    public static function fromPayload(array $row): self
    {
        $deliveryman = self::unwrap(data_get($row, 'deliveryman'));
        $shop = self::unwrap(data_get($row, 'shop'));
        $translation = self::unwrap(is_array($shop) ? data_get($shop, 'translation') : null);

        if (is_array($translation) && array_is_list($translation)) {
            $translation = self::unwrap($translation[0] ?? null);
        }

        $first = is_array($deliveryman) ? trim((string) data_get($deliveryman, 'firstname', '')) : '';
        $last = is_array($deliveryman) ? trim((string) data_get($deliveryman, 'lastname', '')) : '';
        $name = trim($first.' '.$last);

        $deliverymanId = is_array($deliveryman) ? data_get($deliveryman, 'id') : null;

        return new self(
            id: (int) data_get($row, 'id'),
            status: is_string(data_get($row, 'status')) ? (string) data_get($row, 'status') : 'unknown',
            address: self::stringOrNull(data_get($row, 'address')),
            phone: self::stringOrNull(data_get($row, 'phone')),
            customerName: self::stringOrNull(data_get($row, 'username')),
            deliveryFeeBaisa: Money::fromApi(data_get($row, 'delivery_fee')),
            createdAt: self::stringOrNull(data_get($row, 'created_at')),
            shopName: is_array($translation) ? self::stringOrNull(data_get($translation, 'title')) : null,
            deliverymanId: is_numeric($deliverymanId) ? (int) $deliverymanId : null,
            deliverymanName: $name !== '' ? $name : null,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'address' => $this->address,
            'phone' => $this->phone,
            'customer_name' => $this->customerName,
            'delivery_fee' => $this->deliveryFeeBaisa === null ? null : Money::format($this->deliveryFeeBaisa),
            'created_at' => $this->createdAt,
            'shop_name' => $this->shopName,
            'deliveryman_id' => $this->deliverymanId,
            'deliveryman_name' => $this->deliverymanName,
        ];
    }

    private static function stringOrNull(mixed $value): ?string
    {
        if (! is_string($value) && ! is_numeric($value)) {
            return null;
        }

        $string = trim((string) $value);

        return $string === '' ? null : $string;
    }

    /**
     * @return array<mixed>|null
     */
    private static function unwrap(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $data = $value['data'] ?? null;

        if (is_array($data) && ! array_is_list($value)) {
            return $data;
        }

        return $value;
    }
}
