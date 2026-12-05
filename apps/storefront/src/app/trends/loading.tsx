import React from 'react';
import { Container, PLPSkeleton } from '../../components/ui';

export default function TrendsLoading() {
  return (
    <main className="min-h-screen bg-white">
      <Container size="xl">
        <PLPSkeleton count={8} />
      </Container>
    </main>
  );
}
