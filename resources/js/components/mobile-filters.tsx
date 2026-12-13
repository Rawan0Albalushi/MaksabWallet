import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';

export function MobileFilters({
    activeCount,
    children,
}: {
    activeCount: number;
    children: ReactNode;
}) {
    const { t } = useI18n();
    const [open, setOpen] = useState(activeCount > 0);

    return (
        <div>
            <button
                type="button"
                className="mb-3 flex h-11 w-full items-center justify-between rounded-md border border-border bg-background px-3 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
            >
                <span>{t('common.filters')}</span>
                <span className="flex items-center gap-2 text-muted-foreground">
                    {activeCount > 0 ? (
                        <span className="tabular-nums">{activeCount}</span>
                    ) : null}
                    <ChevronDown
                        className={cn(
                            'size-4 motion-safe:transition-transform motion-safe:duration-200',
                            open && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </span>
            </button>
            <div className={cn('grid gap-3', !open && 'max-lg:hidden')}>
                {children}
            </div>
        </div>
    );
}
