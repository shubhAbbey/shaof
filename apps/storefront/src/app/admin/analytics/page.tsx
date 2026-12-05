import { requireSuperAdminServerSession } from '@/lib/server-auth';
import AdminAnalyticsClient from './AdminAnalyticsClient';

export default async function AdminAnalyticsPage() {
  await requireSuperAdminServerSession('/admin/analytics');
  return <AdminAnalyticsClient />;
}
