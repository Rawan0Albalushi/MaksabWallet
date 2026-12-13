import { Link, usePage } from '@inertiajs/react';
import { LanguageSwitch } from '@/components/language-switch';
import { LocaleSync } from '@/components/locale-sync';
import { useI18n } from '@/hooks/use-i18n';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const page = usePage();
    const { t } = useI18n();
    const isLogin = page.component === 'auth/login';
    const heading = isLogin ? t('auth.title') : title;
    const subheading = isLogin ? t('auth.description') : description;

    return (
        <div
            className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background"
            style={{
                paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
                paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
                paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
                paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
            }}
        >
            <LocaleSync />
            <div className="w-full max-w-sm">
                <div className="mb-4 flex justify-end">
                    <LanguageSwitch />
                </div>
                <div className="flex flex-col gap-8">
                    <Link
                        href={home()}
                        className="flex justify-center"
                    >
                        <img
                            src="/brand/lockup.png"
                            alt={t('brand')}
                            className="h-20 w-auto max-w-full dark:rounded-md dark:bg-white dark:px-3 dark:py-2"
                        />
                    </Link>
                    {isLogin && <h1 className="sr-only">{heading}</h1>}
                    {!isLogin && (
                        <div className="space-y-2 text-center">
                            <h1 className="text-xl font-medium">{heading}</h1>
                            <p className="text-center text-sm text-muted-foreground">
                                {subheading}
                            </p>
                        </div>
                    )}
                    {children}
                </div>
            </div>
        </div>
    );
}
