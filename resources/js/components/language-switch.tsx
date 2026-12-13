import { router } from '@inertiajs/react';
import { setLocaleOverride } from '@/components/locale-provider';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);

    return match?.[1] ? decodeURIComponent(match[1]) : '';
}

export function LanguageSwitch({
    className,
    compact = false,
}: {
    className?: string;
    compact?: boolean;
}) {
    const { locale, t } = useI18n();

    const choose = (next: 'ar' | 'en') => {
        if (next === locale) {
            return;
        }

        setLocaleOverride(next);
        document.documentElement.lang = next;
        document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
        router.flushByCacheTags('nav');

        void fetch('/locale', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': xsrfToken(),
            },
            body: JSON.stringify({ locale: next }),
        })
            .then((response) => {
                if (!response.ok) {
                    setLocaleOverride(null);
                }
            })
            .catch(() => {
                setLocaleOverride(null);
            });
    };

    return (
        <div
            role="group"
            aria-label={t('language.label')}
            data-language-switch
            className={cn(
                'inline-flex rounded-md border border-border bg-background p-0.5',
                className,
            )}
        >
            {(['ar', 'en'] as const).map((code) => (
                <button
                    key={code}
                    type="button"
                    aria-pressed={locale === code}
                    aria-label={t(`language.${code}`)}
                    onClick={() => choose(code)}
                    className={cn(
                        'rounded text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                        compact
                            ? 'size-11'
                            : 'h-11 min-w-14 px-2.5 md:h-8 md:min-w-16',
                        locale === code
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {compact
                        ? code === 'ar'
                            ? 'ع'
                            : 'EN'
                        : t(`language.${code}`)}
                </button>
            ))}
        </div>
    );
}
