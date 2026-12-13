import { usePage } from '@inertiajs/react';

export function FlashStatus() {
    const { flash } = usePage().props as { flash?: { status?: string | null } };

    if (!flash?.status) {
        return null;
    }

    return (
        <p
            role="status"
            className="border-s-2 border-primary bg-primary/5 px-3 py-2 text-sm"
        >
            {flash.status}
        </p>
    );
}
