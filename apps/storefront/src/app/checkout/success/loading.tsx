import React from 'react';
import { Container, AccountSkeleton } from '../../../components/ui';

export default function CheckoutSuccessLoading() {
  return (
    <main className="min-h-[75vh] bg-white">
      <Container size="md">
        <AccountSkeleton />
      </Container>
    </main>
  );
}
