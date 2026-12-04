'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Package,
  Truck,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Banknote,
  ShoppingBag,
  MapPin,
  Clock,
  AlertCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { Container } from '../../../components/ui/container';
import { Button } from '../../../components/ui/button';
import { AteevraLoader } from '../../../components/ui/ateevra-loader';
import { CmsSupportCard } from '../../../components/checkout/cms-support-card';
import { formatINR } from '../../../lib/utils';
import type { OrderDto } from '@ecom/types';

export type PaymentResultState =
  | 'verifying'
  | 'success'
  | 'pending'
  | 'cancelled'
  | 'failed';

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get('orderId') || '';
  const methodHint = searchParams.get('method') || '';
  const statusHint = (searchParams.get('status') || '').toLowerCase();

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(orderId));
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [retryNotice, setRetryNotice] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const isRetryingRef = useRef<boolean>(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) {
      setIsLoading(false);
      setFetchError('No order reference was provided in this link.');
      return;
    }

    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await fetch(`/api/account/orders/${encodeURIComponent(orderId)}`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.order) {
        setOrder(data.order);
      } else {
        setOrder(null);
        setFetchError(
          data.message || 'Unable to verify order details with the server.'
        );
      }
    } catch {
      setFetchError('Unable to reach the server to verify payment status.');
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  // Authoritative backend payment/order state derivation (never trust URL callback alone)
  const paymentStatus = order?.paymentStatus;
  const orderStatus = order?.status;
  const isPaid =
    paymentStatus === 'captured' || paymentStatus === 'partially_captured';
  const isCod = paymentStatus === 'awaiting';
  const isCanceled =
    orderStatus === 'canceled' || paymentStatus === 'canceled';
  const isPendingBackend =
    !isPaid &&
    !isCod &&
    !isCanceled &&
    (paymentStatus === 'authorized' ||
      paymentStatus === 'partially_authorized' ||
      paymentStatus === 'not_paid' ||
      paymentStatus === 'requires_action');

  let resultState: PaymentResultState;
  if (isLoading) {
    resultState = 'verifying';
  } else if (!order || fetchError) {
    if (statusHint === 'cancelled') resultState = 'cancelled';
    else if (statusHint === 'pending') resultState = 'pending';
    else resultState = 'failed';
  } else if (isPaid || isCod) {
    resultState = 'success';
  } else if (isCanceled || statusHint === 'cancelled') {
    resultState = 'cancelled';
  } else if (statusHint === 'failed') {
    resultState = 'failed';
  } else if (isPendingBackend || statusHint === 'pending') {
    resultState = 'pending';
  } else {
    resultState = 'failed';
  }

  const canRetryPayment = Boolean(
    order &&
      !isPaid &&
      !isCod &&
      !isCanceled &&
      order.status !== 'completed'
  );

  async function handleRetryPayment() {
    if (!order || !canRetryPayment || isRetryingRef.current || isRetrying) return;
    isRetryingRef.current = true;
    setIsRetrying(true);
    setRetryError(null);
    setRetryNotice(null);

    try {
      const res = await fetch(
        `/api/account/orders/${encodeURIComponent(order.id)}/retry-payment`,
        { method: 'POST' }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Payment retry is not permitted.');
      }

      const rzpOrder = data.razorpayOrder;
      const isPlaceholderKey =
        !rzpOrder?.keyId ||
        rzpOrder.keyId === 'rzp_test_placeholder' ||
        rzpOrder.keyId.includes('placeholder');

      if (
        rzpOrder &&
        typeof window !== 'undefined' &&
        (window as any).Razorpay &&
        !isPlaceholderKey
      ) {
        const rzp = new (window as any).Razorpay({
          key: rzpOrder.keyId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency || 'INR',
          name: 'ATEEVRA',
          description: `Retry payment for Order #${order.displayId || order.id}`,
          order_id: rzpOrder.id,
          prefill: {
            name: order.shippingAddress?.fullName || '',
            contact: order.shippingAddress?.mobile || '',
            email: order.email || '',
          },
          theme: { color: '#881337' },
          handler: async (response: any) => {
            try {
              await fetch('/api/checkout/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id || rzpOrder.id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
            } finally {
              await loadOrder();
              isRetryingRef.current = false;
              setIsRetrying(false);
            }
          },
          modal: {
            ondismiss: () => {
              setRetryNotice('Payment window closed before completion. Refresh status or retry when ready.');
              isRetryingRef.current = false;
              setIsRetrying(false);
            },
          },
        });
        rzp.on('payment.failed', (resp: any) => {
          setRetryError(resp?.error?.description || 'Payment failed at gateway.');
          isRetryingRef.current = false;
          setIsRetrying(false);
        });
        rzp.open();
      } else {
        setRetryNotice(
          data.message ||
            'Payment retry session created. Complete verification or refresh status from your order page.'
        );
        await loadOrder();
        isRetryingRef.current = false;
        setIsRetrying(false);
      }
    } catch (err: any) {
      setRetryError(err.message || 'Unable to initiate payment retry.');
      isRetryingRef.current = false;
      setIsRetrying(false);
    }
  }

  const displayOrderNumber = order
    ? order.displayId
      ? `#${order.displayId}`
      : order.id
    : orderId || 'Unavailable';

  const formattedDate = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  const paymentStatusBadge = (() => {
    if (!order) {
      return {
        label: resultState === 'cancelled' ? 'Cancelled' : resultState === 'pending' ? 'Pending Verification' : 'Unverified',
        cls: resultState === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800',
      };
    }
    if (isPaid) {
      return { label: 'Captured / Paid', cls: 'bg-emerald-100 text-emerald-800' };
    }
    if (isCod) {
      return { label: 'Cash on Delivery (Awaiting Payment)', cls: 'bg-amber-100 text-amber-800' };
    }
    if (isCanceled) {
      return { label: 'Cancelled', cls: 'bg-gray-200 text-gray-800' };
    }
    return {
      label: (order.paymentStatus || 'pending').replace(/_/g, ' '),
      cls: 'bg-amber-100 text-amber-800 capitalize',
    };
  })();

  return (
    <div className="min-h-[80vh] py-10 sm:py-16 bg-gray-50/50">
      <Container size="md">
        <div
          data-testid={`payment-result-state-${resultState}`}
          className="bg-white rounded-lg p-6 sm:p-10 shadow-xs border border-gray-100 space-y-6 max-w-xl mx-auto"
        >
          {/* State 1: Verifying Payment / Fetching Authoritative Order State */}
          {resultState === 'verifying' && (
            <div className="py-10 text-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-brand-50 flex items-center justify-center mx-auto border border-brand-100">
                <AteevraLoader size="md" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Verifying Payment Status
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                  Confirming your payment and order details directly with ATEEVRA servers...
                </p>
              </div>
            </div>
          )}

          {/* States 2-5: Authoritative Server Result Header */}
          {resultState !== 'verifying' && (
            <>
              <div className="text-center space-y-3">
                {resultState === 'success' && (
                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-xs border border-emerald-100">
                    <CheckCircle2 className="h-8 w-8 sm:h-10 sm:w-10 stroke-[2]" />
                  </div>
                )}
                {resultState === 'pending' && (
                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto shadow-xs border border-amber-100">
                    <Clock className="h-8 w-8 sm:h-10 sm:w-10 stroke-[2]" />
                  </div>
                )}
                {resultState === 'cancelled' && (
                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center mx-auto shadow-xs border border-gray-200">
                    <XCircle className="h-8 w-8 sm:h-10 sm:w-10 stroke-[2]" />
                  </div>
                )}
                {resultState === 'failed' && (
                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto shadow-xs border border-red-100">
                    <AlertCircle className="h-8 w-8 sm:h-10 sm:w-10 stroke-[2]" />
                  </div>
                )}

                <div className="space-y-1">
                  <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                    {resultState === 'success' && (isCod ? 'Order Placed (Cash on Delivery)' : 'Order Confirmed')}
                    {resultState === 'pending' && 'Payment Pending Verification'}
                    {resultState === 'cancelled' && 'Payment Cancelled'}
                    {resultState === 'failed' && 'Payment Could Not Be Verified'}
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                    {resultState === 'success' &&
                      'Your order details have been confirmed by our server and queued for fulfillment.'}
                    {resultState === 'pending' &&
                      'Your bank or payment provider has not yet confirmed final settlement. Refresh status shortly or review your order.'}
                    {resultState === 'cancelled' &&
                      'This payment or order was cancelled before completion.'}
                    {resultState === 'failed' &&
                      (fetchError ||
                        'We could not confirm a successful payment for this order reference.')}
                  </p>
                </div>
              </div>

              {(retryError || retryNotice) && (
                <div
                  role="alert"
                  className={`rounded-lg border p-3.5 text-xs flex items-start gap-2.5 ${
                    retryError
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{retryError || retryNotice}</span>
                </div>
              )}

              {/* Authoritative Backend Order Summary Card (only real server values, never fabricated) */}
              {order && (
                <div className="bg-gray-50/80 rounded-lg p-5 border border-gray-100 space-y-3 text-xs sm:text-sm">
                  <div className="flex justify-between items-center pb-2.5 border-b border-gray-200/60">
                    <span className="font-semibold text-gray-500">Order Reference:</span>
                    <span data-testid="confirmed-order-id" className="font-mono font-bold text-gray-900">
                      {displayOrderNumber}
                    </span>
                  </div>

                  {formattedDate && (
                    <div className="flex justify-between items-center pb-2.5 border-b border-gray-200/60">
                      <span className="font-semibold text-gray-500">Order Date:</span>
                      <span className="font-semibold text-gray-900">{formattedDate}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pb-2.5 border-b border-gray-200/60">
                    <span className="font-semibold text-gray-500">Payment Method:</span>
                    <div className="flex items-center gap-1.5 font-bold">
                      {isCod || methodHint === 'cod' ? (
                        <>
                          <Banknote className="h-4 w-4 text-amber-700" />
                          <span className="text-amber-800">Cash on Delivery</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4 text-semantic-primary" />
                          <span className="text-gray-900">Online Payment (Razorpay)</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between items-center pb-2.5 border-b border-gray-200/60">
                    <span className="font-semibold text-gray-500">Payment Status:</span>
                    <span
                      data-testid="confirmed-payment-status"
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${paymentStatusBadge.cls}`}
                    >
                      {paymentStatusBadge.label}
                    </span>
                  </div>

                  {order.summary && (
                    <div className="flex justify-between items-center pb-2.5 border-b border-gray-200/60">
                      <span className="font-semibold text-gray-500">Total Amount:</span>
                      <span className="font-black text-semantic-primary text-base">
                        {formatINR(order.summary.total)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-500">Fulfillment Status:</span>
                    <span className="font-bold text-gray-800 capitalize">
                      {(order.fulfillmentStatus || 'pending').replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              )}

              {/* Authoritative Order Line Items */}
              {order?.items && order.items.length > 0 && (
                <div className="bg-white rounded-lg border border-gray-100 p-4 space-y-3 text-xs">
                  <h2 className="font-bold text-gray-900 uppercase tracking-wider text-[11px]">
                    Order Items ({order.items.length})
                  </h2>
                  <div className="divide-y divide-gray-100 space-y-2.5">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 pt-2.5 first:pt-0">
                        <div className="relative h-12 w-10 rounded-lg bg-gray-50 overflow-hidden border border-gray-100 shrink-0">
                          {item.thumbnail ? (
                            <Image
                              src={item.thumbnail}
                              alt={item.title}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-gray-400">
                              <Package className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-gray-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-gray-500">
                            Qty: {item.quantity}
                            {item.variantTitle ? ` • ${item.variantTitle}` : ''}
                          </p>
                        </div>
                        <span className="font-bold text-gray-900 shrink-0">
                          {formatINR(item.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery Address Snapshot */}
              {order?.shippingAddress && (
                <div className="bg-white p-4 rounded-lg border border-gray-100 space-y-1.5 text-xs text-left">
                  <div className="flex items-center gap-1.5 font-bold text-gray-900">
                    <MapPin className="h-3.5 w-3.5 text-semantic-primary" />
                    <span>Delivery Address</span>
                  </div>
                  <p className="text-gray-700 font-medium">
                    {order.shippingAddress.fullName} • {order.shippingAddress.mobile}
                  </p>
                  <p className="text-gray-500">
                    {order.shippingAddress.addressLine1}, {order.shippingAddress.city},{' '}
                    {order.shippingAddress.state} - {order.shippingAddress.pincode}
                  </p>
                </div>
              )}

              {/* Value Props on Confirmed Order */}
              {resultState === 'success' && order?.shippingMethods && order.shippingMethods.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  <div className="bg-white p-3 rounded-lg border border-gray-100 flex items-center gap-2.5">
                    <Truck className="h-4 w-4 text-semantic-primary shrink-0" />
                    <div className="text-[11px]">
                      <p className="font-bold text-gray-900">
                        {order.shippingMethods[0].name}
                      </p>
                      <p className="text-gray-500">
                        {order.shippingMethods[0].amount > 0
                          ? formatINR(order.shippingMethods[0].amount)
                          : 'Free Delivery'}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-gray-100 flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-semantic-primary shrink-0" />
                    <div className="text-[11px]">
                      <p className="font-bold text-gray-900">Order Tracking</p>
                      <p className="text-gray-500">Live updates in My Orders</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action CTAs */}
              <div className="pt-2 space-y-2.5">
                {resultState === 'pending' && (
                  <Button
                    variant="outline"
                    size="lg"
                    data-testid="payment-refresh-status-btn"
                    onClick={loadOrder}
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    className="w-full font-bold rounded-lg border-semantic-primary text-semantic-primary"
                  >
                    Refresh Payment Status
                  </Button>
                )}

                {(resultState === 'pending' || resultState === 'failed' || resultState === 'cancelled') &&
                  canRetryPayment && (
                    <Button
                      variant="primary"
                      size="lg"
                      data-testid="payment-result-retry-btn"
                      onClick={handleRetryPayment}
                      disabled={isRetrying}
                      leftIcon={
                        isRetrying ? (
                          <AteevraLoader size="xs" variant="white" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )
                      }
                      className="w-full font-bold shadow-md rounded-lg"
                    >
                      {isRetrying ? 'Starting Retry...' : 'Retry Payment'}
                    </Button>
                  )}

                {order && (
                  <Button
                    variant={resultState === 'success' ? 'primary' : 'outline'}
                    size="lg"
                    data-testid="payment-view-order-btn"
                    onClick={() =>
                      router.push(`/account/orders/${encodeURIComponent(order.id)}`)
                    }
                    className="w-full font-bold shadow-sm rounded-lg"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    View Order Details
                  </Button>
                )}

                {!order && (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => router.push('/checkout')}
                    className="w-full font-bold shadow-md rounded-lg"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Return to Checkout
                  </Button>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => router.push('/account/orders')}
                    leftIcon={<Package className="h-4 w-4" />}
                    className="w-full text-xs font-bold rounded-lg"
                  >
                    My Orders
                  </Button>

                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => router.push('/')}
                    leftIcon={<ShoppingBag className="h-4 w-4" />}
                    className="w-full text-xs font-bold rounded-lg"
                  >
                    Continue Shopping
                  </Button>
                </div>
              </div>

              {/* Approved CMS Customer Support / Help Entry */}
              <CmsSupportCard />
            </>
          )}
        </div>
      </Container>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] py-16 flex items-center justify-center bg-gray-50/50">
          <AteevraLoader size="lg" />
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
