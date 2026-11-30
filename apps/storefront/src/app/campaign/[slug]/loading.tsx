import React from 'react';
import { Container } from '../../../components/ui/container';
import { AteevraLoader } from '../../../components/ui/ateevra-loader';

export default function CampaignLoading() {
  return (
    <div className="min-h-screen bg-white">
      {/* Banner Skeleton */}
      <div className="w-full h-56 sm:h-64 bg-gray-100 animate-pulse" />
      <Container size="xl" className="py-8">
        <div className="flex flex-col items-center justify-center py-16">
          <AteevraLoader size="md" />
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Loading Campaign...
          </p>
        </div>
      </Container>
    </div>
  );
}
