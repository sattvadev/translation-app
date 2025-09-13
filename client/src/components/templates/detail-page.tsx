import { LucideIcon } from 'lucide-react';
import React from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface DetailPageProps {
  title: string;
  subtitle?: string;
  description?: string;
  status?: {
    label: string;
    variant?: 'default' | 'secondary' | 'destructive' | 'outline';
  };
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
  meta?: Array<{
    label: string;
    value: string;
    icon?: LucideIcon;
  }>;
  tabs?: Array<{
    value: string;
    label: string;
    content: React.ReactNode;
    icon?: LucideIcon;
  }>;
  children?: React.ReactNode;
}

export function DetailPage({
  title,
  subtitle,
  description,
  status,
  primaryAction,
  secondaryActions = [],
  meta = [],
  tabs = [],
  children,
}: DetailPageProps) {
  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col space-y-4 md:flex-row md:items-start md:justify-between md:space-y-0'>
        <div className='space-y-2'>
          <div className='flex items-center space-x-2'>
            <h1 className='text-3xl font-bold tracking-tight'>{title}</h1>
            {status && (
              <Badge variant={status.variant || 'default'}>
                {status.label}
              </Badge>
            )}
          </div>
          {subtitle && (
            <p className='text-xl text-muted-foreground'>{subtitle}</p>
          )}
          {description && (
            <p className='text-muted-foreground'>{description}</p>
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

      {/* Meta information */}
      {meta.length > 0 && (
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
          {meta.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={index} className='flex items-center space-x-2'>
                {Icon && <Icon className='h-4 w-4 text-muted-foreground' />}
                <div>
                  <p className='text-sm font-medium'>{item.label}</p>
                  <p className='text-sm text-muted-foreground'>{item.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Separator />

      {/* Content */}
      {tabs.length > 0 ? (
        <Tabs defaultValue={tabs[0]?.value} className='space-y-4'>
          <TabsList>
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {Icon && <Icon className='mr-2 h-4 w-4' />}
                  {tab.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {tabs.map(tab => (
            <TabsContent
              key={tab.value}
              value={tab.value}
              className='space-y-4'
            >
              {tab.content}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <div className='space-y-4'>{children}</div>
      )}
    </div>
  );
}
