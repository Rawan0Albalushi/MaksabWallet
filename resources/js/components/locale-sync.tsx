import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import {
    setLocaleOverride,
    useLocaleOverride,
} from '@/components/locale-provider';
import { useI18n } from '@/hooks/use-i18n';

export function LocaleSync() {
    const { locale, dir } = useI18n();
    const override = useLocaleOverride();
    const serverLocale = usePage().props.i18n.locale;

    useEffect(() => {
        document.documentElement.lang = locale;
        document.documentElement.dir = dir;
    }, [dir, locale]);

    useEffect(() => {
        if (override !== null && override === serverLocale) {
            setLocaleOverride(null);
        }
    }, [override, serverLocale]);

    return null;
}
