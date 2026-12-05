import { NextResponse } from 'next/server';
import { config } from '../../config';

/**
 * GET /docs
 * Redirects developers to the unified Ateevra OpenAPI / Swagger documentation portal.
 */
export async function GET() {
  const backendBase = config.medusa.publicUrl;
  const targetUrl = `${backendBase.replace(/\/$/, '')}/docs`;

  return NextResponse.redirect(targetUrl, 307);
}
