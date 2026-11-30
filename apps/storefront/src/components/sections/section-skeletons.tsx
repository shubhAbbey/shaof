import React from 'react';
import { Container } from '../ui/container';
import { PackageOpen } from 'lucide-react';

export const CategoryRailSkeleton: React.FC = () => {
  return (
    <div className="w-full py-6 sm:py-8 bg-white border-b border-gray-100 animate-pulse">
      <Container size="xl">
        <div className="mx-auto mb-6 h-6 w-48 rounded bg-gray-200" />
        <div className="flex items-center justify-center gap-6 overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 shrink-0">
              <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gray-200" />
              <div className="h-3 w-16 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
};

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="w-full py-8 sm:py-12 bg-white animate-pulse">
      <Container size="xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-4 w-28 rounded bg-gray-200" />
            <div className="h-6 w-48 rounded bg-gray-200" />
          </div>
          <div className="h-4 w-16 rounded bg-gray-200" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
          {[...Array(count)].map((_, i) => (
            <div key={i} className="rounded-xl border border-gray-200 bg-white overflow-hidden p-3 space-y-3">
              <div className="aspect-[3/4] w-full rounded-lg bg-gray-200" />
              <div className="h-3 w-20 rounded bg-gray-200" />
              <div className="h-4 w-full rounded bg-gray-200" />
              <div className="h-4 w-24 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
};

export const SaleBannerSkeleton: React.FC = () => {
  return (
    <div className="w-full py-6 sm:py-8 animate-pulse">
      <Container size="xl">
        <div className="h-48 w-full rounded-2xl bg-gray-200" />
      </Container>
    </div>
  );
};

export interface ProductEmptyStateProps {
  title?: string;
  message?: string;
}

export const ProductEmptyState: React.FC<ProductEmptyStateProps> = ({
  title = 'No products found',
  message = 'New styles are being added regularly. Please check back soon or browse our other categories.',
}) => {
  return (
    <div className="w-full py-12 flex flex-col items-center justify-center text-center p-6 rounded-2xl bg-gray-50 border border-dashed border-gray-200">
      <div className="h-12 w-12 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 mb-3">
        <PackageOpen className="h-6 w-6" />
      </div>
      <h3 className="text-sm sm:text-base font-bold text-gray-900">{title}</h3>
      <p className="mt-1 text-xs sm:text-sm text-gray-500 max-w-md">{message}</p>
    </div>
  );
};
