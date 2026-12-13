import { useSyncExternalStore } from 'react';

type Locale = 'ar' | 'en';

const storageKey = 'wallet-locale';

let override: Locale | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function readStored(): Locale | null {
    if (typeof window === 'undefined') {
        return null;
    }

    const value = window.sessionStorage.getItem(storageKey);

    return value === 'ar' || value === 'en' ? value : null;
}

function emit() {
    listeners.forEach((listener) => listener());
}

export function getLocaleOverride(): Locale | null {
    if (!loaded && typeof window !== 'undefined') {
        loaded = true;
        override = readStored();
    }

    return override;
}

export function setLocaleOverride(next: Locale | null) {
    loaded = true;
    override = next;

    if (typeof window !== 'undefined') {
        if (next === null) {
            window.sessionStorage.removeItem(storageKey);
        } else {
            window.sessionStorage.setItem(storageKey, next);
        }
    }

    emit();
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

export function useLocaleOverride(): Locale | null {
    return useSyncExternalStore(subscribe, getLocaleOverride, () => null);
}
