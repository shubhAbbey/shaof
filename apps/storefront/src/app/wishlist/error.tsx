'use client';

import React from 'react';
import { RouteErrorView } from '../../components/ui/route-error-view';

export default function WishlistError({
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
      logScope="Wishlist"
      title="Unable to load saved wishlist"
      message="We ran into a temporary issue loading your wishlist items. Please try again."
      actionHref="/products"
      actionText="Browse Catalog"
    />
  );
}
