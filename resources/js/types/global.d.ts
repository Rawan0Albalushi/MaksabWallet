import type { Auth } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            sidebarOpen: boolean;
            i18n: {
                locale: 'ar' | 'en';
                dir: 'rtl' | 'ltr';
            };
            catalogs: {
                ar: Record<string, unknown>;
                en: Record<string, unknown>;
            };
            flash: {
                status: string | null;
            };
            wallet: {
                balance: string;
                negative: boolean;
                currency: string;
            } | null;
            [key: string]: unknown;
        };
    }
}
