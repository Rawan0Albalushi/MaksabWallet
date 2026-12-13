import { Breadcrumbs } from '@/components/breadcrumbs';
import { LanguageSwitch } from '@/components/language-switch';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useI18n } from '@/hooks/use-i18n';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';
import { usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { wallet } = usePage().props;
    const { t } = useI18n();

    return (
        <header
            className="sticky top-0 z-30 flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-sidebar-border/50 bg-background px-3 md:min-h-16 md:flex-nowrap md:px-4"
            style={{
                paddingTop: 'env(safe-area-inset-top)',
                paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
                paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
            }}
        >
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger
                    className="-ms-1 rtl:[&_svg]:-scale-x-100"
                    aria-label={t('nav.menu')}
                />
                <div className="hidden min-w-0 md:block">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
            </div>
            <div className="ms-auto flex min-w-0 items-center gap-2">
                {wallet && (
                    <span
                        className={cn(
                            'money min-w-0 text-sm font-medium',
                            wallet.negative && 'text-destructive',
                        )}
                    >
                        {t('common.currency')}{' '}
                        <bdi dir="ltr">{wallet.balance}</bdi>
                    </span>
                )}
                <LanguageSwitch compact className="md:hidden" />
                <LanguageSwitch className="hidden md:inline-flex" />
            </div>
        </header>
    );
}
