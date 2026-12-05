'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  retryable?: boolean;
  onRetry?: () => void;
  isRetrying?: boolean;
  errorCode?: string;
  actionText?: string;
  actionHref?: string;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'We encountered an unexpected error while loading this content. Please try again.',
  retryable = true,
  onRetry,
  isRetrying = false,
  errorCode,
  actionText,
  actionHref,
  className,
}) => {
  const canRetry = retryable && Boolean(onRetry);

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={cn(
        'flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-red-200 bg-red-50/50 my-6',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-700 mb-4">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      <p className="mt-1.5 text-sm text-gray-600 max-w-md">{message}</p>
      {errorCode && (
        <p className="mt-2 text-xs font-mono text-gray-500">Reference: {errorCode}</p>
      )}
      {!retryable && !actionHref && (
        <p className="mt-2 text-xs font-medium text-gray-600">
          This request cannot be retried automatically. Please return to the storefront or try a different item.
        </p>
      )}
      {(canRetry || (actionText && actionHref)) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {canRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              isLoading={isRetrying}
              disabled={isRetrying}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Try Again
            </Button>
          )}
          {actionText && actionHref && (
            <Link
              href={actionHref}
              className="inline-flex h-9 items-center justify-center rounded-md bg-brand-900 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
            >
              {actionText}
            </Link>
          )}
        </div>
      )}
    </div>
  );
};
ErrorState.displayName = 'ErrorState';
