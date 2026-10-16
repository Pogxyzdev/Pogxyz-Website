import {assertWebOperational} from '@/lib/executive';
import { NextResponse, type NextRequest } from 'next/server';
import { handlers } from '@/auth';

// Nová authorize stránka Discordu nepřekládá `+` ve scope na mezeru a v
// přihlášeném prohlížeči vrací 404 (stejný problém měly invite linky).
// Auth.js ale scope serializuje přes URLSearchParams, tedy vždy s `+` —
// proto redirect na authorize přepisujeme na `%20`. V authorize URL se `+`
// vyskytuje jen ve scope (redirect_uri je percent-encoded, PKCE je base64url).
function fixDiscordScope(res: Response): Response {
  const loc = res.headers.get('location');
  if (loc && loc.includes('discord.com') && loc.includes('/oauth2/authorize') && loc.includes('+')) {
    // Mutace na místě — kopie přes new Headers() umí slít vícenásobné Set-Cookie.
    res.headers.set('location', loc.replace(/\+/g, '%20'));
  }
  return res;
}

export const GET = async (req: NextRequest) => {
  await assertWebOperational();
  // Invite s redirect_uri na tenhle callback: Discord po přidání bota pošle
  // `?guild_id&permissions` (a případně `code`, když je ve scope i identify) —
  // bez PKCE cookie by Auth.js skončil chybovou stránkou. `guild_id` posílá
  // Discord JEN po instalaci bota (běžný login ho nikdy nemá), takže
  // uživatele pošleme rovnou do dashboardu.
  if (req.nextUrl.pathname.endsWith('/callback/discord') && req.nextUrl.searchParams.has('guild_id')) {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl.origin));
  }
  return publicSession(req,fixDiscordScope(await handlers.GET(req)));
};
export const POST = async (req: NextRequest) => {await assertWebOperational();return publicSession(req,fixDiscordScope(await handlers.POST(req)));};

async function publicSession(req:NextRequest,res:Response){if(!req.nextUrl.pathname.endsWith('/session')||!res.headers.get('content-type')?.includes('application/json'))return res;const body=await res.json();if(body&&typeof body==='object'){delete body.accessToken;delete body.refreshToken;}const headers=new Headers(res.headers);headers.delete('content-length');headers.set('Cache-Control','no-store');return new Response(JSON.stringify(body),{status:res.status,headers});}
