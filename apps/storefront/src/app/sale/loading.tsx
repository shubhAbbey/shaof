import React from 'react';
import { Container, CMSSkeleton } from '../../components/ui';

export default function SaleLoading() {
  return (
    <main className="min-h-screen bg-white">
      <Container size="xl">
        <CMSSkeleton />
      </Container>
    </main>
  );
}
