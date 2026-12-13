import { Head, Link, useForm } from '@inertiajs/react';
import {
    Banknote,
    Bike,
    Check,
    ChevronRight,
    MapPin,
    Phone,
    Store,
    UserRound,
    type LucideIcon,
} from 'lucide-react';
import { FlashStatus } from '@/components/flash-status';
import { PendingList } from '@/components/pending-list';
import { StatusPill } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';

const steps = [
    'new',
    'accepted',
    'cooking',
    'ready',
    'on_a_way',
    'delivered',
] as const;

const panel =
    'rounded-lg border border-border bg-card shadow-[0_12px_28px_-18px_rgba(28,32,48,0.22)]';

type Payout = {
    id: number;
    absolute_amount: string;
    user_name: string | null;
    created_at: string | null;
    note: string | null;
};

type Order = {
    id: number;
    status: string;
    address: string | null;
    phone: string | null;
    customer_name: string | null;
    delivery_fee: string | null;
    created_at: string | null;
    shop_name: string | null;
    deliveryman_id: number | null;
    deliveryman_name: string | null;
    payout: Payout | null;
};

type Props = {
    order: Order | null;
    error: string | null;
};

export default function OrderShow({ order, error }: Partial<Props>) {
    const { t } = useI18n();
    const loading = order === undefined && error === undefined;
    const titleKey = loading ? 'orders.title' : 'order.missing';
    const title = order ? `#${order.id}` : t(titleKey);

    return (
        <>
            <Head title={title} />
            <div
                className="flex flex-col gap-6 p-4 md:gap-8 md:p-8"
                aria-busy={loading}
            >
                <FlashStatus />
                <Link
                    href="/orders"
                    className="inline-flex h-11 w-fit items-center gap-1 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    <ChevronRight
                        className="size-4 ltr:rotate-180"
                        aria-hidden="true"
                    />
                    {t('order.back')}
                </Link>

                {loading ? <PendingList rows={6} /> : null}

                {error && (
                    <p className="rounded-lg bg-muted px-4 py-3 text-sm leading-6 text-foreground">
                        {t(`errors.${error}`)}
                    </p>
                )}

                {!loading && !order && !error ? (
                    <p className="text-sm leading-6 text-muted-foreground">
                        {t('order.missing')}
                    </p>
                ) : null}

                {order && (
                    <>
                        <header className="flex flex-wrap items-center justify-between gap-4">
                            <div className="min-w-0">
                                <h1 className="text-3xl font-semibold tracking-tight tabular-nums">
                                    #{order.id}
                                </h1>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    <bdi dir="ltr">
                                        {formatPlaced(order.created_at) ??
                                            t('common.dash')}
                                    </bdi>
                                </p>
                            </div>
                            <StatusPill
                                status={order.status}
                                className="px-2.5 py-1 text-sm"
                            />
                        </header>

                        <OrderProgress status={order.status} />

                        <section className={cn(panel, 'px-5 py-2')}>
                            <dl className="grid sm:grid-cols-2 sm:gap-x-10">
                                <Fact
                                    icon={Store}
                                    label={t('order.shop')}
                                    value={order.shop_name}
                                />
                                <Fact
                                    icon={Bike}
                                    label={t('order.courier')}
                                    value={order.deliveryman_name}
                                />
                                <Fact
                                    icon={UserRound}
                                    label={t('order.customer')}
                                    value={order.customer_name}
                                />
                                <Fact
                                    icon={Phone}
                                    label={t('order.phone')}
                                    value={order.phone}
                                    ltr
                                />
                                <Fact
                                    icon={MapPin}
                                    label={t('order.address')}
                                    value={order.address}
                                    wide
                                />
                                <div className="flex gap-3 border-t border-border py-4 sm:col-span-2">
                                    <FactIcon icon={Banknote} />
                                    <div className="min-w-0">
                                        <dt className="text-sm text-muted-foreground">
                                            {t('order.customer_fee')}
                                        </dt>
                                        <dd className="mt-1">
                                            {order.delivery_fee ? (
                                                <span className="money text-xl font-semibold tracking-tight">
                                                    <span className="me-1.5 text-sm font-medium text-muted-foreground">
                                                        {t('common.currency')}
                                                    </span>
                                                    <bdi dir="ltr">
                                                        {order.delivery_fee}
                                                    </bdi>
                                                </span>
                                            ) : (
                                                <span className="text-sm">
                                                    {t('common.dash')}
                                                </span>
                                            )}
                                            <span className="mt-1 block max-w-prose text-sm leading-6 text-muted-foreground">
                                                {t('order.reference')}
                                            </span>
                                        </dd>
                                    </div>
                                </div>
                            </dl>
                        </section>

                        {order.payout ? (
                            <section className={cn(panel, 'px-5 py-5')}>
                                <h2 className="text-base font-semibold">
                                    {t('order.recorded')}
                                </h2>
                                <p className="money mt-3 flex flex-wrap items-baseline gap-x-2 text-4xl font-semibold tracking-tight">
                                    <span className="text-base font-medium text-muted-foreground">
                                        {t('common.currency')}
                                    </span>
                                    <bdi dir="ltr">
                                        {order.payout.absolute_amount}
                                    </bdi>
                                </p>
                                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                    {t('order.recorded_by', {
                                        name:
                                            order.payout.user_name ??
                                            t('common.dash'),
                                        time:
                                            order.payout.created_at ??
                                            t('common.dash'),
                                    })}
                                </p>
                                {order.payout.note ? (
                                    <p className="mt-3 max-w-prose text-sm leading-6">
                                        {order.payout.note}
                                    </p>
                                ) : null}
                            </section>
                        ) : order.status !== 'delivered' ? (
                            <p className="rounded-lg bg-muted px-4 py-3 text-sm leading-6 text-foreground">
                                {t('order.not_delivered')}
                            </p>
                        ) : order.deliveryman_id === null ? (
                            <p className="rounded-lg bg-muted px-4 py-3 text-sm leading-6 text-foreground">
                                {t('order.no_courier')}
                            </p>
                        ) : (
                            <PayoutForm />
                        )}
                    </>
                )}
            </div>
        </>
    );
}

function OrderProgress({ status }: { status: string }) {
    const { t } = useI18n();
    const currentIndex = steps.indexOf(status as (typeof steps)[number]);
    const canceled = status === 'canceled';
    const progress =
        !canceled && currentIndex > 0 ? currentIndex / (steps.length - 1) : 0;

    return (
        <div>
            <div className="relative">
                <div
                    aria-hidden="true"
                    className="absolute top-3.5 hidden h-px bg-border md:block"
                    style={{
                        insetInlineStart: '8.333%',
                        insetInlineEnd: '8.333%',
                    }}
                />
                <div
                    aria-hidden="true"
                    className="absolute top-3.5 hidden h-px origin-left bg-primary md:block rtl:origin-right"
                    style={{
                        insetInlineStart: '8.333%',
                        width: '83.334%',
                        transform: `scaleX(${progress})`,
                    }}
                />
                <ol
                    className="flex flex-col md:grid md:grid-cols-6"
                    aria-label={t('orders.status')}
                >
                    {steps.map((step, index) => {
                        const current = !canceled && index === currentIndex;
                        const complete =
                            !canceled &&
                            (index < currentIndex ||
                                (current && status === 'delivered'));

                        return (
                            <li
                                key={step}
                                aria-current={current ? 'step' : undefined}
                                className="relative flex items-start gap-3 pb-4 last:pb-0 md:flex-col md:items-center md:gap-2 md:pb-0 md:text-center"
                            >
                                {index < steps.length - 1 ? (
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            'absolute start-3.5 top-7 -bottom-4 w-px -translate-x-1/2 md:hidden rtl:translate-x-1/2',
                                            complete
                                                ? 'bg-primary'
                                                : 'bg-border',
                                        )}
                                    />
                                ) : null}
                                <span
                                    className={cn(
                                        'relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full',
                                        complete || current
                                            ? 'bg-primary text-primary-foreground'
                                            : 'border border-border bg-card text-muted-foreground',
                                        current &&
                                            status !== 'delivered' &&
                                            'ring-2 ring-primary ring-offset-2 ring-offset-background',
                                    )}
                                >
                                    {complete ? (
                                        <Check
                                            className="size-3.5"
                                            strokeWidth={2.5}
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <span className="size-1.5 rounded-full bg-current" />
                                    )}
                                </span>
                                <span
                                    className={cn(
                                        'pt-0.5 text-sm leading-5 md:px-1 md:pt-1 md:text-xs md:leading-4',
                                        current || complete
                                            ? 'font-medium text-foreground'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {t(`status.${step}`)}
                                </span>
                            </li>
                        );
                    })}
                </ol>
            </div>
            {canceled ? (
                <p className="mt-4 text-sm font-medium text-destructive">
                    {t('status.canceled')}
                </p>
            ) : null}
        </div>
    );
}

function Fact({
    icon,
    label,
    value,
    ltr = false,
    wide = false,
}: {
    icon: LucideIcon;
    label: string;
    value: string | null;
    ltr?: boolean;
    wide?: boolean;
}) {
    const { t } = useI18n();

    return (
        <div className={cn('flex gap-3 py-4', wide && 'sm:col-span-2')}>
            <FactIcon icon={icon} />
            <div className="min-w-0">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd
                    className={cn(
                        'mt-0.5 text-sm font-medium break-words',
                        ltr && 'text-start',
                    )}
                    dir={ltr ? 'ltr' : undefined}
                >
                    {value ?? t('common.dash')}
                </dd>
            </div>
        </div>
    );
}

function FactIcon({ icon: Icon }: { icon: LucideIcon }) {
    return (
        <span
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
            aria-hidden="true"
        >
            <Icon className="size-4" />
        </span>
    );
}

function PayoutForm() {
    const { t } = useI18n();
    const form = useForm({ amount: '', note: '' });

    return (
        <form
            className={cn(panel, 'grid gap-5 px-5 py-5')}
            onSubmit={(event) => {
                event.preventDefault();
                form.post(window.location.pathname + '/payouts', {
                    preserveScroll: true,
                });
            }}
        >
            <div className="max-w-prose">
                <h2 className="text-base font-semibold">{t('order.record')}</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {t('order.record_help')}
                </p>
            </div>
            <div className="grid max-w-md gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="payout-amount">{t('order.amount')}</Label>
                    <Input
                        id="payout-amount"
                        inputMode="decimal"
                        value={form.data.amount}
                        onChange={(event) =>
                            form.setData('amount', event.target.value)
                        }
                        placeholder="0.000"
                        className="h-11"
                        required
                    />
                    <InputError message={form.errors.amount} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="payout-note">
                        {t('order.note')}{' '}
                        <span className="text-muted-foreground">
                            ({t('common.optional')})
                        </span>
                    </Label>
                    <Input
                        id="payout-note"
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
                    className="h-11 w-full sm:w-fit"
                >
                    {t('order.save')}
                </Button>
            </div>
        </form>
    );
}

function formatPlaced(value: string | null): string | null {
    if (!value) {
        return null;
    }

    const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(value);

    return match ? `${match[1]} ${match[2]}` : value;
}
