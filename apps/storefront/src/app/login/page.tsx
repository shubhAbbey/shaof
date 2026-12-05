'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { sanitizeRedirectPath } from '@ecom/types';
import { LoginForm } from '../../components/auth/login-form';
import { Container } from '../../components/ui/container';
import { AteevraLoader } from '../../components/ui/ateevra-loader';

function LoginContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawRedirect = searchParams.get('redirect');
  const redirect = rawRedirect ? sanitizeRedirectPath(rawRedirect, '/') : '/';

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-10 sm:py-12 bg-gray-50/40">
      <Container size="sm" className="w-full">
        <div className="max-w-md w-full mx-auto bg-white p-5 sm:p-8 rounded-lg shadow-xs border border-gray-200 min-w-0">
          <LoginForm
            redirectUrl={redirect}
            onSuccess={() => router.push(redirect)}
            onSwitchToRegister={(mobile) =>
              router.push(
                `/register${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}${mobile ? `${redirect !== '/' ? '&' : '?'}mobile=${encodeURIComponent(mobile)}` : ''}`
              )
            }
          />
        </div>
      </Container>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <AteevraLoader size="lg" variant="customer" text="Loading..." subtext="Connecting to Ateevra" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
