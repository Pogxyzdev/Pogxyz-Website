import { DashboardSkeleton } from '@/components/PageLoader';

// Kostra ve tvaru dashboardu — přechod mezi servery nepůsobí jako prázdná stránka.
export default function Loading() {
  return <DashboardSkeleton />;
}
