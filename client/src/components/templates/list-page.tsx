import { LucideIcon } from 'lucide-react';
import React from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

interface ListPageProps {
  title: string;
  description?: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
    icon?: LucideIcon;
  };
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
  children: React.ReactNode;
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
  stats = [],
}: ListPageProps) {
  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0'>
        <div>
          <h1 className='text-3xl font-bold tracking-tight'>{title}</h1>
          {description && (
            <p className='text-muted-foreground mt-2'>{description}</p>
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
          {primaryAction && (
            <Button onClick={primaryAction.onClick}>
              {primaryAction.icon && (
                <primaryAction.icon className='mr-2 h-4 w-4' />
              )}
              {primaryAction.label}
            </Button>
          )}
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
      <div className='space-y-4'>{children}</div>
    </div>
  );
}
