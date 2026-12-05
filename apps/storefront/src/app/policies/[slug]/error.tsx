'use client';

import React from 'react';
import { RouteErrorView } from '../../../components/ui/route-error-view';

export default function PolicyError({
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
      logScope="Policies"
      title="Unable to load policy document"
      message="We couldn't load this policy page right now. Please try again."
    />
  );
}
