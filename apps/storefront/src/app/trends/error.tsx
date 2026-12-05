'use client';

import React from 'react';
import { RouteErrorView } from '../../components/ui/route-error-view';

export default function TrendsError({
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
      logScope="Trends"
      title="Unable to load trending styles"
      message="We couldn't load the trending catalog right now. Please try again."
    />
  );
}
