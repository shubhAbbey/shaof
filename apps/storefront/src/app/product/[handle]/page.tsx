import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { fetchProductByHandle, fetchCommerceProducts } from '../../../lib/commerce';
import { constructMetadata } from '../../../lib/seo';
import { config } from '../../../config';
import { PdpView } from '../../../components/pdp/pdp-view';
import { JsonLd } from '../../../components/seo/json-ld';

interface PdpPageProps {
  params: {
    handle: string;
  };
}

export async function generateMetadata({ params }: PdpPageProps): Promise<Metadata> {
  const product = await fetchProductByHandle(params.handle);

  if (!product) {
    return constructMetadata({
      title: 'Product Not Found',
      description: 'The requested product could not be located.',
      noIndex: true,
    });
  }

  const brandText = product.brand ? ` by ${product.brand}` : '';
  const priceText = product.price ? ` - ₹${product.price}` : '';

  return constructMetadata({
    title: `${product.title}${brandText}${priceText}`,
    description: product.description || `Buy ${product.title} online with handcrafted Indian elegance, fast delivery, and COD.`,
    image: product.thumbnail || product.images?.[0],
    canonicalUrl: `/product/${params.handle}`,
  });
}

export default async function ProductDetailPage({ params }: PdpPageProps) {
  const { handle } = params;
  const product = await fetchProductByHandle(handle);

  if (!product) {
    notFound();
  }

  // Fetch related products in the same category or collection
  let relatedProducts = await fetchCommerceProducts({
    categoryHandle: product.categoryHandle,
    collectionHandle: product.collectionHandle,
    limit: 8,
  });

  // Filter out current product from related products
  relatedProducts = relatedProducts.filter((p) => p.handle !== product.handle);

  const baseUrl = config.site.url.replace(/\/+$/, '');
  const productUrl = `${baseUrl}/product/${product.handle}`;
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description || product.subtitle || product.title,
    image: product.images && product.images.length > 0 ? product.images : product.thumbnail ? [product.thumbnail] : [],
    sku: product.variants?.[0]?.sku || product.id,
    brand: {
      '@type': 'Brand',
      name: product.brand || config.site.name,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'INR',
      price: product.price,
      availability:
        product.inStock === false
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
      ...(product.categoryName && product.categoryHandle
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: product.categoryName,
              item: `${baseUrl}/category/${product.categoryHandle}`,
            },
            { '@type': 'ListItem', position: 3, name: product.title, item: productUrl },
          ]
        : [{ '@type': 'ListItem', position: 2, name: product.title, item: productUrl }]),
    ],
  };

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <PdpView product={product} relatedProducts={relatedProducts} />
    </>
  );
}
