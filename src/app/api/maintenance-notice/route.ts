import { getMaintenanceNotice } from '@/lib/maintenance-store';
export const dynamic = 'force-dynamic';
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try { return Response.json(await getMaintenanceNotice(), { headers }); }
  catch { return Response.json({ error: 'Notice unavailable' }, { status: 503, headers }); }
}
