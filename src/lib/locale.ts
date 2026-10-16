import type {Locale} from './i18n';
export function resolveLocale(cookie:string|undefined,accept:string):Locale{
 if(cookie==='cs'||cookie==='en')return cookie;
 return /^(cs|sk)/i.test(accept.trim())||accept.toLowerCase().includes('cs-cz')?'cs':'en';
}
