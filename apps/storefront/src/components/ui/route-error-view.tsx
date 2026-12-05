'use client';

import React, { useEffect } from 'react';
import { Container } from './container';
import { ErrorState } from './error-state';

export interface RouteErrorViewProps {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  message?: string;
  retryable?: boolean;
  actionText?: string;
  actionHref?: string;
  logScope?: string;
}

/**
 * Shared route-level Error Boundary presentation used across consumer storefront segments.
 */
export const RouteErrorView: React.FC<RouteErrorViewProps> = ({
  error,
  reset,
  title = 'Something went wrong',
  message = 'We encountered a temporary problem loading this view. Please try again.',
  retryable = true,
  actionText = 'Back to Storefront',
  actionHref = '/',
  logScope = 'Storefront',
}) => {
  useEffect(() => {
    console.error(`[${logScope} Error Boundary]:`, error);
  }, [error, logScope]);

  return (
    <main className="min-h-[70vh] flex items-center justify-center bg-white py-12">
      <Container size="md">
        <ErrorState
          title={title}
          message={message}
          retryable={retryable}
          onRetry={retryable ? () => reset() : undefined}
          errorCode={error?.digest}
          actionText={actionText}
          actionHref={actionHref}
        />
      </Container>
    </main>
  );
};
