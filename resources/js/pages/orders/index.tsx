import { FormEvent, useState, type ReactNode } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { FlashStatus } from '@/components/flash-status';
import InputError from '@/components/input-error';
import { MoneyText } from '@/components/money-text';
import { PendingList } from '@/components/pending-list';
import { StatusPill } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { MobileFilters } from '@/components/mobile-filters';
import { useI18n } from '@/hooks/use-i18n';

const statuses = [
    'new',
    'accepted',
    'cooking',
    'ready',
    'on_a_way',
    'delivered',
    'canceled',
];

type OrderRow = {
    id: number;
    status: string;
    shop_name: string | null;
    deliveryman_id: number | null;
    deliveryman_name: string | null;
    delivery_fee: string | null;
    created_at: string | null;
    payout_amount: string | null;
};

type Filters = {
    search: string;
    status: string;
    deliveryman: string;
    date_from: string;
    date_to: string;
    settlement: string;
};

type Props = {
    orders: OrderRow[];
    meta: { current_page: number; last_page: number; total: number };
    filters: Filters;
    deliverymen: Array<{ id: number; name: string }>;
    error: string | null;
};

const emptyFilters: Filters = {
    search: '',
    status: '',
    deliveryman: '',
    date_from: '',
    date_to: '',
    settlement: '',
};

export default function OrdersIndex({
    orders,
    meta,
    filters,
    deliverymen,
    error,
}: Partial<Props>) {
    const { t } = useI18n();
    const activeFilters = filters ?? emptyFilters;
    const listReady = orders !== undefined && meta !== undefined;
    const [recording, setRecording] = useState<OrderRow | null>(null);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const query: Record<string, string> = {};

        data.forEach((value, key) => {
            if (typeof value !== 'string') {
                return;
            }

            const text = value.trim();

            if (text !== '') {
                query[key] = text;
            }
        });

        router.get('/orders', query, { preserveState: true });
    };

    const exportHref = () => {
        const params = new URLSearchParams();

        Object.entries(activeFilters).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            }
        });

        const query = params.toString();

        return query === '' ? '/orders/export' : `/orders/export?${query}`;
    };

    const pageHref = (page: number) => {
        const params = new URLSearchParams();

        Object.entries(activeFilters).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            }
        });
        params.set('page', String(page));

        return `/orders?${params.toString()}`;
    };

    return (
        <>
            <Head title={t('orders.title')} />
            <div
                className="flex flex-col gap-6 p-4 md:p-8"
                aria-busy={!listReady}
            >
                <FlashStatus />
                <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
                    <div className="max-w-2xl">
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('orders.title')}
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {t('orders.lead')}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        className="h-11 w-full sm:w-auto"
                        asChild
                    >
                        <a href={exportHref()}>{t('orders.export')}</a>
                    </Button>
                </header>

                {error && (
                    <p className="border-s-2 border-primary px-3 text-sm leading-6 text-muted-foreground">
                        {t(`errors.${error}`)}
                    </p>
                )}

                <MobileFilters
                    activeCount={
                        Object.values(activeFilters).filter(
                            (value) => value !== '',
                        ).length
                    }
                >
                    <form
                        onSubmit={submit}
                        className="grid min-w-0 items-end gap-3 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0"
                    >
                        <div className="grid gap-1">
                            <Label htmlFor="search">{t('orders.search')}</Label>
                            <Input
                                id="search"
                                name="search"
                                defaultValue={activeFilters.search}
                            />
                        </div>
                        <SelectField
                            label={t('orders.status')}
                            name="status"
                            defaultValue={activeFilters.status}
                        >
                            <option value="">{t('orders.all_statuses')}</option>
                            {statuses.map((status) => (
                                <option key={status} value={status}>
                                    {t(`status.${status}`)}
                                </option>
                            ))}
                        </SelectField>
                        {deliverymen === undefined ? (
                            <div className="grid gap-1">
                                <Label htmlFor="deliveryman">
                                    {t('orders.courier')}
                                </Label>
                                <Skeleton className="h-11 w-full" />
                            </div>
                        ) : (
                            <SelectField
                                label={t('orders.courier')}
                                name="deliveryman"
                                defaultValue={activeFilters.deliveryman}
                            >
                                <option value="">
                                    {t('orders.all_couriers')}
                                </option>
                                {deliverymen.map((person) => (
                                    <option key={person.id} value={person.id}>
                                        {person.name}
                                    </option>
                                ))}
                            </SelectField>
                        )}
                        <div className="grid gap-1">
                            <Label htmlFor="date_from">
                                {t('orders.from')}
                            </Label>
                            <Input
                                id="date_from"
                                name="date_from"
                                type="date"
                                defaultValue={activeFilters.date_from}
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label htmlFor="date_to">{t('orders.to')}</Label>
                            <Input
                                id="date_to"
                                name="date_to"
                                type="date"
                                defaultValue={activeFilters.date_to}
                            />
                        </div>
                        <SelectField
                            label={t('orders.settlement')}
                            name="settlement"
                            defaultValue={activeFilters.settlement}
                        >
                            <option value="">
                                {t('orders.settlement_all')}
                            </option>
                            <option value="open">
                                {t('orders.settlement_open')}
                            </option>
                            <option value="recorded">
                                {t('orders.settlement_recorded')}
                            </option>
                        </SelectField>
                        <div className="flex items-end">
                            <Button
                                type="submit"
                                className="h-11 w-full sm:w-auto"
                            >
                                {t('orders.apply')}
                            </Button>
                        </div>
                    </form>
                    <p className="text-xs leading-5 text-muted-foreground">
                        {t('orders.settlement_hint')}
                    </p>
                </MobileFilters>

                {!listReady || orders === undefined || meta === undefined ? (
                    <PendingList rows={8} />
                ) : orders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        {t('orders.empty')}
                    </p>
                ) : (
                    <>
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full border-y border-border text-sm">
                                <thead className="text-muted-foreground">
                                    <tr className="border-b border-border">
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('orders.order')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('orders.placed')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('orders.status')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('orders.shop')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('orders.courier')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('orders.customer_fee')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('orders.paid')}
                                        </th>
                                        <th className="py-2 text-end font-medium whitespace-nowrap" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="border-b border-border"
                                        >
                                            <td className="py-3 pe-3 font-medium">
                                                #{order.id}
                                            </td>
                                            <td className="py-3 pe-3 whitespace-nowrap">
                                                <OrderPlaced
                                                    value={order.created_at}
                                                />
                                            </td>
                                            <td className="py-3 pe-3">
                                                <StatusPill
                                                    status={order.status}
                                                />
                                            </td>
                                            <td className="py-3 pe-3">
                                                {order.shop_name ??
                                                    t('common.dash')}
                                            </td>
                                            <td className="py-3 pe-3">
                                                {order.deliveryman_name ??
                                                    t('common.dash')}
                                            </td>
                                            <td className="money py-3 pe-3">
                                                {order.delivery_fee ??
                                                    t('common.dash')}
                                            </td>
                                            <td className="py-3 pe-3">
                                                <PayoutCell
                                                    order={order}
                                                    onRecord={setRecording}
                                                />
                                            </td>
                                            <td className="py-3 text-end">
                                                <Link
                                                    href={`/orders/${order.id}`}
                                                    className="text-primary underline-offset-4 hover:underline"
                                                >
                                                    {t('orders.view')}
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <ul className="divide-y divide-border border-y border-border lg:hidden">
                            {orders.map((order) => (
                                <li key={order.id} className="grid gap-3 py-4">
                                    <Link
                                        href={`/orders/${order.id}`}
                                        className="grid gap-2 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        <span className="flex items-center justify-between gap-3">
                                            <span className="font-medium">
                                                #{order.id}
                                            </span>
                                            <StatusPill status={order.status} />
                                        </span>
                                        <span className="text-sm">
                                            {order.shop_name ??
                                                t('common.dash')}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {order.deliveryman_name ??
                                                t('common.dash')}
                                        </span>
                                        <OrderPlaced
                                            value={order.created_at}
                                            className="text-sm text-muted-foreground"
                                        />
                                        <span className="grid grid-cols-2 gap-3 text-sm">
                                            <span>
                                                <span className="block text-muted-foreground">
                                                    {t('orders.customer_fee')}
                                                </span>
                                                <MoneyText
                                                    value={order.delivery_fee}
                                                />
                                            </span>
                                            <span>
                                                <span className="block text-muted-foreground">
                                                    {t('orders.paid')}
                                                </span>
                                                {order.payout_amount ? (
                                                    <MoneyText
                                                        value={
                                                            order.payout_amount
                                                        }
                                                    />
                                                ) : (
                                                    <span>
                                                        {t('orders.open')}
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                    </Link>
                                    {canRecord(order) ? (
                                        <Button
                                            type="button"
                                            className="h-11"
                                            onClick={() => setRecording(order)}
                                        >
                                            {t('orders.record')}
                                        </Button>
                                    ) : null}
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                <RecordPayoutDialog
                    order={recording}
                    onClose={() => setRecording(null)}
                />

                {listReady && meta && meta.last_page > 1 && (
                    <nav
                        className="flex items-center justify-between gap-3 text-sm"
                        aria-label={t('orders.page', {
                            current: meta.current_page,
                            last: meta.last_page,
                        })}
                    >
                        <Link
                            href={pageHref(Math.max(1, meta.current_page - 1))}
                            className={
                                meta.current_page <= 1
                                    ? 'pointer-events-none inline-flex min-h-11 items-center px-2 text-muted-foreground'
                                    : 'inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline'
                            }
                            aria-disabled={meta.current_page <= 1}
                        >
                            {t('orders.prev')}
                        </Link>
                        <span className="text-center">
                            {t('orders.page', {
                                current: meta.current_page,
                                last: meta.last_page,
                            })}
                        </span>
                        <Link
                            href={pageHref(
                                Math.min(meta.last_page, meta.current_page + 1),
                            )}
                            className={
                                meta.current_page >= meta.last_page
                                    ? 'pointer-events-none inline-flex min-h-11 items-center px-2 text-muted-foreground'
                                    : 'inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline'
                            }
                        >
                            {t('orders.next')}
                        </Link>
                    </nav>
                )}
            </div>
        </>
    );
}

function canRecord(order: OrderRow): boolean {
    return (
        order.status === 'delivered' &&
        typeof order.deliveryman_id === 'number' &&
        order.payout_amount === null
    );
}

function PayoutCell({
    order,
    onRecord,
}: {
    order: OrderRow;
    onRecord: (order: OrderRow) => void;
}) {
    const { t } = useI18n();

    if (order.payout_amount) {
        return <span className="money">{order.payout_amount}</span>;
    }

    if (!canRecord(order)) {
        return (
            <span className="text-muted-foreground">{t('orders.open')}</span>
        );
    }

    return (
        <Button
            type="button"
            variant="outline"
            className="h-9"
            aria-label={`${t('orders.record')} #${order.id}`}
            onClick={() => onRecord(order)}
        >
            {t('orders.record')}
        </Button>
    );
}

function RecordPayoutDialog({
    order,
    onClose,
}: {
    order: OrderRow | null;
    onClose: () => void;
}) {
    const { t } = useI18n();
    const form = useForm({ amount: '', note: '' });
    const amountId = order ? `payout-amount-${order.id}` : 'payout-amount';
    const noteId = order ? `payout-note-${order.id}` : 'payout-note';

    const close = () => {
        form.reset();
        form.clearErrors();
        onClose();
    };

    return (
        <Dialog
            open={order !== null}
            onOpenChange={(open) => {
                if (!open && !form.processing) {
                    close();
                }
            }}
        >
            <DialogContent>
                {order ? (
                    <>
                        <DialogHeader>
                            <DialogTitle>{t('order.record')}</DialogTitle>
                            <DialogDescription>
                                <span className="money">#{order.id}</span>
                                {order.deliveryman_name ? (
                                    <span className="mt-1 block">
                                        {order.deliveryman_name}
                                    </span>
                                ) : null}
                            </DialogDescription>
                        </DialogHeader>
                        <form
                            className="grid gap-4"
                            onSubmit={(event) => {
                                event.preventDefault();
                                form.post(`/orders/${order.id}/payouts`, {
                                    preserveScroll: true,
                                    onSuccess: () => close(),
                                });
                            }}
                        >
                            <p className="text-sm leading-6 text-muted-foreground">
                                {t('order.record_help')}
                            </p>
                            {order.delivery_fee ? (
                                <p className="text-sm leading-6 text-muted-foreground">
                                    {t('order.customer_fee')}{' '}
                                    <bdi
                                        dir="ltr"
                                        className="money text-foreground"
                                    >
                                        {order.delivery_fee}
                                    </bdi>
                                    <span className="mt-1 block">
                                        {t('order.reference')}
                                    </span>
                                </p>
                            ) : null}
                            <div className="grid gap-2">
                                <Label htmlFor={amountId}>
                                    {t('order.amount')}
                                </Label>
                                <Input
                                    id={amountId}
                                    inputMode="decimal"
                                    value={form.data.amount}
                                    onChange={(event) =>
                                        form.setData(
                                            'amount',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="0.000"
                                    className="h-11"
                                    required
                                />
                                <InputError message={form.errors.amount} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor={noteId}>
                                    {t('order.note')}{' '}
                                    <span className="text-muted-foreground">
                                        ({t('common.optional')})
                                    </span>
                                </Label>
                                <Input
                                    id={noteId}
                                    value={form.data.note}
                                    onChange={(event) =>
                                        form.setData('note', event.target.value)
                                    }
                                    className="h-11"
                                />
                            </div>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="h-11"
                            >
                                {t('order.save')}
                            </Button>
                        </form>
                    </>
                ) : null}
            </DialogContent>
        </Dialog>
    );
}

function OrderPlaced({
    value,
    className,
}: {
    value: string | null;
    className?: string;
}) {
    const { t } = useI18n();
    const placed = formatPlaced(value);

    if (!placed) {
        return <span className={className}>{t('common.dash')}</span>;
    }

    return (
        <bdi dir="ltr" className={className}>
            {placed}
        </bdi>
    );
}

function formatPlaced(value: string | null): string | null {
    if (!value) {
        return null;
    }

    const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(value);

    return match ? `${match[1]} ${match[2]}` : value;
}

function SelectField({
    label,
    name,
    defaultValue,
    children,
    className,
}: {
    label: string;
    name: string;
    defaultValue: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={`grid gap-1 ${className ?? ''}`}>
            <Label htmlFor={name}>{label}</Label>
            <select
                id={name}
                name={name}
                defaultValue={defaultValue}
                className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 pe-8 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:h-9 md:text-sm"
            >
                {children}
            </select>
        </div>
    );
}
