import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Breadcrumb {
  label: string;
  href: string;
}

interface EditorPageProps {
  title: string;
  breadcrumbs: Breadcrumb[];
  toolbarActions?: React.ReactNode;
  leftPane: React.ReactNode;
  rightPane: React.ReactNode;
  summary?: React.ReactNode;
  children?: React.ReactNode;
}

export function EditorPage({
  title,
  breadcrumbs,
  toolbarActions,
  leftPane,
  rightPane,
  summary,
  children
}: EditorPageProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          {/* Breadcrumbs */}
          <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-4">
            {breadcrumbs.map((breadcrumb, index) => (
              <React.Fragment key={breadcrumb.href}>
                {index === 0 ? (
                  <Link
                    to={breadcrumb.href}
                    className="flex items-center hover:text-foreground transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    {breadcrumb.label}
                  </Link>
                ) : (
                  <Link
                    to={breadcrumb.href}
                    className="hover:text-foreground transition-colors"
                  >
                    {breadcrumb.label}
                  </Link>
                )}
                {index < breadcrumbs.length - 1 && (
                  <span className="text-muted-foreground">/</span>
                )}
              </React.Fragment>
            ))}
          </nav>

          {/* Sticky Header */}
          <Card className="sticky top-4 z-10">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">{title}</CardTitle>
                </div>
                {toolbarActions && (
                  <div className="flex items-center gap-2">
                    {toolbarActions}
                  </div>
                )}
              </div>
            </CardHeader>
          </Card>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Left Pane */}
          <div className="space-y-4">
            {leftPane}
          </div>

          {/* Right Pane */}
          <div className="space-y-4">
            {rightPane}
          </div>
        </div>

        {/* Summary Section */}
        {summary && (
          <div className="mb-8">
            {summary}
          </div>
        )}

        {/* Additional Content */}
        {children}
      </div>
    </div>
  );
}
