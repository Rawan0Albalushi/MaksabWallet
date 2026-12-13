import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import {
    ChevronRight,
    Minus,
    Plus,
    Undo2,
    type LucideIcon,
} from 'lucide-react';
import { FlashStatus } from '@/components/flash-status';
import InputError from '@/components/input-error';
import { MoneyText } from '@/components/money-text';
import { PendingList } from '@/components/pending-list';
import { StatCard, statTones } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';

type Entry = {
    id: number;
    type: string;
    amount: string;
    order_id: number | null;
    deliveryman_name: string | null;
    shop_name: string | null;
    note: string | null;
    created_at: string | null;
};

type OpenOrder = {
    id: number;
    shop_name: string | null;
    deliveryman_name: string | null;
    delivery_fee: string | null;
    created_at: string | null;
};

type Summary = { month_in: string; month_out: string; scoped: boolean };

type Filters = {
    period: string;
    date_from: string;
    date_to: string;
};

type Props = {
    summary: Summary;
    recent: Entry[];
    openOrders: OpenOrder[];
    ordersError: string | null;
    canFund: boolean;
    filters: Filters;
};

const emptyFilters: Filters = {
    period: '',
    date_from: '',
    date_to: '',
};

const periods = ['today', 'week', 'month'] as const;

const movementMarks: Record<string, { icon: LucideIcon; tone: string }> = {
    deposit: {
        icon: Plus,
        tone: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300',
    },
    payout: {
        icon: Minus,
        tone: 'bg-primary/10 text-primary',
    },
    reversal: {
        icon: Undo2,
        tone: 'bg-muted text-muted-foreground',
    },
};

export default function Dashboard({
    summary,
    recent,
    openOrders,
    ordersError,
    canFund,
    filters,
}: Partial<Props>) {
    const { t } = useI18n();
    const activeFilters = filters ?? emptyFilters;

    return (
        <>
            <Head title={t('desk.title')} />
            <div
                className="flex flex-col gap-8 p-4 md:gap-10 md:p-8"
                aria-busy={openOrders === undefined}
            >
                <FlashStatus />
                <header className="max-w-2xl">
                    <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
                        {t('desk.title')}
                    </h1>
                    <p className="mt-2 max-w-prose text-sm leading-6 text-muted-foreground">
                        {t('desk.lead')}
                    </p>
                </header>

                <WalletFilters filters={activeFilters} />

                <WalletCards summary={summary} canFund={Boolean(canFund)} />

                {ordersError && (
                    <p className="rounded-lg bg-muted px-4 py-3 text-sm leading-6 text-foreground">
                        {t(`errors.${ordersError}`)}
                    </p>
                )}

                {recent ? (
                    <DeskLists
                        recent={recent}
                        openOrders={openOrders}
                        filters={activeFilters}
                        scoped={Boolean(summary?.scoped)}
                    />
                ) : (
                    <PendingList rows={6} />
                )}
            </div>
        </>
    );
}

function WalletCards({
    summary,
    canFund,
}: {
    summary?: Summary;
    canFund: boolean;
}) {
    const { t } = useI18n();
    const { wallet } = usePage().props;

    return (
        <section className="grid gap-4 lg:grid-cols-3">
            <StatCard
                label={t('desk.balance')}
                value={wallet?.balance ?? '0.000'}
                tone={statTones.balance}
                negative={Boolean(wallet?.negative)}
                note={wallet?.negative ? t('desk.negative') : undefined}
                action={canFund ? <FundDialog /> : undefined}
                emphasis
            />
            {summary ? (
                <>
                    <StatCard
                        label={
                            summary.scoped
                                ? t('desk.period_in')
                                : t('desk.month_in')
                        }
                        value={summary.month_in}
                        tone={statTones.in}
                    />
                    <StatCard
                        label={
                            summary.scoped
                                ? t('desk.period_out')
                                : t('desk.month_out')
                        }
                        value={summary.month_out}
                        tone={statTones.out}
                    />
                </>
            ) : (
                <>
                    <Skeleton className="h-36 rounded-lg" aria-hidden="true" />
                    <Skeleton className="h-36 rounded-lg" aria-hidden="true" />
                </>
            )}
        </section>
    );
}

function DeskLists({
    recent,
    openOrders,
    filters,
    scoped,
}: {
    recent: Entry[];
    openOrders?: OpenOrder[];
    filters: Filters;
    scoped: boolean;
}) {
    const { t } = useI18n();

    return (
        <div className="grid items-stretch gap-4 lg:grid-cols-2">
            <section className="flex flex-col rounded-lg border border-border bg-card px-5 py-5 shadow-[0_12px_28px_-18px_rgba(28,32,48,0.22)]">
                <div className="mb-4 flex items-baseline justify-between gap-3">
                    <h2 className="text-base font-semibold">
                        {t('desk.recent')}
                    </h2>
                    <Link
                        href={ledgerHref(filters)}
                        component="ledger/index"
                        prefetch
                        cacheTags="nav"
                        className="inline-flex h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {t('desk.view_all')}
                    </Link>
                </div>
                {recent.length === 0 ? (
                    <p className="py-6 text-sm leading-6 text-muted-foreground">
                        {scoped ? t('ledger.empty') : t('desk.empty_ledger')}
                    </p>
                ) : (
                    <ul className="divide-y divide-border">
                        {recent.map((entry) => (
                            <MovementRow key={entry.id} entry={entry} />
                        ))}
                    </ul>
                )}
            </section>

            <section className="flex flex-col rounded-lg border border-border bg-card px-5 py-5 shadow-[0_12px_28px_-18px_rgba(28,32,48,0.22)]">
                <h2 className="text-base font-semibold">
                    {t('desk.open')}
                    {openOrders ? (
                        <span className="ms-2 text-sm font-medium text-muted-foreground">
                            {openOrders.length}
                        </span>
                    ) : null}
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {t('desk.open_hint')}
                </p>
                {openOrders === undefined ? (
                    <div className="mt-4">
                        <PendingList rows={4} />
                    </div>
                ) : openOrders.length === 0 ? (
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                        {t('orders.empty')}
                    </p>
                ) : (
                    <ul className="mt-3 divide-y divide-border">
                        {openOrders.map((order) => (
                            <li key={order.id}>
                                <OpenOrderLink order={order} />
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

function MovementRow({ entry }: { entry: Entry }) {
    const { t } = useI18n();
    const mark = movementMarks[entry.type];
    const Icon = mark?.icon;

    return (
        <li className="flex items-center gap-3 py-3">
            <span
                className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full',
                    mark?.tone ?? 'bg-muted text-muted-foreground',
                )}
                aria-hidden="true"
            >
                {Icon ? <Icon className="size-4" /> : null}
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{t(`type.${entry.type}`)}</p>
                <p className="text-sm text-muted-foreground">
                    <span dir="ltr">{entry.created_at}</span>
                    {entry.order_id ? (
                        <span className="money ms-2">#{entry.order_id}</span>
                    ) : null}
                </p>
                {entry.deliveryman_name || entry.shop_name ? (
                    <p className="truncate text-sm text-muted-foreground">
                        {[entry.deliveryman_name, entry.shop_name]
                            .filter(Boolean)
                            .join(', ')}
                    </p>
                ) : null}
            </div>
            <span dir="ltr" className="inline-block shrink-0">
                <MoneyText
                    value={entry.amount}
                    className="text-sm font-medium"
                />
            </span>
        </li>
    );
}

function OpenOrderLink({ order }: { order: OpenOrder }) {
    const { t } = useI18n();

    return (
        <Link
            href={`/orders/${order.id}`}
            className="-mx-5 flex min-h-11 items-center gap-3 rounded-md px-5 py-3 transition-colors duration-200 hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                    <span className="money">#{order.id}</span>
                </span>
                <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {order.deliveryman_name ?? t('common.dash')}
                    {order.shop_name ? `، ${order.shop_name}` : ''}
                </span>
            </span>
            {order.delivery_fee ? (
                <span className="flex w-max shrink-0 flex-col items-start">
                    <span className="money text-sm font-medium" dir="ltr">
                        {order.delivery_fee}
                    </span>
                    <span className="mt-0.5 text-xs leading-4 whitespace-nowrap text-muted-foreground">
                        {t('orders.customer_fee')}
                    </span>
                </span>
            ) : null}
            <ChevronRight
                className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
                aria-hidden="true"
            />
        </Link>
    );
}

function ledgerHref(filters: Filters): string {
    const params = new URLSearchParams();

    (['date_from', 'date_to'] as const).forEach((key) => {
        if (filters[key]) {
            params.set(key, filters[key]);
        }
    });

    const query = params.toString();

    return query === '' ? '/ledger' : `/ledger?${query}`;
}

function WalletFilters({ filters }: { filters: Filters }) {
    const { t } = useI18n();
    const active = Boolean(
        filters.period || filters.date_from || filters.date_to,
    );

    const applyPeriod = (period: (typeof periods)[number]) => {
        router.get('/dashboard', filters.period === period ? {} : { period }, {
            preserveScroll: true,
            preserveState: true,
        });
    };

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

        if (
            filters.period &&
            query.date_from === filters.date_from &&
            query.date_to === filters.date_to
        ) {
            query.period = filters.period;
        }

        router.get('/dashboard', query, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    return (
        <section className="flex flex-col gap-3">
            <div
                className="grid grid-cols-3 gap-2"
                role="group"
                aria-label={t('desk.period')}
            >
                {periods.map((period) => {
                    const selected = filters.period === period;

                    return (
                        <button
                            key={period}
                            type="button"
                            aria-pressed={selected}
                            className={cn(
                                'min-h-11 rounded-md px-2 text-center text-sm leading-5 font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                selected
                                    ? 'bg-primary text-primary-foreground'
                                    : 'border border-border bg-background hover:bg-muted',
                            )}
                            onClick={() => applyPeriod(period)}
                        >
                            {t(`desk.${period}`)}
                        </button>
                    );
                })}
            </div>
            <form
                key={`${filters.period}|${filters.date_from}|${filters.date_to}`}
                onSubmit={submit}
                className="grid min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0"
            >
                <div className="grid gap-1">
                    <Label htmlFor="desk_from">{t('orders.from')}</Label>
                    <Input
                        id="desk_from"
                        name="date_from"
                        type="date"
                        dir="ltr"
                        className="h-11"
                        defaultValue={filters.date_from}
                    />
                </div>
                <div className="grid gap-1">
                    <Label htmlFor="desk_to">{t('orders.to')}</Label>
                    <Input
                        id="desk_to"
                        name="date_to"
                        type="date"
                        dir="ltr"
                        className="h-11"
                        defaultValue={filters.date_to}
                    />
                </div>
                <div className="flex items-end gap-2">
                    <Button type="submit" className="h-11">
                        {t('orders.apply')}
                    </Button>
                    {active ? (
                        <Button
                            type="button"
                            variant="ghost"
                            className="h-11"
                            onClick={() =>
                                router.get(
                                    '/dashboard',
                                    {},
                                    {
                                        preserveScroll: true,
                                        preserveState: true,
                                    },
                                )
                            }
                        >
                            {t('desk.clear')}
                        </Button>
                    ) : null}
                </div>
            </form>
            <p className="text-xs leading-5 text-muted-foreground">
                {t('desk.filter_hint')}
            </p>
        </section>
    );
}

function FundDialog() {
    const { t } = useI18n();
    const form = useForm({ amount: '', note: '' });
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" className="h-11 w-full">
                    {t('desk.add_float')}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('desk.float_title')}</DialogTitle>
                    <DialogDescription>
                        {t('desk.float_help')}
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="grid gap-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post('/wallet/deposits', {
                            preserveScroll: true,
                            onSuccess: () => {
                                form.reset();
                                setOpen(false);
                            },
                        });
                    }}
                >
                    <div className="grid gap-2">
                        <Label htmlFor="float-amount">{t('desk.amount')}</Label>
                        <Input
                            id="float-amount"
                            inputMode="decimal"
                            value={form.data.amount}
                            onChange={(event) =>
                                form.setData('amount', event.target.value)
                            }
                            placeholder="0.000"
                            required
                        />
                        <InputError message={form.errors.amount} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="float-note">
                            {t('desk.note')}{' '}
                            <span className="text-muted-foreground">
                                ({t('common.optional')})
                            </span>
                        </Label>
                        <Input
                            id="float-note"
                            value={form.data.note}
                            onChange={(event) =>
                                form.setData('note', event.target.value)
                            }
                        />
                    </div>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="h-11"
                    >
                        {t('desk.save_float')}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
