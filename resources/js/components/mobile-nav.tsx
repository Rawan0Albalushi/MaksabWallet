import { Link } from '@inertiajs/react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useI18n } from '@/hooks/use-i18n';
import { useMainNav } from '@/hooks/use-main-nav';
import { cn } from '@/lib/utils';

export function MobileNav() {
    const { t } = useI18n();
    const items = useMainNav();
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <nav
            aria-label={t('nav.platform')}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background md:hidden"
            style={{
                paddingBottom: 'env(safe-area-inset-bottom)',
                paddingLeft: 'env(safe-area-inset-left)',
                paddingRight: 'env(safe-area-inset-right)',
            }}
        >
            <ul className="grid grid-cols-3">
                {items.map((item) => {
                    const active = isCurrentOrParentUrl(item.href);
                    const Icon = item.icon;

                    return (
                        <li key={item.title}>
                            <Link
                                href={item.href}
                                prefetch="hover"
                                cacheFor="30s"
                                cacheTags="nav"
                                component={
                                    isCurrentUrl(item.href)
                                        ? undefined
                                        : item.component
                                }
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                    active
                                        ? 'text-primary'
                                        : 'text-muted-foreground',
                                )}
                            >
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'h-0.5 w-6 rounded-full',
                                        active
                                            ? 'bg-primary'
                                            : 'bg-transparent',
                                    )}
                                />
                                {Icon ? <Icon className="size-5" /> : null}
                                <span>{item.title}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
