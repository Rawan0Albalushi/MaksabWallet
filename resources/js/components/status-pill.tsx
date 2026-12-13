import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';

const tones: Record<string, string> = {
    delivered: 'bg-emerald-700/10 text-emerald-800 dark:text-emerald-300',
    canceled: 'bg-destructive/10 text-destructive',
    on_a_way: 'bg-primary/10 text-primary',
};

export function StatusPill({
    status,
    className,
}: {
    status: string;
    className?: string;
}) {
    const { t } = useI18n();
    const key = `status.${status}`;
    const label = t(key);

    return (
        <span
            className={cn(
                'inline-flex items-center rounded px-2 py-0.5 text-xs font-medium',
                tones[status] ?? 'bg-muted text-muted-foreground',
                className,
            )}
        >
            {label === key ? status : label}
        </span>
    );
}
