'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Phone,
  Mail,
  LogOut,
  ShoppingBag,
  ShieldCheck,
  MapPin,
  Heart,
  Package,
  Plus,
  ChevronRight,
} from 'lucide-react';
import { Container } from '../../components/ui/container';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Dialog } from '../../components/ui/dialog';
import { AteevraLoader } from '../../components/ui/ateevra-loader';
import { LoginForm } from '../../components/auth/login-form';
import { CmsSupportCard } from '../../components/checkout/cms-support-card';
import { useToast } from '../../components/ui/toast';
import { useAuth } from '../../context/auth-context';
import { useAddress } from '../../context/address-context';
import { useWishlist } from '../../context/wishlist-context';
import { useStorefrontCms } from '../../context/storefront-cms-context';

export default function AccountPage() {
  const router = useRouter();
  const { customer, isAuthenticated, isLoading, logout, openRegister } = useAuth();
  const { addresses, selectedAddress, openAddressDrawer } = useAddress();
  const { itemCount: wishlistCount } = useWishlist();
  const { globalSettings } = useStorefrontCms();
  const { toast } = useToast();

  const [isSignOutDialogOpen, setIsSignOutDialogOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const brandName = globalSettings?.siteName || 'ATEEVRA';

  const handleConfirmSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    toast.info('Signing out of your account...', 'Session Ending');
    try {
      await logout();
    } finally {
      setIsSigningOut(false);
      setIsSignOutDialogOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-gray-50/30">
        <AteevraLoader
          size="lg"
          variant="customer"
          text="Loading your account..."
          subtext={`Connecting to ${brandName} Profile`}
        />
      </div>
    );
  }

  if (!isAuthenticated || !customer) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center py-10 sm:py-12 bg-gray-50/50">
        <Container size="sm" className="w-full">
          <div className="bg-white p-5 sm:p-8 rounded-lg shadow-xs border border-gray-200 max-w-md w-full mx-auto min-w-0">
            <LoginForm
              onSuccess={() => router.refresh()}
              onSwitchToRegister={() => openRegister('/account')}
              redirectUrl="/account"
            />
          </div>
        </Container>
      </div>
    );
  }

  const displayName = customer.firstName
    ? (customer.firstName + ' ' + (customer.lastName || '')).trim()
    : 'Valued Customer';
  const primaryAddress = selectedAddress || addresses.find((a) => a.isDefault) || addresses[0] || null;

  return (
    <div className="min-h-[75vh] py-8 sm:py-10 bg-gray-50/40">
      <Container size="lg">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Profile Header Card */}
          <div className="bg-white rounded-lg p-5 sm:p-7 shadow-xs border border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-semantic-primary text-white flex items-center justify-center text-xl sm:text-2xl font-black shadow-xs shrink-0">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 truncate">{displayName}</h1>
                <p className="text-xs sm:text-sm text-gray-500 font-medium">{customer.mobile}</p>
              </div>
            </div>

            <Button
              variant="outline"
              size="md"
              data-testid="account-signout-btn"
              onClick={() => setIsSignOutDialogOpen(true)}
              leftIcon={<LogOut className="h-4 w-4 text-gray-500" />}
              className="rounded-lg text-gray-700 hover:text-red-700 hover:border-red-200 hover:bg-red-50/50 self-stretch sm:self-auto"
            >
              Sign Out
            </Button>
          </div>

          {/* Compact Mobile Quick Navigation Bar */}
          <nav
            aria-label="Account quick actions"
            data-testid="account-mobile-nav"
            className="grid grid-cols-3 gap-2.5 lg:hidden"
          >
            <button
              type="button"
              onClick={() => router.push('/account/orders')}
              className="flex flex-col items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white p-3 text-center hover:border-semantic-primary transition-colors"
            >
              <Package className="h-4 w-4 text-semantic-primary" />
              <span className="text-xs font-bold text-gray-900">Orders</span>
            </button>
            <button
              type="button"
              onClick={() => router.push('/wishlist')}
              className="flex flex-col items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white p-3 text-center hover:border-semantic-primary transition-colors"
            >
              <Heart className="h-4 w-4 text-semantic-primary" />
              <span className="text-xs font-bold text-gray-900">
                Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => openAddressDrawer(addresses.length > 0 ? 'list' : 'add')}
              className="flex flex-col items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white p-3 text-center hover:border-semantic-primary transition-colors"
            >
              <MapPin className="h-4 w-4 text-semantic-primary" />
              <span className="text-xs font-bold text-gray-900">
                Addresses{addresses.length > 0 ? ` (${addresses.length})` : ''}
              </span>
            </button>
          </nav>

          {/* Profile Info & Account Navigation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg p-5 sm:p-6 shadow-xs border border-gray-200 space-y-5">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <ShieldCheck className="h-5 w-5 text-semantic-primary" />
                <h2 className="text-base font-bold text-gray-900">Personal Information</h2>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-gray-400 shrink-0" />
                  <div>
                    <p className="text-xs text-gray-400">Full Name</p>
                    <p className="font-semibold text-gray-800">{displayName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-gray-400 shrink-0" />
                  <div>
                    <p className="text-xs text-gray-400">Verified Mobile</p>
                    <p className="font-semibold text-gray-800">{customer.mobile}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-gray-400 shrink-0" />
                  <div>
                    <p className="text-xs text-gray-400">Email Address</p>
                    <p className="font-semibold text-gray-800">{customer.email || 'Not provided'}</p>
                  </div>
                </div>

                {customer.gender && (
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-gray-400 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Gender</p>
                      <p className="font-semibold text-gray-800 capitalize">{customer.gender.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-lg p-5 sm:p-6 shadow-xs border border-gray-200 space-y-5">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <ShoppingBag className="h-5 w-5 text-semantic-primary" />
                <h2 className="text-base font-bold text-gray-900">Quick Navigation</h2>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => router.push('/account/orders')}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-semantic-primary hover:bg-brand-50/20 transition-all flex items-center justify-between text-sm"
                >
                  <span className="font-semibold text-gray-900">My Orders & Returns</span>
                  <ChevronRight className="h-4 w-4 text-semantic-primary" />
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/wishlist')}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-semantic-primary hover:bg-brand-50/20 transition-all flex items-center justify-between text-sm"
                >
                  <span className="font-medium text-gray-800">
                    Saved Wishlist Items{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                  </span>
                  <ChevronRight className="h-4 w-4 text-semantic-primary" />
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/products')}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-semantic-primary hover:bg-brand-50/20 transition-all flex items-center justify-between text-sm"
                >
                  <span className="font-medium text-gray-800">Explore Fashion Catalog</span>
                  <ChevronRight className="h-4 w-4 text-semantic-primary" />
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/sale')}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-semantic-primary hover:bg-brand-50/20 transition-all flex items-center justify-between text-sm"
                >
                  <span className="font-medium text-gray-800">Exclusive Sale Deals</span>
                  <ChevronRight className="h-4 w-4 text-semantic-primary" />
                </button>
              </div>
            </div>
          </div>

          {/* Saved Delivery Addresses Section (Reusing AddressContext & /api/account/addresses) */}
          <div
            data-testid="account-saved-addresses"
            className="bg-white rounded-lg p-5 sm:p-6 shadow-xs border border-gray-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 gap-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-semantic-primary" />
                <h2 className="text-base font-bold text-gray-900">
                  Saved Addresses{addresses.length > 0 ? ` (${addresses.length})` : ''}
                </h2>
              </div>
              <Button
                variant="outline"
                size="sm"
                data-testid="account-manage-addresses-btn"
                onClick={() => openAddressDrawer(addresses.length > 0 ? 'list' : 'add')}
                leftIcon={addresses.length === 0 ? <Plus className="h-3.5 w-3.5" /> : undefined}
                className="rounded-lg text-xs font-bold text-semantic-primary border-gray-200 hover:bg-brand-50"
              >
                {addresses.length > 0 ? 'Manage Addresses' : 'Add Address'}
              </Button>
            </div>

            {primaryAddress ? (
              <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-900 text-sm">{primaryAddress.fullName}</span>
                    {primaryAddress.addressType && (
                      <Badge variant="secondary" size="sm" className="capitalize text-[10px]">
                        {primaryAddress.addressType}
                      </Badge>
                    )}
                    {primaryAddress.isDefault && (
                      <Badge variant="brand" size="sm" className="text-[10px]">
                        Default
                      </Badge>
                    )}
                  </div>
                  <p className="text-gray-600">
                    {primaryAddress.addressLine1}
                    {primaryAddress.addressLine2 ? `, ${primaryAddress.addressLine2}` : ''}
                  </p>
                  <p className="text-gray-600">
                    {primaryAddress.city}, {primaryAddress.state} - {primaryAddress.pincode}
                  </p>
                  <p className="text-gray-500 font-medium">Mobile: {primaryAddress.mobile}</p>
                </div>
                {addresses.length > 1 && (
                  <span className="text-xs font-semibold text-gray-500 shrink-0">
                    +{addresses.length - 1} more saved
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-gray-500">
                No delivery address saved yet. Add an address for faster checkout.
              </p>
            )}
          </div>

          {/* Approved CMS Customer Support Links */}
          <CmsSupportCard />
        </div>
      </Container>

      {/* Sign-Out Confirmation Dialog */}
      <Dialog
        isOpen={isSignOutDialogOpen}
        onClose={() => !isSigningOut && setIsSignOutDialogOpen(false)}
        title="Sign Out Confirmation"
        description={`Sign out of your ${brandName} account`}
        size="sm"
      >
        <div className="space-y-4 pt-2">
          <p className="text-xs sm:text-sm text-gray-600">
            Are you sure you want to sign out? Your saved wishlist items and addresses will stay linked to your account when you sign back in.
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSigningOut}
              onClick={() => setIsSignOutDialogOpen(false)}
              className="rounded-lg text-xs font-semibold"
            >
              Stay Signed In
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              data-testid="confirm-signout-btn"
              isLoading={isSigningOut}
              onClick={handleConfirmSignOut}
              className="rounded-lg text-xs font-bold"
            >
              Confirm Sign Out
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
