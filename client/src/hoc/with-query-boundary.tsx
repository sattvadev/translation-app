import React, { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LoadingState } from '@/components/common/loading-state'
import { ErrorState } from '@/components/common/error-state'

interface WithQueryBoundaryProps {
  children: ReactNode
  queryKey: any[]
  queryFn: () => Promise<any>
  enabled?: boolean
  fallback?: ReactNode
  errorFallback?: ReactNode
}

export function withQueryBoundary<P extends object>(
  Component: React.ComponentType<P>,
  queryConfig: {
    queryKey: any[]
    queryFn: () => Promise<any>
    enabled?: boolean
  }
) {
  const WrappedComponent = (props: P) => {
    const { data, isLoading, error, refetch } = useQuery({
      queryKey: queryConfig.queryKey,
      queryFn: queryConfig.queryFn,
      enabled: queryConfig.enabled,
    })

    if (isLoading) {
      return <LoadingState />
    }

    if (error) {
      return (
        <ErrorState
          onRetry={() => refetch()}
        />
      )
    }

    return <Component {...props} />
  }

  WrappedComponent.displayName = `withQueryBoundary(${Component.displayName || Component.name})`

  return WrappedComponent
}
