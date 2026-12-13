import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';

export function MoneyText({
    value,
    className,
    signed = false,
}: {
    value: string | null;
    className?: string;
    signed?: boolean;
}) {
    const { t } = useI18n();

    if (!value) {
        return (
            <span className="text-muted-foreground">{t('common.dash')}</span>
        );
    }

    const negative = value.startsWith('-');

    return (
        <span
            className={cn('money', negative && 'text-destructive', className)}
        >
            {signed || negative ? value : value}
        </span>
    );
}
