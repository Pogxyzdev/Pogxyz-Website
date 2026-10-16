import 'server-only';
import { redisClient } from './redis';
import { NOTICE_KEY, parseNotice, type MaintenanceNotice } from './maintenance-notice';

export async function getMaintenanceNotice() {
  return parseNotice(await redisClient().get(NOTICE_KEY));
}

// Compare-and-set prevents one open staff tab overwriting a newer announcement.
// The notice and audit entry are committed together; this never modifies bot data.
export const SAVE_NOTICE_LUA = `
local current = redis.call('GET', KEYS[1])
local revision = 'initial'
if current then revision = cjson.decode(current).revision end
if revision ~= ARGV[1] then return 0 end
local kind = redis.call('TYPE', KEYS[2]).ok
if kind ~= 'none' and kind ~= 'list' then return redis.error_reply('Invalid journal type') end
redis.call('SET', KEYS[1], ARGV[2])
redis.call('LPUSH', KEYS[2], ARGV[3])
redis.call('LTRIM', KEYS[2], 0, 199)
return 1`;

export async function saveMaintenanceNotice(expected: string, notice: MaintenanceNotice, actor: {discordId: string; name: string | null}) {
  const event = { id: crypto.randomUUID(), actorId: actor.discordId, actorName: actor.name || actor.discordId,
    action: 'maintenance-notice', detail: `${notice.active ? 'Published' : 'Ended'}: ${notice.type}`, at: notice.updatedAt };
  return Number(await redisClient().eval(SAVE_NOTICE_LUA, [NOTICE_KEY, 'pogxyz:staff:journal:v1'], [expected, JSON.stringify(notice), JSON.stringify(event)])) === 1;
}
