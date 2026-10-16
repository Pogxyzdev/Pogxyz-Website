import { auth } from '@/auth';

export function staffIds(): string[] {
  return (process.env.STAFF_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^\d{17,20}$/.test(id));
}

export type StaffCheck =
  | { ok: true; discordId: string; name: string | null }
  | { ok: false; reason: 'unauthorized' | 'forbidden' };

export async function verifyStaff(): Promise<StaffCheck> {
  const session = await auth();
  if (!session?.discordId) return { ok: false, reason: 'unauthorized' };
  if (!staffIds().includes(session.discordId)) return { ok: false, reason: 'forbidden' };
  return { ok: true, discordId: session.discordId, name: session.user?.name ?? null };
}

export function seniorStaffIds(): string[] {
  return (process.env.SENIOR_STAFF_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^\d{17,20}$/.test(id));
}

export async function verifySeniorStaff(): Promise<StaffCheck> {
  const check = await verifyStaff();
  if (!check.ok) return check;
  if (!seniorStaffIds().includes(check.discordId)) return { ok: false, reason: 'forbidden' };
  return check;
}

export const HEAD_ADMIN_IDS = (process.env.HEAD_ADMIN_IDS ?? '')
  .split(',')
  .map((id) => id.trim())
  .filter((id) => /^\d{17,20}$/.test(id));

export async function verifyHeadAdmin(): Promise<StaffCheck> {
  const check = await verifyStaff();
  if (!check.ok) return check;
  return HEAD_ADMIN_IDS.includes(check.discordId) ? check : { ok: false, reason: 'forbidden' };
}
