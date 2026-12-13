import type { ReactNode } from 'react';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';

export const statTones = {
    balance:
        'bg-[oklch(0.955_0.018_255)] border-[oklch(0.89_0.025_255)] dark:bg-[oklch(0.27_0.025_255)] dark:border-[oklch(0.38_0.03_255)]',
    in: 'bg-[oklch(0.96_0.02_155)] border-[oklch(0.89_0.03_155)] dark:bg-[oklch(0.27_0.025_155)] dark:border-[oklch(0.38_0.03_155)]',
    out: 'bg-[oklch(0.965_0.02_80)] border-[oklch(0.9_0.03_80)] dark:bg-[oklch(0.28_0.02_80)] dark:border-[oklch(0.39_0.025_80)]',
} as const;

export function StatCard({
    label,
    value,
    tone,
    negative = false,
    note,
    action,
    emphasis = false,
}: {
    label: string;
    value: string;
    tone: string;
    negative?: boolean;
    note?: string;
    action?: ReactNode;
    emphasis?: boolean;
}) {
    const { t } = useI18n();

    return (
        <article
            className={cn(
                'flex flex-col rounded-lg border px-5 py-5 shadow-[0_12px_28px_-18px_rgba(28,32,48,0.22)]',
                tone,
            )}
        >
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p
                className={cn(
                    'money mt-3 flex flex-wrap items-baseline gap-x-2 font-semibold tracking-tight',
                    emphasis ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl',
                    negative && 'text-destructive',
                )}
            >
                <span
                    className={cn(
                        'text-base font-medium',
                        negative ? 'text-destructive' : 'text-muted-foreground',
                    )}
                >
                    {t('common.currency')}
                </span>
                <span dir="ltr">{value}</span>
            </p>
            {note ? (
                <p className="mt-3 text-sm leading-6 text-destructive">
                    {note}
                </p>
            ) : null}
            {action ? <div className="mt-5">{action}</div> : null}
        </article>
    );
}
