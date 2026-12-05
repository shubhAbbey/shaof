'use client';

import React from 'react';
import { RouteErrorView } from '../../components/ui/route-error-view';

export default function SaleError({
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
      logScope="Sale"
      title="Unable to load sale showcase"
      message="We couldn't load the active sale deals right now. Please try again."
    />
  );
}
