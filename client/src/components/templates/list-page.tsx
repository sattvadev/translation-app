import { LucideIcon } from 'lucide-react';
import React from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/common/loading-state';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';

interface ListPageProps {
  title: string;
  description?: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  primaryAction?: React.ReactNode;
  secondaryActions?: Array<{
    label: string;
    onClick: () => void;
    icon?: LucideIcon;
    variant?:
      | 'default'
      | 'outline'
      | 'secondary'
      | 'ghost'
      | 'link'
      | 'destructive';
  }>;
  filters?: React.ReactNode;
  children?: React.ReactNode;
  // Data handling props
  data?: any[];
  isLoading?: boolean;
  error?: Error | null;
  renderItem?: (item: any) => React.ReactNode;
  gridLayout?: boolean;
  emptyState?: {
    title: string;
    description: string;
    action?: React.ReactNode;
  };
  stats?: Array<{
    label: string;
    value: string | number;
    icon?: LucideIcon;
  }>;
}

export function ListPage({
  title,
  description,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  primaryAction,
  secondaryActions = [],
  filters,
  children,
  data,
  isLoading,
  error,
  renderItem,
  gridLayout = false,
  emptyState,
  stats = [],
}: ListPageProps) {
  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0'>
        <div>
          <h1 className='text-5xl font-black tracking-tight text-gray-900 mb-2'>{title}</h1>
          {description && (
            <p className='text-gray-600 text-xl font-medium'>{description}</p>
          )}
        </div>
        <div className='flex items-center space-x-2'>
          {secondaryActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Button
                key={index}
                variant={action.variant || 'outline'}
                onClick={action.onClick}
              >
                {Icon && <Icon className='mr-2 h-4 w-4' />}
                {action.label}
              </Button>
            );
          })}
          {primaryAction}
        </div>
      </div>

      {/* Stats */}
      {stats.length > 0 && (
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className='rounded-lg border bg-card p-6'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm font-medium text-muted-foreground'>
                      {stat.label}
                    </p>
                    <p className='text-2xl font-bold'>{stat.value}</p>
                  </div>
                  {Icon && <Icon className='h-4 w-4 text-muted-foreground' />}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Search and Filters */}
      <div className='flex flex-col space-y-4 md:flex-row md:items-center md:space-y-0 md:space-x-4'>
        {onSearchChange && (
          <div className='flex-1'>
            <Input
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={e => onSearchChange(e.target.value)}
              className='max-w-sm'
            />
          </div>
        )}
        {filters && (
          <div className='flex items-center space-x-2'>{filters}</div>
        )}
      </div>

      <Separator />

      {/* Content */}
      <div className='space-y-4'>
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState error={error} />
        ) : data && data.length === 0 ? (
          <EmptyState
            title={emptyState?.title || 'No items found'}
            description={emptyState?.description || 'Get started by creating your first item'}
            action={emptyState?.action}
          />
        ) : data && renderItem ? (
          <div className={gridLayout ? 'grid gap-4 md:grid-cols-2 lg:grid-cols-3' : 'space-y-4'}>
            {data.map((item, index) => (
              <div key={item.id || index}>
                {renderItem(item)}
              </div>
            ))}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
