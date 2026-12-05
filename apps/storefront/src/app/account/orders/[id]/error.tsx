'use client';

import React from 'react';
import { RouteErrorView } from '../../../../components/ui/route-error-view';

export default function OrderDetailError({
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
      logScope="Order Detail"
      title="Unable to load order details"
      message="We encountered an error loading this order's tracking and invoice details."
      actionHref="/account/orders"
      actionText="All Orders"
    />
  );
}
