import type { ImgHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

export default function AppLogoIcon({
    className,
    alt = '',
    ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
    return (
        <img
            src="/brand/logo.png"
            alt={alt}
            className={cn('h-8 w-auto object-contain', className)}
            {...props}
        />
    );
}
