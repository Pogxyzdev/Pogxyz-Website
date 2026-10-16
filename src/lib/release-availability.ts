import 'server-only';

/** Server-only release switch. Time passing must never publish release content. */
export function isRelease10Enabled(): boolean {
  return process.env.POGXYZ_RELEASE_1_0_ENABLED === 'true';
}
