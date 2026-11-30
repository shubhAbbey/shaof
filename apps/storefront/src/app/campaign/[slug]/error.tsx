'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Container } from '../../../components/ui/container';
import { Button } from '../../../components/ui/button';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

export default function CampaignError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Campaign Page runtime error:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] bg-white flex items-center justify-center py-16">
      <Container size="md" className="text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          Unable to Load Campaign
        </h1>
        <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto">
          We encountered an unexpected error while loading this campaign page. You can try refreshing
          the page or return to our homepage.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button onClick={() => reset()} variant="secondary" size="sm" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </Button>
          <Link
            href="/"
            className="inline-flex items-center justify-center font-medium bg-brand-900 text-white hover:bg-brand-950 h-8 px-3 text-xs rounded-md gap-1.5 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </Container>
    </div>
  );
}
