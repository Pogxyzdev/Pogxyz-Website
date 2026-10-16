// Detekce jazyka — POUZE pro serverové komponenty (používá next/headers).
import { cookies, headers } from 'next/headers';
import type { Locale } from './i18n';
import {resolveLocale} from './locale';

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get('pogxyz_lang')?.value;
  const accept = (await headers()).get('accept-language') ?? '';
  return resolveLocale(c,accept);
}
