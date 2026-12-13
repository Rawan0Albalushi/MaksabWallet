import { Skeleton } from '@/components/ui/skeleton';

export function PendingList({ rows = 5 }: { rows?: number }) {
    return (
        <div
            className="divide-y divide-border border-y border-border"
            aria-hidden="true"
        >
            {Array.from({ length: rows }, (_, index) => (
                <div
                    key={index}
                    className="flex items-center justify-between gap-4 py-3"
                >
                    <Skeleton className="h-4 w-2/5 max-w-56" />
                    <Skeleton className="h-4 w-16" />
                </div>
            ))}
        </div>
    );
}
