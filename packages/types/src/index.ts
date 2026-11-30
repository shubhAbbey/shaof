export * from './search';
export * from './auth';
export * from './cms';
export * from './commerce';
export * from './marketplace';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type CurrencyCode = 'INR';
