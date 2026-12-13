import { Head, Link, usePage } from '@inertiajs/react';
import { LanguageSwitch } from '@/components/language-switch';
import { LocaleSync } from '@/components/locale-sync';
import { useI18n } from '@/hooks/use-i18n';
import { dashboard, login } from '@/routes';

export default function Welcome() {
    const { auth } = usePage().props;
    const { t } = useI18n();

    return (
        <>
            <Head title={t('brand')} />
            <div className="flex min-h-svh flex-col bg-background">
                <LocaleSync />
                <header
                    className="flex justify-end"
                    style={{
                        paddingTop: 'max(1rem, env(safe-area-inset-top))',
                        paddingRight: 'max(1rem, env(safe-area-inset-right))',
                        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
                    }}
                >
                    <LanguageSwitch />
                </header>
                <main
                    className="flex flex-1 flex-col items-center justify-center gap-8 text-center"
                    style={{
                        paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
                        paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
                        paddingBottom: 'max(4rem, env(safe-area-inset-bottom))',
                    }}
                >
                    <img
                        src="/brand/lockup.png"
                        alt={t('brand')}
                        className="h-24 w-auto max-w-full dark:rounded-md dark:bg-white dark:px-4 dark:py-3"
                    />
                    <p className="max-w-md text-sm leading-6 text-muted-foreground">
                        {t('desk.lead')}
                    </p>
                    <Link
                        href={auth.user ? dashboard() : login()}
                        className="inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {auth.user ? t('nav.desk') : t('auth.submit')}
                    </Link>
                </main>
            </div>
        </>
    );
}
