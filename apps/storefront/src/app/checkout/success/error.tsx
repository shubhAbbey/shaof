'use client';

import React from 'react';
import { RouteErrorView } from '../../../components/ui/route-error-view';

export default function CheckoutSuccessError({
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
      logScope="Checkout Confirmation"
      title="Unable to load order confirmation"
      message="Your payment or order request may have succeeded. Check your order history or retry loading confirmation."
      actionHref="/account/orders"
      actionText="View My Orders"
    />
  );
}
