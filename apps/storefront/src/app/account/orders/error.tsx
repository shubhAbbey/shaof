'use client';

import React from 'react';
import { RouteErrorView } from '../../../components/ui/route-error-view';

export default function OrdersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorView
      error={error}
      reset={reset}
      logScope="Account Orders"
      title="Unable to load order history"
      message="We couldn't retrieve your orders right now. Please try again."
      actionHref="/account"
      actionText="Back to Account"
    />
  );
}
