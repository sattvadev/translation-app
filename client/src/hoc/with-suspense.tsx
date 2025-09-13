import React, { Suspense, ReactNode } from 'react';

import { LoadingState } from '@/components/common/loading-state';

interface WithSuspenseProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function withSuspense<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode
) {
  const WrappedComponent = (props: P) => (
    <Suspense fallback={fallback || <LoadingState />}>
      <Component {...props} />
    </Suspense>
  );

  WrappedComponent.displayName = `withSuspense(${Component.displayName || Component.name})`;

  return WrappedComponent;
}
