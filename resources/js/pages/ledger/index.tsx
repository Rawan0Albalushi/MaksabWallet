import { type FormEvent, type ReactNode } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { FlashStatus } from '@/components/flash-status';
import { MoneyText } from '@/components/money-text';
import { PendingList } from '@/components/pending-list';
import { StatCard, statTones } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { MobileFilters } from '@/components/mobile-filters';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';

type Entry = {
    id: number;
    type: string;
    amount: string;
    balance_after: string;
    order_id: number | null;
    deliveryman_name: string | null;
    shop_name: string | null;
    customer_delivery_fee: string | null;
    note: string | null;
    user_name: string | null;
    created_at: string | null;
};

type Paginator = {
    data: Entry[];
    meta?: { current_page: number; last_page: number };
    current_page?: number;
    last_page?: number;
};

type Filters = {
    type: string;
    deliveryman_id: string;
    order_id: string;
    date_from: string;
    date_to: string;
};

type Props = {
    entries: Paginator;
    filters: Filters;
    totals: { deposits: string; payouts: string };
    couriers: Array<{ id: number; name: string }>;
    byCourier: Array<{
        id: number;
        name: string;
        effect: string;
        count: number;
    }>;
};

export default function LedgerIndex({
    entries,
    filters,
    totals,
    couriers,
    byCourier,
}: Partial<Props>) {
    const { t } = useI18n();

    if (
        entries === undefined ||
        filters === undefined ||
        totals === undefined ||
        couriers === undefined ||
        byCourier === undefined
    ) {
        return (
            <>
                <Head title={t('ledger.title')} />
                <div
                    className="flex flex-col gap-6 p-4 md:p-8"
                    aria-busy="true"
                >
                    <FlashStatus />
                    <header className="max-w-2xl">
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('ledger.title')}
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {t('ledger.lead')}
                        </p>
                    </header>
                    <div
                        className="grid gap-4 sm:grid-cols-2"
                        aria-hidden="true"
                    >
                        <Skeleton className="h-28 rounded-lg" />
                        <Skeleton className="h-28 rounded-lg" />
                    </div>
                    <PendingList rows={8} />
                </div>
            </>
        );
    }

    const rows = entries.data ?? [];
    const current = entries.meta?.current_page ?? entries.current_page ?? 1;
    const last = entries.meta?.last_page ?? entries.last_page ?? 1;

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

        router.get('/ledger', query, { preserveState: true });
    };

    const exportHref = () => {
        const params = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            }
        });

        const query = params.toString();

        return query === '' ? '/ledger/export' : `/ledger/export?${query}`;
    };

    const pageHref = (page: number) => {
        const params = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            }
        });
        params.set('page', String(page));

        return `/ledger?${params.toString()}`;
    };

    return (
        <>
            <Head title={t('ledger.title')} />
            <div className="flex flex-col gap-6 p-4 md:p-8">
                <FlashStatus />
                <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
                    <div className="max-w-2xl">
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('ledger.title')}
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {t('ledger.lead')}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        className="h-11 w-full sm:w-auto"
                        asChild
                    >
                        <a href={exportHref()}>{t('ledger.export')}</a>
                    </Button>
                </header>

                <section className="grid gap-4 sm:grid-cols-2">
                    <StatCard
                        label={t('ledger.total_in')}
                        value={totals.deposits}
                        tone={statTones.in}
                    />
                    <StatCard
                        label={t('ledger.total_out')}
                        value={totals.payouts}
                        tone={statTones.out}
                    />
                </section>

                {byCourier.length > 0 && (
                    <section className="rounded-lg border border-border bg-card px-5 py-5 shadow-[0_12px_28px_-18px_rgba(28,32,48,0.22)]">
                        <h2 className="text-base font-semibold">
                            {t('ledger.by_courier')}
                        </h2>
                        <ul className="mt-1 divide-y divide-border">
                            {byCourier.map((courier) => {
                                const negative = courier.effect.startsWith('-');

                                return (
                                    <li
                                        key={courier.id}
                                        className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium">
                                                {courier.name}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {t('ledger.courier_orders', {
                                                    count: courier.count,
                                                })}
                                            </p>
                                        </div>
                                        <div className="shrink-0 sm:text-end">
                                            <p className="text-xs text-muted-foreground">
                                                {t('ledger.courier_effect')}
                                            </p>
                                            <p
                                                className={cn(
                                                    'money mt-0.5 flex items-baseline justify-end gap-x-1.5 text-lg font-semibold tracking-tight',
                                                    negative &&
                                                        'text-destructive',
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'text-xs font-medium',
                                                        negative
                                                            ? 'text-destructive'
                                                            : 'text-muted-foreground',
                                                    )}
                                                >
                                                    {t('common.currency')}
                                                </span>
                                                <span dir="ltr">
                                                    {courier.effect}
                                                </span>
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                <MobileFilters
                    activeCount={
                        Object.values(filters).filter((value) => value !== '')
                            .length
                    }
                >
                    <form
                        onSubmit={submit}
                        className="grid min-w-0 items-end gap-3 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0"
                    >
                        <Field
                            label={t('ledger.type')}
                            name="type"
                            defaultValue={filters.type}
                        >
                            <option value="">{t('ledger.all_types')}</option>
                            <option value="deposit">{t('type.deposit')}</option>
                            <option value="payout">{t('type.payout')}</option>
                        </Field>
                        <Field
                            label={t('ledger.courier')}
                            name="deliveryman_id"
                            defaultValue={filters.deliveryman_id}
                        >
                            <option value="">{t('ledger.all_couriers')}</option>
                            {couriers.map((courier) => (
                                <option key={courier.id} value={courier.id}>
                                    {courier.name}
                                </option>
                            ))}
                        </Field>
                        <div className="grid gap-1">
                            <Label htmlFor="order_id">
                                {t('ledger.order_id')}
                            </Label>
                            <Input
                                id="order_id"
                                name="order_id"
                                defaultValue={filters.order_id}
                                inputMode="numeric"
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label htmlFor="ledger_from">
                                {t('orders.from')}
                            </Label>
                            <Input
                                id="ledger_from"
                                name="date_from"
                                type="date"
                                defaultValue={filters.date_from}
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label htmlFor="ledger_to">{t('orders.to')}</Label>
                            <Input
                                id="ledger_to"
                                name="date_to"
                                type="date"
                                defaultValue={filters.date_to}
                            />
                        </div>
                        <div className="flex items-end">
                            <Button
                                type="submit"
                                className="h-11 w-full sm:w-auto"
                            >
                                {t('orders.apply')}
                            </Button>
                        </div>
                    </form>
                </MobileFilters>

                {rows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        {t('ledger.empty')}
                    </p>
                ) : (
                    <>
                        <ul className="divide-y divide-border border-y border-border lg:hidden">
                            {rows.map((entry) => (
                                <LedgerCard key={entry.id} entry={entry} />
                            ))}
                        </ul>
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full border-y border-border text-sm">
                                <thead className="text-muted-foreground">
                                    <tr className="border-b border-border">
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('ledger.when')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('ledger.type')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('ledger.order')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('ledger.courier')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('ledger.customer_fee')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('ledger.amount')}
                                        </th>
                                        <th className="py-2 pe-3 text-start font-medium whitespace-nowrap">
                                            {t('ledger.balance')}
                                        </th>
                                        <th className="py-2 text-start font-medium whitespace-nowrap">
                                            {t('ledger.note')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((entry) => (
                                        <tr
                                            key={entry.id}
                                            className="border-b border-border align-top"
                                        >
                                            <td className="py-3 pe-3 text-start whitespace-nowrap">
                                                <span className="block">
                                                    <bdi dir="ltr">
                                                        {entry.created_at}
                                                    </bdi>
                                                </span>
                                                <span className="text-muted-foreground">
                                                    {entry.user_name}
                                                </span>
                                            </td>
                                            <td className="py-3 pe-3">
                                                {t(`type.${entry.type}`)}
                                            </td>
                                            <td className="py-3 pe-3">
                                                {entry.order_id ? (
                                                    <Link
                                                        href={`/orders/${entry.order_id}`}
                                                        className="underline-offset-4 hover:underline"
                                                    >
                                                        #{entry.order_id}
                                                    </Link>
                                                ) : (
                                                    t('common.dash')
                                                )}
                                            </td>
                                            <td className="py-3 pe-3">
                                                {entry.deliveryman_name ??
                                                    t('common.dash')}
                                            </td>
                                            <td className="py-3 pe-3">
                                                <MoneyText
                                                    value={
                                                        entry.customer_delivery_fee
                                                    }
                                                />
                                            </td>
                                            <td className="py-3 pe-3">
                                                <MoneyText
                                                    value={entry.amount}
                                                    className="font-medium"
                                                />
                                            </td>
                                            <td className="money py-3 pe-3">
                                                {entry.balance_after}
                                            </td>
                                            <td className="py-3">
                                                <span className="block max-w-xs">
                                                    {entry.note ??
                                                        t('common.dash')}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {last > 1 && (
                    <nav
                        className="flex items-center justify-between gap-3 text-sm"
                        aria-label={t('orders.page', { current, last })}
                    >
                        <Link
                            href={pageHref(Math.max(1, current - 1))}
                            className={
                                current <= 1
                                    ? 'pointer-events-none inline-flex min-h-11 items-center px-2 text-muted-foreground'
                                    : 'inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline'
                            }
                        >
                            {t('orders.prev')}
                        </Link>
                        <span className="text-center">
                            {t('orders.page', { current, last })}
                        </span>
                        <Link
                            href={pageHref(Math.min(last, current + 1))}
                            className={
                                current >= last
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

function LedgerCard({ entry }: { entry: Entry }) {
    const { t } = useI18n();

    return (
        <li className="grid gap-3 py-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm font-medium">
                        {t(`type.${entry.type}`)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                        <bdi dir="ltr">
                            {entry.created_at ?? t('common.dash')}
                        </bdi>
                        {entry.user_name ? (
                            <span className="ms-2">{entry.user_name}</span>
                        ) : null}
                    </p>
                </div>
                <MoneyText
                    value={entry.amount}
                    className="shrink-0 text-sm font-medium"
                />
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <div className="min-w-0">
                    <dt className="text-muted-foreground">
                        {t('ledger.order')}
                    </dt>
                    <dd>
                        {entry.order_id ? (
                            <Link
                                href={`/orders/${entry.order_id}`}
                                className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                #{entry.order_id}
                            </Link>
                        ) : (
                            t('common.dash')
                        )}
                    </dd>
                </div>
                <div className="min-w-0">
                    <dt className="text-muted-foreground">
                        {t('ledger.courier')}
                    </dt>
                    <dd className="truncate">
                        {entry.deliveryman_name ?? t('common.dash')}
                    </dd>
                </div>
                <div className="min-w-0">
                    <dt className="text-muted-foreground">
                        {t('ledger.customer_fee')}
                    </dt>
                    <dd>
                        <MoneyText value={entry.customer_delivery_fee} />
                    </dd>
                </div>
                <div className="min-w-0">
                    <dt className="text-muted-foreground">
                        {t('ledger.balance')}
                    </dt>
                    <dd className="money">{entry.balance_after}</dd>
                </div>
            </dl>
            {entry.note ? (
                <p className="text-sm leading-6">{entry.note}</p>
            ) : null}
        </li>
    );
}

function Field({
    label,
    name,
    defaultValue,
    children,
}: {
    label: string;
    name: string;
    defaultValue: string;
    children: ReactNode;
}) {
    return (
        <div className="grid gap-1">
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
