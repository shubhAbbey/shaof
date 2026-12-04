'use client';

import React from 'react';
import { useCart } from '../../context/cart-context';
import { formatINR, cn } from '../../lib/utils';
import { Truck, Check, AlertCircle, RefreshCw } from 'lucide-react';

export interface ShippingSelectorProps {
  className?: string;
  /** When true, omits the outer card chrome and header for embedded checkout steps. */
  embedded?: boolean;
}

export const ShippingSelector: React.FC<ShippingSelectorProps> = ({
  className,
  embedded = false,
}) => {
  const {
    cart,
    shippingOptions,
    selectedShippingOptionId,
    isLoadingShipping,
    shippingError,
    setShippingMethod,
    fetchShippingOptions,
    clearShippingError,
    isMutating,
  } = useCart();

  const hasAddress = Boolean(cart?.shippingAddress);

  const refreshControl = hasAddress && (
    <button
      type="button"
      onClick={() => fetchShippingOptions()}
      disabled={isLoadingShipping || isMutating}
      className="text-xs text-semantic-primary hover:text-brand-900 font-semibold flex items-center space-x-1 disabled:opacity-50"
      title="Refresh delivery rates"
    >
      <RefreshCw className={cn('w-3.5 h-3.5', isLoadingShipping && 'animate-spin')} />
      <span>Refresh rates</span>
    </button>
  );

  const body = (
    <>
      {embedded && hasAddress && (
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-gray-500">Select your preferred shipping option</p>
          {refreshControl}
        </div>
      )}

      {shippingError && (
        <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between text-xs text-red-700">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
            <span>{shippingError}</span>
          </div>
          <button
            type="button"
            onClick={clearShippingError}
            className="text-red-500 hover:text-red-700 font-bold ml-2"
            aria-label="Dismiss shipping error"
          >
            ✕
          </button>
        </div>
      )}

      {!hasAddress ? (
        <div className="p-4 bg-gray-50 rounded-lg border border-dashed border-gray-200 text-center">
          <p className="text-xs text-gray-600 font-medium">
            Please select or add a delivery address above to view eligible shipping options.
          </p>
        </div>
      ) : isLoadingShipping ? (
        <div className="space-y-3" aria-label="Loading delivery options">
          <div className="h-16 bg-gray-100 rounded-lg animate-pulse" />
          <div className="h-16 bg-gray-100 rounded-lg animate-pulse" />
        </div>
      ) : shippingOptions.length === 0 ? (
        <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 text-center space-y-2">
          <p className="text-xs text-amber-800 font-medium">
            No shipping options available for this delivery address. Please verify your pincode or select another address.
          </p>
          <button
            type="button"
            onClick={() => fetchShippingOptions()}
            disabled={isLoadingShipping || isMutating}
            className="text-xs font-bold text-amber-900 underline hover:no-underline"
          >
            Retry Rate Check
          </button>
        </div>
      ) : (
        <div className="space-y-3" role="radiogroup" aria-label="Delivery options">
          {shippingOptions.map((option) => {
            const isSelected = selectedShippingOptionId === option.id;
            const isDisabled = Boolean(option.insufficientInventory) || isMutating;

            return (
              <label
                key={option.id}
                data-testid={`shipping-option-${option.id}`}
                onClick={() => {
                  if (!isDisabled && !isSelected) {
                    setShippingMethod(option.id);
                  }
                }}
                className={cn(
                  'flex items-center justify-between p-4 rounded-lg border transition-all cursor-pointer select-none',
                  isSelected
                    ? 'border-semantic-primary bg-brand-50/40 ring-1 ring-semantic-primary shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50/50',
                  isDisabled && 'opacity-60 cursor-not-allowed bg-gray-50 hover:bg-gray-50 border-gray-200'
                )}
              >
                <div className="flex items-center space-x-3.5">
                  <div
                    className={cn(
                      'w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0',
                      isSelected
                        ? 'border-semantic-primary bg-semantic-primary text-white'
                        : 'border-gray-300 bg-white'
                    )}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>

                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-semibold text-gray-900">{option.name}</span>
                      {option.isTaxInclusive && (
                        <span className="text-[10px] bg-gray-100 text-gray-600 font-medium px-1.5 py-0.5 rounded">
                          Tax Incl.
                        </span>
                      )}
                    </div>
                    {option.insufficientInventory ? (
                      <p className="text-xs text-red-600 font-medium mt-0.5">
                        Item unavailable for delivery from this location
                      </p>
                    ) : (
                      <p className="text-xs text-gray-500 mt-0.5">
                        Provider standard delivery
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2">
                  <span
                    className={cn(
                      'text-sm font-bold',
                      option.amount === 0 ? 'text-emerald-600' : 'text-gray-900'
                    )}
                  >
                    {option.amount === 0 ? 'FREE' : formatINR(option.amount)}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      )}
    </>
  );

  if (embedded) {
    return <div className={cn('w-full', className)}>{body}</div>;
  }

  return (
    <div className={cn('bg-white rounded-lg border border-gray-100 p-6 shadow-sm', className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-brand-50 text-semantic-primary rounded-lg">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">Delivery Method</h3>
            <p className="text-xs text-gray-500">Select your preferred shipping option</p>
          </div>
        </div>

        {refreshControl}
      </div>

      {body}
    </div>
  );
};
