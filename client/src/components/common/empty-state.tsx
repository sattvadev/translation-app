import { LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`${className} bg-gradient-to-br from-blue-50/50 to-purple-50/50 rounded-xl border border-gray-200 p-12 text-center`}>
      {Icon && (
        <div className='mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-purple-100'>
          <Icon className='h-8 w-8 text-blue-600' />
        </div>
      )}
      <h2 className='text-2xl font-semibold text-gray-900 mb-2'>{title}</h2>
      {description && <p className='text-lg text-gray-600 mb-6'>{description}</p>}
      {action && (
        <div className='flex justify-center'>
          {action}
        </div>
      )}
    </div>
  );
}
