import { Loader2 } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';

interface LoadingStateProps {
  message?: string;
  showSpinner?: boolean;
  className?: string;
}

export function LoadingState({
  message = 'Loading...',
  showSpinner = true,
  className = '',
}: LoadingStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-8 ${className}`}
    >
      {showSpinner && (
        <Loader2 className='h-8 w-8 animate-spin text-muted-foreground mb-4' />
      )}
      <p className='text-sm text-muted-foreground'>{message}</p>
    </div>
  );
}

export function LoadingSkeleton({
  lines = 3,
  className = '',
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className='h-4 w-full' />
      ))}
    </div>
  );
}
