'use client';

import Image from 'next/image';
import { useState } from 'react';

export function BotAvatar({ src, size = 40, className = '', priority = false, alt = 'Pogxyz' }: {
  src?: string | null; size?: number; className?: string; priority?: boolean; alt?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return <Image src={src && failed !== src ? src : '/pogxyz-logo.png'} alt={alt} width={size} height={size} className={className} priority={priority} unoptimized onError={() => { if (src) setFailed(src); }} />;
}
