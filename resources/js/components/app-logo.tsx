import { usePage } from '@inertiajs/react';

import { useI18n } from '@/hooks/use-i18n';

export default function AppLogo() {
    const { t } = useI18n();
    const { name } = usePage().props;
    const label = t('brand') || name;

    return (
        <>
            <span className="flex h-9 max-w-full items-center rounded-md bg-white px-2 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0.5">
                <img
                    src="/brand/logo.png"
                    alt=""
                    className="h-6 w-auto group-data-[collapsible=icon]:h-auto group-data-[collapsible=icon]:w-full"
                />
            </span>
            <span className="sr-only">{label}</span>
        </>
    );
}
