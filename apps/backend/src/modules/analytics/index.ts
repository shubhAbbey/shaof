import { Module } from '@medusajs/framework/utils';
import { AnalyticsModuleService } from './service';

export const ANALYTICS_MODULE = 'analytics';

export default Module(ANALYTICS_MODULE, {
  service: AnalyticsModuleService,
});

export * from './schema';
export * from './xlsx-writer';
export * from './ga4-outbox';
export * from './service';
