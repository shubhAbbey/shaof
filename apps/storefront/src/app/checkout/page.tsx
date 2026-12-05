'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  MapPin,
  CreditCard,
  Banknote,
  CheckCircle2,
  Check,
  AlertCircle,
  ShoppingBag,
  ArrowLeft,
  Lock,
  Plus,
  Smartphone,
  Landmark,
  Zap,
  Edit2,
  Clock,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Container } from '../../components/ui/container';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { AteevraLoader } from '../../components/ui/ateevra-loader';
import { CmsSupportCard } from '../../components/checkout/cms-support-card';
import { useCart } from '../../context/cart-context';
import { useAuth } from '../../context/auth-context';
import { useAddress } from '../../context/address-context';
import { useAnalytics } from '../../context/analytics-context';
import { ShippingSelector } from '../../components/cart';
import { formatINR } from '../../lib/utils';
import type { CheckoutPaymentMethodType } from '@ecom/types';

// Declare Razorpay window object type
declare global {
  interface Window {
    Razorpay?: any;
  }
}

export type OnlinePaymentSubMethod = 'upi' | 'card' | 'netbanking';
export type PaymentUiState =
  | 'idle'
  | 'initiating'
  | 'gateway_open'
  | 'verifying'
  | 'cancelled'
  | 'failed'
  | 'pending';

export default function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, customer, openLogin } = useAuth();
  const { selectedAddress, addresses, openAddressDrawer } = useAddress();
  const { cart, itemCount, subtotal, total, isLoading, refreshCart } = useCart();
  const { trackEvent } = useAnalytics();
  const beginCheckoutRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !cart?.id || !cart.items?.length) return;
    if (beginCheckoutRef.current === cart.id) return;
    beginCheckoutRef.current = cart.id;
    trackEvent('begin_checkout', {
      cartId: cart.id,
      eventIdempotencyKey: `begin_checkout:${cart.id}`,
      gaParams: {
        currency: 'INR',
        value: Number(cart.total || 0),
        items: cart.items.map((it) => ({
          item_id: it.productId || it.variantId,
          item_name: it.title,
          price: Number(it.unitPrice || 0),
          quantity: it.quantity,
        })),
      },
    });
  }, [isAuthenticated, cart, trackEvent]);

  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethodType>('razorpay');
  const [selectedSubMethod, setSelectedSubMethod] = useState<OnlinePaymentSubMethod | null>('upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentUiState, setPaymentUiState] = useState<PaymentUiState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [codAvailable, setCodAvailable] = useState<boolean | null>(null);
  const [methodsLoading, setMethodsLoading] = useState<boolean>(true);
  const lastSyncedAddrIdRef = useRef<string | null>(selectedAddress?.id ?? null);
  const isSubmittingRef = useRef<boolean>(false);

  // Fetch backend-confirmed available payment methods & COD availability for cart context
  useEffect(() => {
    if (!isAuthenticated || !cart?.id) {
      setMethodsLoading(false);
      return;
    }

    let isMounted = true;
    async function loadPaymentMethods() {
      setMethodsLoading(true);
      try {
        const res = await fetch('/api/checkout/methods', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.success) {
            const isCodOk = Boolean(data.codAvailable);
            setCodAvailable(isCodOk);
            if (!isCodOk) {
              setPaymentMethod((prev) => (prev === 'cod' ? 'razorpay' : prev));
              setSelectedSubMethod((prev) => prev || 'upi');
            }
          }
        }
      } catch {
        // Leave backend enforcement authoritative on submit
      } finally {
        if (isMounted) setMethodsLoading(false);
      }
    }

    loadPaymentMethods();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, cart?.id, cart?.total]);

  // Sync cart & recalculate shipping options once when the user switches address on checkout
  useEffect(() => {
    const nextAddrId = selectedAddress?.id ?? null;
    if (nextAddrId && nextAddrId !== lastSyncedAddrIdRef.current) {
      lastSyncedAddrIdRef.current = nextAddrId;
      refreshCart();
    } else if (!nextAddrId) {
      lastSyncedAddrIdRef.current = null;
    }
  }, [selectedAddress?.id, refreshCart]);

  // 1. Dynamically load Razorpay standard checkout SDK script
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (window.Razorpay) {
      setSdkReady(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setSdkReady(true);
    script.onerror = () => {
      console.warn('[Checkout] Failed to load Razorpay external script, will use fallback payment verification');
      setSdkReady(true);
    };
    document.body.appendChild(script);

    return () => {
      // Non-blocking cleanup
    };
  }, []);

  // 2. Authentication Protection
  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] py-16 flex items-center justify-center bg-gray-50/30">
        <Container size="sm">
          <div className="bg-white rounded-lg p-8 sm:p-12 shadow-xs border border-gray-100 text-center space-y-6 max-w-md mx-auto">
            <div className="h-20 w-20 rounded-lg bg-brand-50 text-semantic-primary flex items-center justify-center mx-auto">
              <Lock className="h-10 w-10" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">Protected Checkout</h1>
              <p className="text-sm text-gray-500">
                Please sign in to your account with OTP (sent to your mobile and registered email) to complete your purchase securely.
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={() => openLogin('/checkout')}
              className="w-full font-bold shadow-md rounded-lg"
            >
              Sign In to Continue Checkout
            </Button>
            <Link
              href="/cart"
              className="block text-xs font-semibold text-gray-500 hover:text-gray-900 mt-2"
            >
              &larr; Back to Shopping Bag
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  // 3. Loading State
  if (isLoading || !cart) {
    return (
      <div className="min-h-[75vh] py-12 bg-gray-50/30">
        <Container size="xl">
          <div className="space-y-6">
            <div className="h-8 w-48 bg-gray-200 animate-pulse rounded-lg" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-36 bg-white rounded-lg p-6 border border-gray-100 animate-pulse" />
                ))}
              </div>
              <div className="lg:col-span-4 h-72 bg-white rounded-lg p-6 border border-gray-100 animate-pulse" />
            </div>
          </div>
        </Container>
      </div>
    );
  }

  // 4. Empty Cart State
  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="min-h-[75vh] py-16 flex items-center justify-center bg-gray-50/30">
        <Container size="md">
          <div className="bg-white rounded-lg p-8 sm:p-12 shadow-xs border border-gray-100 text-center space-y-6 max-w-md mx-auto">
            <div className="h-20 w-20 rounded-full bg-brand-50 text-semantic-primary flex items-center justify-center mx-auto">
              <ShoppingBag className="h-10 w-10" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-gray-900">Your Bag is Empty</h1>
              <p className="text-sm text-gray-500">
                You do not have any items ready for checkout. Browse our collection to add styles.
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={() => router.push('/category/women')}
              className="w-full font-bold rounded-lg"
            >
              Explore Collection
            </Button>
          </div>
        </Container>
      </div>
    );
  }

  const isAddressValid = (addr: any) =>
    Boolean(
      addr &&
        addr.fullName &&
        addr.addressLine1 &&
        addr.city &&
        addr.state &&
        addr.pincode &&
        addr.mobile
    );

  const deliveryAddress =
    selectedAddress && isAddressValid(selectedAddress)
      ? selectedAddress
      : cart.shippingAddress && isAddressValid(cart.shippingAddress)
      ? cart.shippingAddress
      : null;
  const hasShippingMethod = cart.shippingMethods && cart.shippingMethods.length > 0;

  // 5. Checkout Submission Handlers (with synchronous duplicate-click prevention)
  const handleProceedToPayment = async () => {
    if (isSubmittingRef.current || isProcessing) {
      return;
    }

    setErrorMessage(null);

    // Prerequisite 1: Address check
    if (!deliveryAddress || !isAddressValid(deliveryAddress)) {
      setErrorMessage('Please select or add a delivery address to continue.');
      document.getElementById('checkout-address-step')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      openAddressDrawer(addresses.length > 0 ? 'list' : 'add');
      return;
    }

    // Prerequisite 2: Shipping Method check
    if (!hasShippingMethod) {
      setErrorMessage('Please select a shipping delivery method.');
      document.getElementById('checkout-shipping-step')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // Prerequisite 3: COD confirmation guard when backend disables COD
    if (paymentMethod === 'cod' && codAvailable === false) {
      setErrorMessage('Cash on Delivery is unavailable for this order. Please choose an online payment option.');
      setPaymentMethod('razorpay');
      setSelectedSubMethod('upi');
      return;
    }

    isSubmittingRef.current = true;
    setIsProcessing(true);
    setPaymentUiState('initiating');

    // Ensure delivery address is attached to cart before initiating payment
    if (
      deliveryAddress &&
      (!cart.shippingAddress ||
        !isAddressValid(cart.shippingAddress) ||
        cart.shippingAddress.id !== deliveryAddress.id)
    ) {
      try {
        await fetch('/api/cart/address', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(deliveryAddress),
        });
      } catch {
        // Non-blocking; initiate API also auto-attaches customer address
      }
    }

    try {
      trackEvent('add_shipping_info', {
        cartId: cart.id,
        gaParams: {
          currency: 'INR',
          value: Number(cart.total || 0),
          shipping_tier: cart.shippingMethods?.[0]?.name || 'standard',
        },
      });
      trackEvent('add_payment_info', {
        cartId: cart.id,
        gaParams: {
          currency: 'INR',
          value: Number(cart.total || 0),
          payment_type: paymentMethod,
        },
      });
      // Step A: Initiate Payment Session via BFF
      const initRes = await fetch('/api/checkout/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod }),
      });

      const initData = await initRes.json();

      if (!initRes.ok || !initData.success) {
        throw new Error(initData.message || initData.error || 'Failed to initiate checkout.');
      }

      // Step B1: Handle Cash on Delivery (COD)
      if (paymentMethod === 'cod') {
        setPaymentUiState('verifying');
        const codRes = await fetch('/api/checkout/complete-cod', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        const codData = await codRes.json();

        if (!codRes.ok || !codData.success) {
          throw new Error(codData.message || codData.error || 'Failed to place COD order.');
        }

        // Clean active cart state and navigate to authoritative result page
        await refreshCart();
        router.push(`/checkout/success?orderId=${encodeURIComponent(codData.orderId || codData.order?.id)}&method=cod`);
        return;
      }

      // Step B2: Handle Razorpay Online Payment
      if (paymentMethod === 'razorpay' && initData.razorpayOrder) {
        const rzpOrder = initData.razorpayOrder;
        const isPlaceholderKey =
          !rzpOrder.keyId ||
          rzpOrder.keyId === 'rzp_test_placeholder' ||
          rzpOrder.keyId.includes('placeholder');

        // If standard Razorpay modal is loaded AND real credentials configured
        if (typeof window !== 'undefined' && window.Razorpay && !isPlaceholderKey) {
          setPaymentUiState('gateway_open');
          const options = {
            key: rzpOrder.keyId,
            amount: rzpOrder.amount,
            currency: rzpOrder.currency || 'INR',
            name: 'ATEEVRA',
            description: `Order Checkout (${itemCount} items)`,
            order_id: rzpOrder.id,
            prefill: {
              name: deliveryAddress?.fullName || customer?.firstName || '',
              contact: deliveryAddress?.mobile || customer?.mobile || '',
              email: customer?.email || '',
              method: selectedSubMethod || undefined,
            },
            theme: {
              color: '#881337',
            },
            handler: async (response: any) => {
              setPaymentUiState('verifying');
              try {
                // Verify signature & payment status strictly on server before marking paid
                const verifyRes = await fetch('/api/checkout/verify', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    razorpay_order_id: response.razorpay_order_id || rzpOrder.id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                  }),
                });

                const verifyData = await verifyRes.json();

                if (!verifyRes.ok || !verifyData.success) {
                  throw new Error(verifyData.message || 'Payment verification failed.');
                }

                await refreshCart();
                router.push(`/checkout/success?orderId=${encodeURIComponent(verifyData.orderId || verifyData.order?.id)}&method=razorpay`);
              } catch (err: any) {
                setPaymentUiState('failed');
                setErrorMessage(err.message || 'Payment verification failed. Please retry or contact support.');
                setIsProcessing(false);
                isSubmittingRef.current = false;
              }
            },
            modal: {
              ondismiss: () => {
                setPaymentUiState('cancelled');
                setErrorMessage('Payment was cancelled before completion. Your shopping bag is safe — retry when ready.');
                setIsProcessing(false);
                isSubmittingRef.current = false;
              },
            },
          };

          const rzpInstance = new window.Razorpay(options);
          rzpInstance.on('payment.failed', (response: any) => {
            setPaymentUiState('failed');
            setErrorMessage(response.error?.description || 'Payment failed at gateway. Your bag is intact, please retry.');
            setIsProcessing(false);
            isSubmittingRef.current = false;
          });
          rzpInstance.open();
        } else {
          // Resilient sandbox/test mode verification via authoritative server endpoint
          setPaymentUiState('verifying');
          const mockPaymentId = `pay_mock_${Date.now()}`;

          const verifyRes = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: rzpOrder.id,
              razorpay_payment_id: mockPaymentId,
              razorpay_signature: 'test_signature_placeholder',
            }),
          });

          const verifyData = await verifyRes.json();

          if (!verifyRes.ok || !verifyData.success) {
            throw new Error(verifyData.message || 'Payment verification failed.');
          }

          await refreshCart();
          router.push(`/checkout/success?orderId=${encodeURIComponent(verifyData.orderId || verifyData.order?.id)}&method=razorpay`);
        }
      }
    } catch (err: any) {
      setPaymentUiState('failed');
      setErrorMessage(err.message || 'An unexpected error occurred during checkout.');
      setIsProcessing(false);
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="min-h-[80vh] py-8 sm:py-12 bg-gray-50/40">
      <Container size="xl" className="pb-28 lg:pb-0">
        <div className="space-y-6 sm:space-y-8">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 pb-5">
            <div className="flex items-center gap-3">
              <Link
                href="/cart"
                className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition-colors"
                aria-label="Back to Cart"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
                  Checkout
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  Confirm your address, shipping method and choose payment
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200/60">
              <ShieldCheck className="h-4 w-4" />
              <span>100% Secure Checkout</span>
            </div>
          </div>

          {/* 3-Step Checkout Progress Stepper (Panel 6 Alignment) */}
          <nav
            aria-label="Checkout progress"
            data-testid="checkout-progress-stepper"
            className="bg-white rounded-lg border border-gray-100 px-4 py-3.5 shadow-xs"
          >
            <ol className="flex items-center justify-between max-w-2xl mx-auto">
              {[
                {
                  id: 'checkout-address-step',
                  number: 1,
                  label: 'Address',
                  completed: Boolean(deliveryAddress),
                  active: !deliveryAddress,
                },
                {
                  id: 'checkout-shipping-step',
                  number: 2,
                  label: 'Delivery',
                  completed: Boolean(deliveryAddress && hasShippingMethod),
                  active: Boolean(deliveryAddress && !hasShippingMethod),
                },
                {
                  id: 'checkout-payment-step',
                  number: 3,
                  label: 'Payment',
                  completed: false,
                  active: Boolean(deliveryAddress && hasShippingMethod),
                },
              ].map((step, idx, arr) => {
                const isHighlighted = step.completed || step.active;
                return (
                  <React.Fragment key={step.id}>
                    <li className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          document.getElementById(step.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }
                        className="flex items-center gap-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-semantic-focus-ring rounded-lg px-1 py-0.5"
                      >
                        <span
                          className={`h-6 w-6 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
                            isHighlighted
                              ? 'bg-semantic-primary text-white'
                              : 'border border-gray-300 bg-white text-gray-500'
                          }`}
                        >
                          {step.completed ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : step.number}
                        </span>
                        <span
                          className={`text-xs sm:text-sm font-semibold transition-colors ${
                            isHighlighted ? 'text-gray-900' : 'text-gray-500'
                          }`}
                        >
                          {step.label}
                        </span>
                      </button>
                    </li>
                    {idx < arr.length - 1 && (
                      <div
                        aria-hidden="true"
                        className={`flex-1 h-0.5 mx-2 sm:mx-4 rounded-full transition-colors ${
                          step.completed ? 'bg-semantic-primary' : 'bg-gray-200'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </ol>
          </nav>

          {/* Error Banner */}
          {errorMessage && (
            <div role="alert" className="flex items-center gap-3 p-4 rounded-lg bg-red-50 text-red-800 border border-red-100 text-sm">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
              <span className="flex-1 font-medium">{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-xs font-bold uppercase tracking-wider text-red-700 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Main Checkout Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Checkout Steps (8 Cols) */}
            <div className="lg:col-span-8 space-y-6">
              {/* Step 1: Delivery Address */}
              <div
                id="checkout-address-step"
                data-testid="checkout-address-step"
                className="bg-white rounded-lg p-5 sm:p-6 shadow-xs border border-gray-100 space-y-4 scroll-mt-24"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-6 w-6 rounded-full bg-semantic-primary text-white text-xs font-bold flex items-center justify-center">
                      {deliveryAddress ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : '1'}
                    </span>
                    <h2 className="text-base font-bold text-gray-900">Delivery Address</h2>
                  </div>

                  {deliveryAddress && (
                    <Button
                      variant="outline"
                      size="sm"
                      data-testid="checkout-change-address-btn"
                      onClick={() => openAddressDrawer('list')}
                      className="text-xs font-bold text-semantic-primary border-gray-200 hover:bg-brand-50 rounded-lg"
                    >
                      Change
                    </Button>
                  )}
                </div>

                {deliveryAddress ? (
                  <div className="flex items-start gap-3 bg-gray-50/60 p-4 rounded-lg border border-gray-100">
                    <MapPin className="h-5 w-5 text-semantic-primary shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-gray-900">{deliveryAddress.fullName}</p>
                        {deliveryAddress.addressType && (
                          <Badge variant="secondary" size="sm" className="capitalize text-[10px] bg-gray-200/80">
                            {deliveryAddress.addressType}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-gray-600">
                        {deliveryAddress.addressLine1}
                        {deliveryAddress.addressLine2 ? `, ${deliveryAddress.addressLine2}` : ''}
                      </p>
                      <p className="text-xs text-gray-600">
                        {deliveryAddress.city}, {deliveryAddress.state} - {deliveryAddress.pincode}
                      </p>
                      <p className="text-xs text-gray-500 font-medium pt-0.5">Mobile: {deliveryAddress.mobile}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-lg bg-amber-50/60 border border-amber-200/70">
                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 text-amber-600 shrink-0" />
                      <p className="text-xs font-semibold text-amber-900">
                        No delivery address selected for this order.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      data-testid="checkout-select-address-btn"
                      onClick={() => openAddressDrawer(addresses.length > 0 ? 'list' : 'add')}
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      className="font-bold shrink-0 rounded-lg"
                    >
                      {addresses.length > 0 ? 'Select Address' : 'Add Address'}
                    </Button>
                  </div>
                )}
              </div>

              {/* Step 2: Shipping Method */}
              <div
                id="checkout-shipping-step"
                data-testid="checkout-shipping-step"
                className="bg-white rounded-lg p-5 sm:p-6 shadow-xs border border-gray-100 space-y-4 scroll-mt-24"
              >
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                  <span className="h-6 w-6 rounded-full bg-semantic-primary text-white text-xs font-bold flex items-center justify-center">
                    {deliveryAddress && hasShippingMethod ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : '2'}
                  </span>
                  <h2 className="text-base font-bold text-gray-900">Delivery Method</h2>
                </div>

                <ShippingSelector embedded />
              </div>

              {/* Step 3: Payment Method */}
              <div
                id="checkout-payment-step"
                data-testid="checkout-payment-step"
                className="bg-white rounded-lg p-5 sm:p-6 shadow-xs border border-gray-100 space-y-4 scroll-mt-24"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-6 w-6 rounded-full bg-semantic-primary text-white text-xs font-bold flex items-center justify-center">
                      3
                    </span>
                    <h2 className="text-base font-bold text-gray-900">Payment Option</h2>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60 flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    <span>Instant & Secure</span>
                  </span>
                </div>

                {/* Live Payment Handoff / Verification / Cancelled / Failed State Feedback */}
                {paymentUiState !== 'idle' && (
                  <div
                    role="status"
                    data-testid="checkout-payment-state-banner"
                    className={`rounded-lg border p-3.5 text-xs flex items-start gap-3 ${
                      paymentUiState === 'failed'
                        ? 'border-red-200 bg-red-50 text-red-900'
                        : paymentUiState === 'cancelled' || paymentUiState === 'pending'
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-brand-200 bg-brand-50/40 text-gray-900'
                    }`}
                  >
                    {paymentUiState === 'failed' ? (
                      <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    ) : paymentUiState === 'cancelled' || paymentUiState === 'pending' ? (
                      <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <AteevraLoader size="xs" className="shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 space-y-1">
                      <p className="font-bold">
                        {paymentUiState === 'initiating' && 'Preparing secure payment session...'}
                        {paymentUiState === 'gateway_open' && 'Payment Window Open'}
                        {paymentUiState === 'verifying' && 'Verifying Payment with Server...'}
                        {paymentUiState === 'cancelled' && 'Payment Cancelled'}
                        {paymentUiState === 'failed' && 'Payment Attempt Failed'}
                        {paymentUiState === 'pending' && 'Payment Verification Pending'}
                      </p>
                      <p className="text-[11px] opacity-90">
                        {paymentUiState === 'initiating' && 'Confirming order totals and stock before handing off to the payment gateway.'}
                        {paymentUiState === 'gateway_open' && 'Complete payment in the secure Razorpay window. Do not refresh or press Back.'}
                        {paymentUiState === 'verifying' && 'Waiting for trusted server confirmation before finalizing your order.'}
                        {(paymentUiState === 'cancelled' || paymentUiState === 'failed' || paymentUiState === 'pending') &&
                          (errorMessage || 'You can retry payment or select another payment option below.')}
                      </p>
                    </div>
                    {(paymentUiState === 'cancelled' || paymentUiState === 'failed') && !isProcessing && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="checkout-retry-payment-btn"
                        onClick={handleProceedToPayment}
                        leftIcon={<RefreshCw className="h-3 w-3" />}
                        className="shrink-0 text-xs font-bold border-current rounded-lg"
                      >
                        Retry
                      </Button>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  {/* Option 1: UPI (Google Pay, PhonePe, Paytm, QR) */}
                  <label
                    data-testid="payment-method-upi"
                    className={`flex items-start gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                      paymentMethod === 'razorpay' && selectedSubMethod === 'upi'
                        ? 'border-semantic-primary bg-brand-50/30 ring-1 ring-semantic-primary'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentOption"
                      value="upi"
                      checked={paymentMethod === 'razorpay' && selectedSubMethod === 'upi'}
                      disabled={isProcessing}
                      onChange={() => {
                        setPaymentMethod('razorpay');
                        setSelectedSubMethod('upi');
                      }}
                      className="mt-1 h-4 w-4 text-semantic-primary border-gray-300 focus:ring-semantic-focus-ring"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-emerald-600" />
                          <span className="text-sm font-bold text-gray-900">
                            UPI (Google Pay, PhonePe, Paytm, QR)
                          </span>
                        </div>
                        <Badge variant="brand" size="sm" className="text-[10px]">
                          Popular & Fast
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500">
                        Pay instantly via Google Pay, PhonePe, Paytm, BHIM, Cred or any UPI App/QR.
                      </p>
                      <div className="flex items-center gap-2 pt-1 text-[11px] font-semibold text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Zero Transaction Fee & Instant Confirmation</span>
                      </div>
                    </div>
                  </label>

                  {/* Option 2: Credit & Debit Cards */}
                  <label
                    data-testid="payment-method-card"
                    className={`flex items-start gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                      paymentMethod === 'razorpay' && selectedSubMethod === 'card'
                        ? 'border-semantic-primary bg-brand-50/30 ring-1 ring-semantic-primary'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentOption"
                      value="card"
                      checked={paymentMethod === 'razorpay' && selectedSubMethod === 'card'}
                      disabled={isProcessing}
                      onChange={() => {
                        setPaymentMethod('razorpay');
                        setSelectedSubMethod('card');
                      }}
                      className="mt-1 h-4 w-4 text-semantic-primary border-gray-300 focus:ring-semantic-focus-ring"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-semantic-primary" />
                          <span className="text-sm font-bold text-gray-900">
                            Credit / Debit Cards
                          </span>
                        </div>
                        <Badge variant="secondary" size="sm" className="text-[10px]">
                          All Major Cards
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500">
                        Visa, Mastercard, RuPay, Maestro, Diners Club, and American Express.
                      </p>
                      <div className="flex items-center gap-2 pt-1 text-[11px] font-semibold text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>RBI Compliant Tokenization & 3D Secure OTP</span>
                      </div>
                    </div>
                  </label>

                  {/* Option 3: Netbanking */}
                  <label
                    data-testid="payment-method-netbanking"
                    className={`flex items-start gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                      paymentMethod === 'razorpay' && selectedSubMethod === 'netbanking'
                        ? 'border-semantic-primary bg-brand-50/30 ring-1 ring-semantic-primary'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentOption"
                      value="netbanking"
                      checked={paymentMethod === 'razorpay' && selectedSubMethod === 'netbanking'}
                      disabled={isProcessing}
                      onChange={() => {
                        setPaymentMethod('razorpay');
                        setSelectedSubMethod('netbanking');
                      }}
                      className="mt-1 h-4 w-4 text-semantic-primary border-gray-300 focus:ring-semantic-focus-ring"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Landmark className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-bold text-gray-900">
                            Netbanking
                          </span>
                        </div>
                        <Badge variant="secondary" size="sm" className="text-[10px]">
                          50+ Banks
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500">
                        HDFC, ICICI, SBI, Axis, Kotak, Punjab National Bank, and all major banks.
                      </p>
                    </div>
                  </label>

                  {/* Option 4: Cash on Delivery (COD) — rendered only when backend confirms availability */}
                  {methodsLoading ? (
                    <div
                      data-testid="payment-method-cod-loading"
                      className="flex items-center gap-3 p-4 rounded-lg border border-gray-100 bg-gray-50 text-xs text-gray-500"
                    >
                      <AteevraLoader size="xs" />
                      <span>Checking Cash on Delivery availability for your order...</span>
                    </div>
                  ) : codAvailable !== false ? (
                    <label
                      data-testid="payment-method-cod"
                      className={`flex items-start gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                        paymentMethod === 'cod'
                          ? 'border-semantic-primary bg-brand-50/30 ring-1 ring-semantic-primary'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentOption"
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        disabled={isProcessing}
                        onChange={() => {
                          setPaymentMethod('cod');
                          setSelectedSubMethod(null);
                        }}
                        className="mt-1 h-4 w-4 text-semantic-primary border-gray-300 focus:ring-semantic-focus-ring"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Banknote className="h-4 w-4 text-gray-700" />
                            <span className="text-sm font-bold text-gray-900">
                              Cash on Delivery (COD)
                            </span>
                          </div>
                          <Badge variant="secondary" size="sm" className="text-[10px]">
                            Pay on Delivery
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-500">
                          Pay in cash or via UPI QR code directly to the courier executive upon delivery.
                        </p>
                      </div>
                    </label>
                  ) : (
                    <div
                      data-testid="payment-method-cod-unavailable"
                      className="flex items-center gap-3 p-3.5 rounded-lg border border-gray-200 bg-gray-50 text-xs text-gray-600"
                    >
                      <Banknote className="h-4 w-4 text-gray-400 shrink-0" />
                      <span>Cash on Delivery is currently unavailable for this order. Please pay securely online.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Authoritative Order Summary & CTA (4 Cols) */}
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-lg p-5 sm:p-6 shadow-xs border border-gray-100 space-y-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h2 className="text-lg font-bold text-gray-900">
                    Order Summary ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                  </h2>
                  <Link
                    href="/cart"
                    data-testid="checkout-edit-bag-link"
                    className="inline-flex items-center gap-1 text-xs font-bold text-semantic-primary hover:underline"
                  >
                    <Edit2 className="h-3 w-3" />
                    <span>Edit Bag</span>
                  </Link>
                </div>

                {/* Items List Preview */}
                <div className="max-h-48 overflow-y-auto divide-y divide-gray-50 pr-1 space-y-2">
                  {cart.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 pt-2 first:pt-0">
                      <div className="relative h-12 w-10 rounded-lg bg-gray-50 overflow-hidden shrink-0 border border-gray-100">
                        {item.thumbnail ? (
                          <Image
                            src={item.thumbnail}
                            alt={item.title}
                            fill
                            className="object-cover"
                            sizes="40px"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center bg-gray-100 text-gray-400 text-xs">
                            Img
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">{item.title}</p>
                        <p className="text-[11px] text-gray-500">
                          Qty: {item.quantity} {item.variantTitle ? `• ${item.variantTitle}` : ''}
                        </p>
                      </div>

                      <span className="text-xs font-bold text-gray-900">
                        {formatINR(item.total)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Totals Breakdown */}
                <div className="border-t border-gray-100 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Bag Total</span>
                    <span className="font-semibold text-gray-900">{formatINR(subtotal)}</span>
                  </div>

                  {cart.discountTotal > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount</span>
                      <span>-{formatINR(cart.discountTotal)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-gray-600">
                    <span>Delivery</span>
                    <span className="text-emerald-600 font-semibold">
                      {cart.shippingTotal > 0 ? formatINR(cart.shippingTotal) : 'FREE'}
                    </span>
                  </div>

                  {cart.taxTotal > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>Tax (GST Included)</span>
                      <span className="font-semibold text-gray-900">{formatINR(cart.taxTotal)}</span>
                    </div>
                  )}

                  <div className="border-t border-gray-100 pt-3 flex justify-between items-baseline text-sm">
                    <span className="font-bold text-gray-900">Total Amount</span>
                    <span data-testid="checkout-total-amount" className="text-xl font-black text-semantic-primary">
                      {formatINR(total)}
                    </span>
                  </div>
                </div>

                {/* Submit Order Button */}
                <Button
                  variant="primary"
                  size="lg"
                  data-testid="checkout-submit-btn"
                  onClick={handleProceedToPayment}
                  disabled={isProcessing}
                  className="w-full font-bold text-base py-3.5 shadow-md rounded-lg"
                >
                  {isProcessing ? (
                    <span className="flex items-center justify-center gap-2">
                      <AteevraLoader size="xs" variant="white" className="shrink-0" />
                      {paymentUiState === 'verifying'
                        ? 'Verifying Payment...'
                        : paymentUiState === 'gateway_open'
                        ? 'Awaiting Payment...'
                        : 'Processing Order...'}
                    </span>
                  ) : paymentMethod === 'razorpay' ? (
                    selectedSubMethod === 'upi' ? (
                      `Pay ${formatINR(total)} via UPI`
                    ) : selectedSubMethod === 'card' ? (
                      `Pay ${formatINR(total)} via Card`
                    ) : selectedSubMethod === 'netbanking' ? (
                      `Pay ${formatINR(total)} via Netbanking`
                    ) : (
                      `Pay ${formatINR(total)} Online`
                    )
                  ) : (
                    `Confirm COD Order (${formatINR(total)})`
                  )}
                </Button>

                <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                  <ShieldCheck className="h-4 w-4" />
                  <span>256-Bit SSL Encrypted & Verified</span>
                </div>

                <CmsSupportCard compact />
              </div>
            </div>
          </div>
        </div>
      </Container>

      {/* Mobile Sticky Payment Action Strip (msite only: lg:hidden) */}
      <div
        data-testid="checkout-mobile-sticky-strip"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-card/95 backdrop-blur-md border-t border-gray-200 px-4 py-3 shadow-lg"
      >
        <div className="flex items-center justify-between gap-4 max-w-lg mx-auto">
          <div className="flex flex-col">
            <span className="text-[11px] text-gray-500 font-medium">
              Total ({itemCount} {itemCount === 1 ? 'item' : 'items'})
            </span>
            <span data-testid="checkout-mobile-total-amount" className="text-lg font-black text-semantic-primary">
              {formatINR(total)}
            </span>
          </div>
          <Button
            variant="primary"
            size="md"
            data-testid="checkout-mobile-submit-btn"
            onClick={handleProceedToPayment}
            disabled={isProcessing}
            className="font-bold px-5 py-2.5 shadow-sm rounded-lg"
          >
            {isProcessing ? (
              <span className="flex items-center gap-1.5">
                <AteevraLoader size="xs" variant="white" className="shrink-0" />
                {paymentUiState === 'verifying'
                  ? 'Verifying...'
                  : paymentUiState === 'gateway_open'
                  ? 'Awaiting...'
                  : 'Processing...'}
              </span>
            ) : paymentMethod === 'razorpay' ? (
              selectedSubMethod === 'upi' ? (
                'Pay via UPI'
              ) : selectedSubMethod === 'card' ? (
                'Pay via Card'
              ) : selectedSubMethod === 'netbanking' ? (
                'Pay via Netbanking'
              ) : (
                'Pay Online'
              )
            ) : (
              'Confirm COD'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
