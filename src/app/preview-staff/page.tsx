import { notFound } from 'next/navigation';
import { StaffPreview } from './StaffPreview';

// Lokální designový náhled velínu s ukázkovými daty — na produkci neexistuje.
export default async function PreviewStaffPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <StaffPreview />;
}
