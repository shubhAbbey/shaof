import React from 'react';
import Link from 'next/link';
import { PackageOpen } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  actionHref?: string;
  secondaryActionText?: string;
  onSecondaryAction?: () => void;
  secondaryActionHref?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionText,
  onAction,
  actionHref,
  secondaryActionText,
  onSecondaryAction,
  secondaryActionHref,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 my-6',
        className
      )}
      role="region"
      aria-label={title}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-900 mb-4">
        {icon || <PackageOpen className="h-7 w-7" />}
      </div>
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      {description && (
        <p className="mt-1.5 text-sm text-gray-500 max-w-sm">{description}</p>
      )}
      {((actionText && (onAction || actionHref)) ||
        (secondaryActionText && (onSecondaryAction || secondaryActionHref))) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {actionText &&
            (actionHref ? (
              <Link
                href={actionHref}
                className="inline-flex h-9 items-center justify-center rounded-md bg-brand-900 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
              >
                {actionText}
              </Link>
            ) : (
              onAction && (
                <Button variant="primary" size="sm" onClick={onAction}>
                  {actionText}
                </Button>
              )
            ))}
          {secondaryActionText &&
            (secondaryActionHref ? (
              <Link
                href={secondaryActionHref}
                className="inline-flex h-9 items-center justify-center rounded-md border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
              >
                {secondaryActionText}
              </Link>
            ) : (
              onSecondaryAction && (
                <Button variant="outline" size="sm" onClick={onSecondaryAction}>
                  {secondaryActionText}
                </Button>
              )
            ))}
        </div>
      )}
    </div>
  );
};
EmptyState.displayName = 'EmptyState';
