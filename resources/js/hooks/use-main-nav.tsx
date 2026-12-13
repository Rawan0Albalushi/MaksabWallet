import { ClipboardList, LayoutGrid, ScrollText } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

export function useMainNav(): NavItem[] {
    const { t } = useI18n();

    return [
        {
            title: t('nav.desk'),
            href: dashboard(),
            icon: LayoutGrid,
            component: 'dashboard',
        },
        {
            title: t('nav.orders'),
            href: '/orders',
            icon: ClipboardList,
            component: 'orders/index',
        },
        {
            title: t('nav.ledger'),
            href: '/ledger',
            icon: ScrollText,
            component: 'ledger/index',
        },
    ];
}
