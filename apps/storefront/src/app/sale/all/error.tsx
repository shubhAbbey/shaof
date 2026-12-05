'use client';

import React from 'react';
import { RouteErrorView } from '../../../components/ui/route-error-view';

export default function SaleAllError({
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
      logScope="Sale All"
      title="Unable to load flash deals"
      message="We couldn't retrieve the sale catalog right now. Please try again."
      actionHref="/sale"
      actionText="View Sale Overview"
    />
  );
}
