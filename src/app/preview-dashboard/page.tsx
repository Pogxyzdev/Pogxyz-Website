import { notFound } from 'next/navigation';
import { DashboardPreview } from './DashboardPreview';

export default async function PreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <DashboardPreview />;
}
