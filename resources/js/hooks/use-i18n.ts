import { usePage } from '@inertiajs/react';
import { useLocaleOverride } from '@/components/locale-provider';

type Messages = Record<string, unknown>;

type Locale = 'ar' | 'en';

function lookup(messages: Messages, key: string): string {
    const value = key.split('.').reduce<unknown>((carry, part) => {
        if (carry && typeof carry === 'object' && part in (carry as Messages)) {
            return (carry as Messages)[part];
        }

        return undefined;
    }, messages);

    return typeof value === 'string' ? value : key;
}

export function useI18n() {
    const { catalogs, i18n } = usePage().props;
    const override = useLocaleOverride();
    const locale: Locale = override ?? i18n?.locale ?? 'en';
    const dir = locale === 'ar' ? 'rtl' : 'ltr';
    const messages = catalogs?.[locale] ?? {};

    const t = (key: string, replace: Record<string, string | number> = {}) => {
        let value = lookup(messages, key);

        for (const [name, replacement] of Object.entries(replace)) {
            value = value.replaceAll(`:${name}`, String(replacement));
        }

        return value;
    };

    return { locale, dir, t };
}
