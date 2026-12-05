import React from 'react';

export interface JsonLdProps {
  data: Record<string, any> | Record<string, any>[];
}

/**
 * Renders Schema.org structured data safely for SEO crawlers without inline script XSS risk.
 */
export const JsonLd: React.FC<JsonLdProps> = ({ data }) => {
  const safeJson = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
};
