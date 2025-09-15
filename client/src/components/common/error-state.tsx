import { AlertTriangle, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface ErrorStateProps {
  error?: Error | null;
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  error,
  title = 'Something went wrong',
  description = 'An error occurred while loading this content. Please try again.',
  onRetry,
  className = '',
}: ErrorStateProps) {
  const errorMessage = error?.message || description;
  return (
    <Card className={`${className}`}>
      <CardHeader className='text-center'>
        <div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10'>
          <AlertTriangle className='h-6 w-6 text-destructive' />
        </div>
        <CardTitle className='text-lg text-destructive'>{title}</CardTitle>
        <CardDescription>{errorMessage}</CardDescription>
      </CardHeader>
      {onRetry && (
        <CardContent className='text-center'>
          <Button onClick={onRetry} variant='outline'>
            <RefreshCw className='mr-2 h-4 w-4' />
            Try Again
          </Button>
        </CardContent>
      )}
    </Card>
  );
}
