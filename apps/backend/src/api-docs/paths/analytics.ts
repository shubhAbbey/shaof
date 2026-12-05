import type { OpenApiPathItem } from '../types';

const okJson = (summary: string) => ({
  '200': {
    description: summary,
    content: { 'application/json': { schema: { type: 'object' } } },
  },
  '401': {
    description: 'Unauthorized',
    content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
  },
  '403': {
    description: 'Forbidden',
    content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
  },
});

export const analyticsPaths: Record<string, OpenApiPathItem> = {
  // Storefront BFF Analytics & Lead Routes
  '/api/analytics/consent': {
    get: {
      tags: ['Storefront BFF — System'],
      summary: 'Read visitor consent preferences',
      operationId: 'bffGetAnalyticsConsent',
      responses: okJson('Current opt-in consent state'),
    },
    post: {
      tags: ['Storefront BFF — System'],
      summary: 'Update visitor opt-in consent preferences',
      operationId: 'bffUpdateAnalyticsConsent',
      responses: okJson('Updated opt-in consent preferences'),
    },
    delete: {
      tags: ['Storefront BFF — System'],
      summary: 'Withdraw analytics and marketing consent and clear tracking cookies',
      operationId: 'bffDeleteAnalyticsConsent',
      responses: okJson('Consent withdrawn and cookies cleared'),
    },
  },
  '/api/analytics/collect': {
    post: {
      tags: ['Storefront BFF — System'],
      summary: 'Collect consented first-party attribution touches and ecommerce events',
      operationId: 'bffCollectAnalytics',
      responses: okJson('Attribution or event collection status'),
    },
  },
  '/api/leads': {
    post: {
      tags: ['Storefront BFF — System'],
      summary: 'Submit typed newsletter subscription or enquiry lead with attribution context',
      operationId: 'bffCreateLead',
      responses: {
        '201': {
          description: 'Lead captured with attribution association',
          content: { 'application/json': { schema: { type: 'object' } } },
        },
        '400': {
          description: 'Validation failed',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
        },
      },
    },
  },

  // Backend Store S2S Analytics Hooks
  '/store/analytics/collect': {
    post: {
      tags: ['Store — Customer Management (S2S)'],
      summary: 'Record first-party visit, UTM attribution, and event batch (S2S)',
      operationId: 'storeAnalyticsCollect',
      security: [{ S2SAuth: [] }],
      responses: okJson('Collected visit and events'),
    },
  },
  '/store/analytics/consent': {
    post: {
      tags: ['Store — Customer Management (S2S)'],
      summary: 'Persist visitor consent grant or withdrawal (S2S)',
      operationId: 'storeAnalyticsConsent',
      security: [{ S2SAuth: [] }],
      responses: okJson('Consent persisted'),
    },
  },
  '/store/analytics/customer': {
    post: {
      tags: ['Store — Customer Management (S2S)'],
      summary: 'Link customer registration/login with immutable first-touch attribution (S2S)',
      operationId: 'storeAnalyticsLinkCustomer',
      security: [{ S2SAuth: [] }],
      responses: okJson('Customer attribution linked'),
    },
  },
  '/store/analytics/cart': {
    post: {
      tags: ['Store — Customer Management (S2S)'],
      summary: 'Link cart creation or guest-to-customer merge to attribution (S2S)',
      operationId: 'storeAnalyticsLinkCart',
      security: [{ S2SAuth: [] }],
      responses: okJson('Cart attribution linked'),
    },
  },
  '/store/analytics/lead': {
    post: {
      tags: ['Store — Customer Management (S2S)'],
      summary: 'Record attributed newsletter subscription or enquiry lead (S2S)',
      operationId: 'storeAnalyticsRecordLead',
      security: [{ S2SAuth: [] }],
      responses: {
        '201': {
          description: 'Lead recorded',
          content: { 'application/json': { schema: { type: 'object' } } },
        },
      },
    },
  },
  '/store/analytics/conversion': {
    post: {
      tags: ['Store — Customer Management (S2S)'],
      summary: 'Record authoritative order conversion and enqueue GA4 outbox (S2S)',
      operationId: 'storeAnalyticsRecordConversion',
      security: [{ S2SAuth: [] }],
      responses: okJson('Conversion recorded'),
    },
  },
  '/store/analytics/conversion-status': {
    post: {
      tags: ['Store — Customer Management (S2S)'],
      summary: 'Update conversion status upon order cancellation or refund (S2S)',
      operationId: 'storeAnalyticsUpdateConversionStatus',
      security: [{ S2SAuth: [] }],
      responses: okJson('Conversion status updated'),
    },
  },

  // Super Admin MFA Analytics & Archive Endpoints
  '/admin/marketplace/analytics/overview': {
    get: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Super Admin analytics overview KPIs and outbox/retention status',
      operationId: 'adminAnalyticsOverview',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: okJson('Overview metrics'),
    },
  },
  '/admin/marketplace/analytics/acquisition': {
    get: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Super Admin traffic acquisition report grouped by source, medium, campaign, device',
      operationId: 'adminAnalyticsAcquisition',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: okJson('Acquisition breakdown'),
    },
  },
  '/admin/marketplace/analytics/campaigns': {
    get: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Super Admin campaign performance report across funnel stages',
      operationId: 'adminAnalyticsCampaigns',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: okJson('Campaign performance'),
    },
  },
  '/admin/marketplace/analytics/landing-pages': {
    get: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Super Admin landing page performance and high-traffic/low-conversion flags',
      operationId: 'adminAnalyticsLandingPages',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: okJson('Landing page report'),
    },
  },
  '/admin/marketplace/analytics/conversions': {
    get: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Super Admin order and lead conversion attribution report',
      operationId: 'adminAnalyticsConversions',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: okJson('Conversion attribution list'),
    },
  },
  '/admin/marketplace/analytics/archives': {
    get: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'List 30-day Excel analytics archive batches',
      operationId: 'adminAnalyticsListArchives',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: okJson('Archive batch list'),
    },
    post: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Stage analytics records older than retention threshold into SHA-256 verified .xlsx workbook',
      operationId: 'adminAnalyticsCreateArchive',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: {
        '201': {
          description: 'Archive batch staged',
          content: { 'application/json': { schema: { type: 'object' } } },
        },
        ...okJson('No records eligible or error'),
      },
    },
  },
  '/admin/marketplace/analytics/archives/{batchId}/download': {
    get: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Download verified multi-sheet .xlsx analytics archive workbook',
      operationId: 'adminAnalyticsDownloadArchive',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      parameters: [
        { name: 'batchId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        '200': {
          description: 'OOXML Excel workbook binary stream',
        },
      },
    },
  },
  '/admin/marketplace/analytics/archives/{batchId}/confirm-purge': {
    post: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Purge staged DB rows strictly after confirmed archive download',
      operationId: 'adminAnalyticsConfirmPurgeArchive',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      parameters: [
        { name: 'batchId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: okJson('Purge confirmed'),
    },
  },
  '/admin/marketplace/analytics/outbox/flush': {
    post: {
      tags: ['Super Admin Marketplace Governance'],
      summary: 'Manually process pending GA4 Measurement Protocol outbox rows',
      operationId: 'adminAnalyticsFlushOutbox',
      security: [{ AdminCookieAuth: [] }, { AdminBearerAuth: [] }],
      responses: okJson('Outbox batch processed'),
    },
  },
};
