'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBag, Heart, ArrowRight } from 'lucide-react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Text } from '../ui/typography';
import { formatINR, cn } from '../../lib/utils';
import type { StorefrontProduct } from '../../lib/commerce';
import { useMiniPdp } from '../../context/mini-pdp-context';
import { useWishlist } from '../../context/wishlist-context';
import { useAnalytics } from '../../context/analytics-context';

export interface ProductCardProps {
  product: StorefrontProduct;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, priority = false }) => {
  const { openMiniPdp } = useMiniPdp();
  const { isWishlisted: checkIsWishlisted, toggleWishlist } = useWishlist();
  const { trackEvent } = useAnalytics();
  const targetVariantId = product.defaultVariantId;
  const isWishlisted = targetVariantId ? checkIsWishlisted(targetVariantId) : false;

  const isOutOfStock = product.inStock === false;

  const handleWishlistClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!targetVariantId) {
      openMiniPdp(product);
      return;
    }

    await toggleWishlist({
      productId: product.id,
      variantId: targetVariantId,
      title: product.title,
      handle: product.handle,
      thumbnail: product.thumbnail || undefined,
      price: product.price,
      originalPrice: product.originalPrice,
      currencyCode: 'INR',
      inStock: product.inStock !== false,
    });
  };

  const handleBagClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openMiniPdp(product);
  };

  return (
    <Card className="group relative flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-all duration-200 hover:shadow-md hover:border-brand-200">
      {/* Product Image / Visual Anchor */}
      <Link
        href={`/product/${product.handle}`}
        onClick={() =>
          trackEvent('select_item', {
            productId: product.id,
            gaParams: {
              items: [
                {
                  item_id: product.id,
                  item_name: product.title,
                  item_brand: product.brand || undefined,
                  price: Number(product.price || 0),
                  quantity: 1,
                },
              ],
            },
          })
        }
        className="relative aspect-[3/4] w-full overflow-hidden bg-gray-50 block"
      >
        {product.thumbnail ? (
          <Image
            src={product.thumbnail}
            alt={product.title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-50 text-gray-300">
            <ShoppingBag className="h-12 w-12 opacity-30 group-hover:scale-110 transition-transform" />
          </div>
        )}

        {/* Badges Overlay */}
        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1 z-10 pointer-events-none">
          {isOutOfStock ? (
            <Badge variant="outline" size="sm" className="bg-white/95 text-gray-700 font-bold shadow-xs">
              OUT OF STOCK
            </Badge>
          ) : product.discountPercentage && product.discountPercentage > 0 ? (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm text-[11px] font-bold bg-brand-900 text-white shadow-xs">
              -{product.discountPercentage}% OFF
            </span>
          ) : product.isHot ? (
            <Badge variant="danger" size="sm" className="font-bold">
              HOT
            </Badge>
          ) : product.isNew ? (
            <Badge variant="success" size="sm" className="font-bold">
              NEW
            </Badge>
          ) : null}
        </div>

        {/* Floating Action Buttons */}
        <div className="absolute inset-0 z-10 pointer-events-none">
          {/* Wishlist Button — Top Right across all viewports per visual reference */}
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-label={`Save ${product.title} to wishlist`}
            className={cn(
              'pointer-events-auto absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-xs backdrop-blur-xs transition-colors hover:bg-brand-50 hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
              isWishlisted ? 'text-brand-900 fill-brand-900' : 'text-gray-600'
            )}
          >
            <Heart className={cn('h-4 w-4', isWishlisted && 'fill-brand-900 text-brand-900')} />
          </button>

          {/* Bag Button — Mobile Only */}
          <button
            type="button"
            data-testid="quick-bag-btn"
            onClick={handleBagClick}
            aria-label={`Quick view ${product.title} in bag`}
            className="pointer-events-auto absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-xs backdrop-blur-xs transition-colors hover:bg-brand-50 hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 md:hidden"
          >
            <ShoppingBag className="h-4 w-4" />
          </button>
        </div>

        {/* Desktop Quick Action Hover Overlay */}
        <div className="absolute inset-x-2 bottom-2 z-10 hidden md:flex opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={handleBagClick}
            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-white/95 backdrop-blur-xs text-xs font-bold text-gray-900 shadow-sm border border-gray-100 hover:bg-brand-900 hover:text-white transition-colors"
          >
            {product.hasMultipleVariants ? 'Select Options' : 'Quick View'}
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </Link>

      {/* Product Details */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        {/* Brand / Category Hierarchy */}
        <div className="flex items-center justify-between text-[11px] font-semibold text-gray-400 uppercase tracking-wider line-clamp-1 mb-1">
          <span>{product.brand || product.categoryName || 'ATEEVRA'}</span>
          {product.categoryName && product.brand && (
            <span className="text-[10px] text-gray-400 lowercase font-normal">in {product.categoryName}</span>
          )}
        </div>

        {/* Product Title */}
        <Link
          href={`/product/${product.handle}`}
          className="group-hover:text-brand-900 transition-colors focus-visible:outline-none focus-visible:underline"
        >
          <Text weight="semibold" className="text-xs sm:text-sm text-gray-900 line-clamp-2 leading-snug">
            {product.title}
          </Text>
        </Link>

        {/* Pricing & Discount */}
        <div className="mt-auto pt-2 flex items-baseline flex-wrap gap-1.5">
          <span className="text-sm sm:text-base font-bold text-gray-900">
            {formatINR(product.price)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-xs text-gray-400 line-through">
              {formatINR(product.originalPrice)}
            </span>
          )}
          {product.discountPercentage && product.discountPercentage > 0 && (
            <span className="text-xs font-bold text-rose-600">
              ({product.discountPercentage}% OFF)
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};

ProductCard.displayName = 'ProductCard';
