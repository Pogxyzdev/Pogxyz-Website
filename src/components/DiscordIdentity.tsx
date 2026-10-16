import Image from 'next/image';
import { IconUsers } from './icons';
export type DiscordIdentityData = { name?: string | null; image?: string | null };
export function DiscordIdentity({ user }: { user?: DiscordIdentityData }) {
  if (!user) return null;
  return <div className="discord-identity" title={user.name ?? 'Discord'}>{user.image ? <Image src={user.image} alt="" width={34} height={34} unoptimized/> : <span className="identity-fallback"><IconUsers width={18} height={18}/></span>}<span>{user.name ?? 'Discord'}</span></div>;
}
