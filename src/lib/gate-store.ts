import { redisClient } from './redis';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// ---------- Vrátný (gatekeeper) testovacího serveru ----------
// Stejná databáze, kterou používá hlavní bot i nový vrátný bot.
// Klíče musí odpovídat botovi (gatekeeper/index.js) — mění se jen společně.
//
// Kontrakt otisku hesla (scrypt): formát 'scrypt:<salt>:<hash>',
// salt = 16 náhodných bajtů, klíč = 32 bajtů, scrypt s výchozími parametry
// Node.js (N=16384, r=8, p=1), kódování base64. Vrátný bot kontroluje heslo
// stejnou funkcí verifyGatePassword (porovnání timingSafeEqual).

/** Jeden vygenerovaný přístup: ID + otisk hesla + bonusové role. */
export type GateCredential = {
  id: string;          // přístupové ID, např. PGX-AB12CD
  name: string;        // pro koho je přístup určený (poznámka pro staff)
  passHash: string;     // scrypt:<salt>:<hash> — heslo se nikde neukládá v čitelné podobě
  roles: string[];      // bonusové role na testovacím serveru
  createdAt: number;
  createdBy: string;    // Discord ID staffa, který přístup vytvořil
};

/** Role na testovacím serveru, které vrátný bot publikuje pro staff web. */
export type GateRole = { id: string; name: string; color: number; position: number };

const GATE_CREDENTIALS_KEY = 'pogxyz:gate:credentials';
const GATE_ROLES_KEY = 'pogxyz:gate:roles';
export const GATE_MAX_CREDENTIALS = 100;

// Atomické přidání přístupu: kontrola kapacity i jedinečnosti ID přímo v databázi,
// aby souběžné akce nikdy nemohly smazat nebo zdvojitit cizí záznamy.
const GATE_CREATE_LUA = `
local rows=cjson.decode(redis.call('GET',KEYS[1]) or '[]')
if #rows>=tonumber(ARGV[1]) then return 'FULL' end
local cred=cjson.decode(ARGV[2])
for _,r in ipairs(rows) do if r.id==cred.id then return 'DUPID' end end
table.insert(rows,1,cred)
redis.call('SET',KEYS[1],cjson.encode(rows))
return 'OK'
`;

// Atomické odebrání přístupu podle ID; vrací 1 = smazáno, 0 = nenalezeno.
const GATE_REVOKE_LUA = `
local rows=cjson.decode(redis.call('GET',KEYS[1]) or '[]')
local keep={}
local removed=0
for _,r in ipairs(rows) do if r.id==ARGV[1] then removed=1 else table.insert(keep,r) end end
if removed==1 then
  redis.call('SET',KEYS[1],#keep==0 and '[]' or cjson.encode(keep))
end
return removed
`;

/** Čte vydané přístupy. Při výpadku databáze vyhodí chybu (volající ji musí zachytit).
 *  Prázdný seznam rolí se v databázi drží jako null (cjson ukládá prázdné pole
 *  jako prázdný objekt {}, proto ukládáme null) — na čtení normalizujeme na [].
 *  Stejnou normalizaci musí dělat i vrátný bot. */
export async function getGateCredentials(): Promise<GateCredential[]> {
  const list = await redisClient().get<GateCredential[]>(GATE_CREDENTIALS_KEY);
  if (!Array.isArray(list)) return [];
  return list.map((c) => ({ ...c, roles: Array.isArray(c.roles) ? c.roles : [] }));
}

/** Čte role publikované vrátným botem. Při výpadku databáze vyhodí chybu. */
export async function getGateRoles(): Promise<GateRole[]> {
  const list = await redisClient().get<GateRole[]>(GATE_ROLES_KEY);
  return Array.isArray(list) ? list : [];
}

export type GateCreateResult = 'ok' | 'full' | 'dupid';

/** Atomicky přidá přístup. Vrací 'full', když je dosažen limit (existující záznamy zůstávají beze změny). */
export async function addGateCredential(cred: GateCredential): Promise<GateCreateResult> {
  // Prázdné pole rolí posíláme jako null — cjson by prázdné pole [] překódoval
  // jako prázdný objekt {} a pole by se poškodilo. null se přenáší jako cjson.null.
  const payload = { ...cred, roles: cred.roles.length ? cred.roles : null };
  const res = await redisClient().eval<string[], string>(GATE_CREATE_LUA, [GATE_CREDENTIALS_KEY], [String(GATE_MAX_CREDENTIALS), JSON.stringify(payload)]);
  if (res === 'FULL') return 'full';
  if (res === 'DUPID') return 'dupid';
  if (res !== 'OK') throw Error('Gate database write failed');
  return 'ok';
}

/** Atomicky odebere přístup podle ID. Vrací true, když byl skutečně smazán. */
export async function revokeGateCredential(id: string): Promise<boolean> {
  // Vrátná hodnota z Lua může přijít jako číslo i jako řetězec — přijmeme obojí.
  const res = await redisClient().eval<string[], number | string>(GATE_REVOKE_LUA, [GATE_CREDENTIALS_KEY], [id]);
  const n = Number(res);
  if (n !== 0 && n !== 1) throw Error('Unexpected revoke result');
  return n === 1;
}

// ---------- Generování ID a hesel ----------
// Bez znaků, které se snadno pletou (0/O, 1/l/I).

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

export function generateGateId(): string {
  const bytes = randomBytes(6);
  let s = '';
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return 'PGX-' + s.toUpperCase();
}

export function generateGatePassword(): string {
  const bytes = randomBytes(18);
  let s = '';
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return s;
}

/** Vytvoří otisk hesla ve formátu scrypt:<salt>:<hash>. */
export function hashGatePassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(16);
    scrypt(password, salt, 32, (err, hash) => {
      if (err) reject(err);
      else resolve('scrypt:' + salt.toString('base64') + ':' + hash.toString('base64'));
    });
  });
}

/** Ověří heslo proti otisku — stejnou funkci používá vrátný bot (kompatibilní kontrakt). */
export function verifyGatePassword(password: string, passHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = typeof passHash === 'string' ? passHash.split(':') : [];
    if (parts.length !== 3 || parts[0] !== 'scrypt') return resolve(false);
    try {
      const salt = Buffer.from(parts[1], 'base64');
      const expected = Buffer.from(parts[2], 'base64');
      if (salt.length === 0 || expected.length === 0) return resolve(false);
      scrypt(password, salt, expected.length, (err, hash) => {
        if (err) return resolve(false);
        resolve(hash.length === expected.length && timingSafeEqual(hash, expected));
      });
    } catch {
      resolve(false);
    }
  });
}
