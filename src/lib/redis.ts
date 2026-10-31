import { ERROR_LOG_LUA } from './error-log-protocol';
import { Redis } from '@upstash/redis';
import { upstashEnv } from './upstash-env';

// Stejná databáze, kterou používá bot. Klíče musí odpovídat botovi (index.js).
// Klient se vytvoří „líně" až při prvním použití, aby build nespadl bez env proměnných.
let _redis: Redis | null = null;
export function redisClient(): Redis {
  if (!_redis) {
    const { url, token } = upstashEnv();
    if (!url || !token) throw Error('UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN chybí');
    _redis = new Redis({ url, token });
  }
  return _redis;
}

export const K = {
  guilds: 'pogxyz:guilds',
  guild: (id: string) => `pogxyz:guild:${id}`,
  warns: (gid: string) => `pogxyz:warns:${gid}`,
  tickets: (gid: string) => `pogxyz:tickets:${gid}`,
  modactions: (gid: string) => `pogxyz:modactions:${gid}`,
  modstats: (gid: string) => `pogxyz:modstats:${gid}`,
  growth: (gid: string) => `pogxyz:growth:${gid}`,
  membersnap: (gid: string) => `pogxyz:membersnap:${gid}`,
  msgstats: (gid: string) => `pogxyz:msgstats:${gid}`,
  control: 'pogxyz:control',
  status: 'pogxyz:status',
  errors: 'pogxyz:errors',
  blacklist: 'pogxyz:blacklist',
  ticketDeploy: 'pogxyz:ticketdeploy',
};

// Zařadí požadavek „nasaď panel do kanálu" do fronty, kterou bot pravidelně
// zpracovává (viz processTicketDeploys v index.js).
export type TicketDeployJob = { guildId: string; panelId: string; channelId: string; ts: number };
export async function enqueueTicketDeploy(job: TicketDeployJob): Promise<void> {
  const queue = (await redisClient().get<TicketDeployJob[]>(K.ticketDeploy)) ?? [];
  // Stejný panel ve frontě nahradíme (poslední přání platí), strop 50.
  const filtered = queue.filter((j) => !(j.guildId === job.guildId && j.panelId === job.panelId));
  filtered.push(job);
  await redisClient().set(K.ticketDeploy, filtered.slice(-50));
}

// ---------- Embed builder (dashboard → bot) ----------
// Web zařadí embed do fronty, bot ji zpracuje do ~12 s (processEmbedQueue).
export type EmbedField = { name: string; value: string; inline: boolean };
export type EmbedPayload = {
  color?: string;
  title?: string;
  description?: string;
  authorName?: string;
  authorIconUrl?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  footerText?: string;
  footerIconUrl?: string;
  fields?: EmbedField[];
};
export type EmbedSendJob = { guildId: string; channelId: string; embed: EmbedPayload; ts: number };
const EMBED_QUEUE_KEY = 'pogxyz:embedqueue';
export async function enqueueEmbedSend(job: EmbedSendJob): Promise<void> {
  const queue = (await redisClient().get<EmbedSendJob[]>(EMBED_QUEUE_KEY)) ?? [];
  queue.push(job);
  await redisClient().set(EMBED_QUEUE_KEY, queue.slice(-20));
}

// ---------- Staff sekce: stav bota, chyby, ovládání, blacklist ----------

export type BotStatus = {
  ts: number; up: number; guilds: number; ping: number; mem: number; cmds: number; maintenance: boolean;
};
export type BotError = { t: string; m: string };
export type BotControl = { mode?: 'on' | 'off'; cmd?: 'restart' | null; ackAt?: string };

export async function getBotStatus(): Promise<BotStatus | null> {
  try { return (await redisClient().get<BotStatus>(K.status)) ?? null; } catch { return null; }
}

// ---------- PogXyz Events (druhý bot) ----------
// Events bot si při startu ukládá vizitku do `pogevents:botinfo`
// (viz events-bot/index.js) — web z ní bere avatar a jméno.
export type EventsBotInfo = { id: string; username: string; avatar: string; updatedAt: number };
export async function getEventsBotInfo(): Promise<EventsBotInfo | null> {
  try { return (await redisClient().get<EventsBotInfo>('pogevents:botinfo')) ?? null; } catch { return null; }
}

// Staff sekce: stav, chyby a ovládání Events bota (stejný mechanismus
// jako hlavní bot, jen s prefixem pogevents:).
export type EventsStatus = BotStatus & { giveaways?: number };
export async function getEventsStatus(): Promise<EventsStatus | null> {
  try { return (await redisClient().get<EventsStatus>('pogevents:status')) ?? null; } catch { return null; }
}
export async function getEventsErrors(): Promise<BotError[]> {
  return readRetainedErrors('pogevents:errors');
}
export async function setEventsControl(patch: BotControl): Promise<void> {
  let cur: BotControl = {};
  try { cur = (await redisClient().get<BotControl>('pogevents:control')) ?? {}; } catch { /* výchozí */ }
  await redisClient().set('pogevents:control', { ...cur, ...patch });
}

// ---------- Early Access Hub ----------
// Feed pro předplatitele: oznámení zrcadlená botem z Discord kanálu
// (pogxyz:ea:announcements, plní bot) + příspěvky senior staffu z webu
// (pogxyz:ea:posts). Kanál oznámení nastavuje staff sekce.

export type EaFeedItem = {
  id: string;
  kind: 'discord' | 'staff';
  title?: string;
  content: string;
  authorId: string;
  authorName: string;
  authorAvatar: string | null;
  images: string[];
  createdAt: number;
};

const EA_ANNOUNCEMENTS_KEY = 'pogxyz:ea:announcements';
const EA_POSTS_KEY = 'pogxyz:ea:posts';
const EA_CHANNEL_KEY = 'pogxyz:ea:channel';

export async function getEaAnnouncements(): Promise<EaFeedItem[]> {
  try {
    const list = (await redisClient().get<EaFeedItem[]>(EA_ANNOUNCEMENTS_KEY)) ?? [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export async function getEaPosts(): Promise<EaFeedItem[]> {
  try {
    const list = (await redisClient().get<EaFeedItem[]>(EA_POSTS_KEY)) ?? [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export async function saveEaPosts(list: EaFeedItem[]): Promise<void> {
  await redisClient().set(EA_POSTS_KEY, list.slice(0, 40));
}
export type EaChannel = { channelId: string | null };
export async function getEaChannel(): Promise<EaChannel> {
  try {
    return (await redisClient().get<EaChannel>(EA_CHANNEL_KEY)) ?? { channelId: null };
  } catch {
    return { channelId: null };
  }
}
export async function setEaChannel(channelId: string | null): Promise<void> {
  await redisClient().set(EA_CHANNEL_KEY, { channelId });
}

// ---------- Application systém (nábory) ----------
// Formuláře náborů + přihlášky. Upravovat smí jen vyšší staff
// (SENIOR_STAFF_IDS), notifikace posílá hlavní bot přes frontu.

export type AppQuestion = {
  id: string;
  label: string;
  type: 'short' | 'long';
  required: boolean;
  placeholder?: string;
};
export type AppPage = { id: string; title: string; intro?: string; questions: AppQuestion[] };
export type AppForm = {
  coverImage?: string;
  id: string;
  title: string;
  emoji: string;
  description: string;
  open: boolean;
  pages: AppPage[];
  createdAt: number;
  updatedAt: number;
};
export type AppStatus = 'pending' | 'approved' | 'rejected';
export type AppSubmission = {
  questionSnapshot?: {id:string;label:string}[];
  reviewerId?: string;
  reviewerName?: string;
  notes?: {id:string;authorId:string;authorName:string;body:string;at:number}[];
  id: string;
  formId: string;
  userId: string;
  username: string;
  avatar: string | null; // plná URL avataru
  answers: Record<string, string>;
  status: AppStatus;
  createdAt: number;
  decidedAt?: number;
  decidedBy?: string;
};

const APPS_FORMS_KEY = 'pogxyz:apps:forms';
const appsSubsKey = (formId: string) => `pogxyz:apps:subs:${formId}`;
const APPS_NOTIFY_KEY = 'pogxyz:apps:notify';
const APPS_QUEUE_KEY = 'pogxyz:apps:queue';

export async function getAppForms(): Promise<AppForm[]> {
  try {
    const forms = (await redisClient().get<AppForm[]>(APPS_FORMS_KEY)) ?? [];
    return Array.isArray(forms) ? forms : [];
  } catch {
    return [];
  }
}
export async function saveAppForms(forms: AppForm[]): Promise<void> {
  await redisClient().set(APPS_FORMS_KEY, forms.slice(0, 10));
}
export async function getAppSubmissions(formId: string): Promise<AppSubmission[]> {
  try {
    const subs = (await redisClient().get<AppSubmission[]>(appsSubsKey(formId))) ?? [];
    return Array.isArray(subs) ? subs : [];
  } catch {
    return [];
  }
}
export async function saveAppSubmissions(formId: string, subs: AppSubmission[]): Promise<void> {
  await redisClient().set(appsSubsKey(formId), subs.slice(-200));
}
export async function deleteAppSubmissions(formId: string): Promise<void> {
  try { await redisClient().del(appsSubsKey(formId)); } catch { /* ticho */ }
}
export type AppsNotify = { channelId: string | null };
export async function getAppsNotify(): Promise<AppsNotify> {
  try { return (await redisClient().get<AppsNotify>(APPS_NOTIFY_KEY)) ?? { channelId: null }; } catch { return { channelId: null }; }
}
export async function setAppsNotify(cfg: AppsNotify): Promise<void> {
  await redisClient().set(APPS_NOTIFY_KEY, cfg);
}
/** Fronta úloh pro hlavního bota (oznámení, rozhodnutí, nástěnka, otevření). */
export type AppQueueItem =
  | { kind?: 'new'; subId: string; formTitle: string; userId: string; username: string; avatar: string | null; ts: number }
  | { kind: 'decision'; subId: string; formTitle: string; userId: string; username: string; avatar: string | null; decision: 'approved' | 'rejected'; deciderId: string; deciderName: string | null; ts: number }
  | { kind: 'board'; ts: number }
  | { kind: 'opened'; formId: string; formTitle: string; emoji: string; description: string; ts: number };
export async function enqueueAppNotification(item: AppQueueItem): Promise<void> {
  try {
    const queue = (await redisClient().get<AppQueueItem[]>(APPS_QUEUE_KEY)) ?? [];
    queue.push(item);
    await redisClient().set(APPS_QUEUE_KEY, queue.slice(-30));
  } catch {
    /* notifikace není kritická */
  }
}

/** Nástěnka náborů — kanál, kde bot udržuje přehledový embed (messageId si spravuje bot). */
export type AppsBoard = { channelId: string | null; messageId?: string | null };
const APPS_BOARD_KEY = 'pogxyz:apps:board';
export async function getAppsBoard(): Promise<AppsBoard> {
  try { return (await redisClient().get<AppsBoard>(APPS_BOARD_KEY)) ?? { channelId: null }; } catch { return { channelId: null }; }
}
export async function setAppsBoardChannel(channelId: string | null): Promise<void> {
  const cur = await getAppsBoard();
  // messageId zachováváme — patří botovi; při změně kanálu ho resetujeme.
  await redisClient().set(APPS_BOARD_KEY, { channelId, messageId: cur.channelId === channelId ? cur.messageId ?? null : null });
}

// ---------- Events dashboard (nastavení Events bota per server) ----------
export type EventsEcoConfig = {
  enabled: boolean; currency: string; currencyName: string; startBalance: number;
  dailyAmount: number; dailyStreakBonus: number; weeklyAmount: number;
  workMin: number; workMax: number; workCooldownMin: number;
  begMin: number; begMax: number; begCooldownMin: number;
  robEnabled: boolean; robChance: number; robMaxStealPct: number; robFinePct: number; robCooldownMin: number;
  betMin: number; betMax: number;
  dropsEnabled: boolean; dropMin: number; dropMax: number; dropChance: number; dropMinActive: number; dropCooldownMin: number; dropChannelIds: string[];
};
export const EVENTS_ECO_DEFAULTS: EventsEcoConfig = {
  enabled: true, currency: '🪙', currencyName: 'mincí', startBalance: 100,
  dailyAmount: 250, dailyStreakBonus: 25, weeklyAmount: 1500,
  workMin: 80, workMax: 240, workCooldownMin: 60,
  begMin: 5, begMax: 60, begCooldownMin: 5,
  robEnabled: true, robChance: 35, robMaxStealPct: 25, robFinePct: 20, robCooldownMin: 120,
  betMin: 10, betMax: 250_000,
  dropsEnabled: false, dropMin: 50, dropMax: 300, dropChance: 8, dropMinActive: 2, dropCooldownMin: 10, dropChannelIds: [],
};

export async function isEventsBotOnGuild(guildId: string): Promise<boolean> {
  try {
    const ids = await redisClient().smembers('pogxyz:guilds');
    return ids.map(String).includes(guildId);
  } catch {
    return false;
  }
}
export async function getEventsEco(guildId: string): Promise<EventsEcoConfig> {
  try {
    const raw = (await redisClient().get<Partial<EventsEcoConfig>>(`pogevents:eco:${guildId}`)) ?? {};
    return { ...EVENTS_ECO_DEFAULTS, ...raw, dropChannelIds: Array.isArray(raw.dropChannelIds) ? raw.dropChannelIds : [] };
  } catch {
    return { ...EVENTS_ECO_DEFAULTS };
  }
}
export async function saveEventsEco(guildId: string, patch: Partial<EventsEcoConfig>): Promise<void> {
  const raw = (await redisClient().get<Partial<EventsEcoConfig>>(`pogevents:eco:${guildId}`)) ?? {};
  await redisClient().set(`pogevents:eco:${guildId}`, { ...raw, ...patch });
}

export type EventsAchievementDef = {
  id: string; name: string; emoji: string; metric: string; target: number; reward: number; type: 'achievement' | 'daily';
};
export async function getEventsAchievements(guildId: string): Promise<EventsAchievementDef[] | null> {
  try {
    const raw = await redisClient().get<{ list?: EventsAchievementDef[] }>(`pogevents:achievements:${guildId}`);
    return raw && Array.isArray(raw.list) && raw.list.length ? raw.list : null;
  } catch {
    return null;
  }
}
export async function saveEventsAchievements(guildId: string, list: EventsAchievementDef[] | null): Promise<void> {
  if (list === null) await redisClient().del(`pogevents:achievements:${guildId}`);
  else await redisClient().set(`pogevents:achievements:${guildId}`, { list: list.slice(0, 30) });
}

export type EventsGuildSettings = {
  managerRoleId?: string | null; color?: string; emoji?: string; dmWinners?: boolean;
  logChannelId?: string | null; pingRoleId?: string | null; bonusRoles?: { roleId: string; extra: number }[];
  eventGiveRoleIds?: string[]; // role, které smí přidávat eventovou měnu příkazem /give
  eventRemoveRoleIds?: string[]; // role, které smí odebírat eventovou měnu příkazem /remove
  prefix?: string | null; // prefix textových příkazů (null = výchozí „e!")
};
export async function getEventsGuildSettings(guildId: string): Promise<EventsGuildSettings> {
  try { return (await redisClient().get<EventsGuildSettings>(`pogevents:guild:${guildId}`)) ?? {}; } catch { return {}; }
}
export async function saveEventsGuildSettings(guildId: string, patch: EventsGuildSettings): Promise<void> {
  const raw = (await redisClient().get<Record<string, unknown>>(`pogevents:guild:${guildId}`)) ?? {};
  await redisClient().set(`pogevents:guild:${guildId}`, { ...raw, ...patch });
}

// ---------- Sezónní eventy (event creator — Vánoce / Velikonoce / Halloween) ----------
// Server si z šablony vytvoří event: členové píšou nastavené fráze do kanálů
// a sbírají sezónní měnu; bot udržuje žebříčkový kanál. Dostupnost šablon
// globálně řídí staff (pogevents:seasonal:available).

export type SeasonalTemplateId = 'xmas' | 'easter' | 'halloween';
export type SeasonalTrigger = {
  id: string;
  phrase: string;
  match: 'exact' | 'contains';
  reward: number; // legacy fixed reward value; kept for compatibility
  rewardMin?: number; // inclusive lower bound for random reward
  rewardMax?: number; // inclusive upper bound for random reward
  cooldownMin: number; // 0 = bez cooldownu
};
export type SeasonalLeaderboard = {
  channelId: string | null;
  title: string;
  color: string; // #hex
  style: 'festive' | 'classic' | 'minimal';
  top: number; // kolik míst se ukazuje
  showBars: boolean; // ▰▱ progress bary
  updateMin: number; // jak často bot embed obnovuje
  footerText: string;
};
export type SeasonalEvent = {
  id: string;
  template: SeasonalTemplateId;
  startsAt?: number | null;
  endsAt?: number | null;
  dailyCap?: number;
  enabled: boolean;
  name: string;
  currencyEmoji: string;
  currencyName: string;
  reactEmoji: string; // reakce bota na odměněnou zprávu ('' = žádná)
  channelIds: string[]; // prázdné = všechny kanály
  giveRoleIds?: string[]; // role, které smí přidávat měnu přes /give pro tento konkrétní event
  removeRoleIds?: string[]; // role, které smí odebírat měnu přes /remove pro tento konkrétní event
  triggers: SeasonalTrigger[];
  leaderboard: SeasonalLeaderboard;
};
export type SeasonalConfig = { events: SeasonalEvent[] };
export type SeasonalAvailability = Record<SeasonalTemplateId, boolean>;

const SEASONAL_AVAILABLE_KEY = 'pogevents:seasonal:available';
const SEASONAL_ACTIVE_KEY = 'pogevents:seasonalactive';
const seasonalKey = (gid: string) => `pogevents:seasonal:${gid}`;

export const SEASONAL_AVAILABILITY_DEFAULT: SeasonalAvailability = { xmas: true, easter: true, halloween: true };

export async function getSeasonalConfig(guildId: string): Promise<SeasonalConfig> {
  try {
    const raw = await redisClient().get<SeasonalConfig>(seasonalKey(guildId));
    return raw && Array.isArray(raw.events) ? raw : { events: [] };
  } catch {
    return { events: [] };
  }
}
export async function saveSeasonalConfig(guildId: string, cfg: SeasonalConfig): Promise<void> {
  await redisClient().set(seasonalKey(guildId), { events: cfg.events.slice(0, 6) });
  // Set serverů se sezónními eventy — bot podle něj obnovuje žebříčky.
  try {
    if (cfg.events.length) await redisClient().sadd(SEASONAL_ACTIVE_KEY, guildId);
    else await redisClient().srem(SEASONAL_ACTIVE_KEY, guildId);
  } catch {
    /* bot si poradí i bez setu při dalším uložení */
  }
}
export async function getSeasonalAvailability(): Promise<SeasonalAvailability> {
  try {
    const raw = await redisClient().get<Partial<SeasonalAvailability>>(SEASONAL_AVAILABLE_KEY);
    return { ...SEASONAL_AVAILABILITY_DEFAULT, ...(raw ?? {}) };
  } catch {
    return { ...SEASONAL_AVAILABILITY_DEFAULT };
  }
}
export async function setSeasonalAvailability(av: SeasonalAvailability): Promise<void> {
  await redisClient().set(SEASONAL_AVAILABLE_KEY, av);
}

/** Seznam serverů, na kterých je Events bot (pogevents:guilds + configy). */
export async function getEventsBotGuilds(): Promise<BotGuild[]> {
  try {
    const ids = await redisClient().smembers('pogevents:guilds');
    const items = await Promise.all(
      ids.map(async (id) => {
        const g = await redisClient().get<{ name?: string | null; icon?: string | null }>(`pogevents:guild:${id}`).catch(() => null);
        return { id: String(id), name: g?.name ?? null, icon: g?.icon ?? null };
      }),
    );
    return items.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  } catch {
    return [];
  }
}
export async function getBotErrors(): Promise<BotError[]> {
  return readRetainedErrors(K.errors);
}
export async function getControl(): Promise<BotControl> {
  try { return (await redisClient().get<BotControl>(K.control)) ?? {}; } catch { return {}; }
}
export async function setControl(patch: BotControl): Promise<void> {
  const cur = await getControl();
  await redisClient().set(K.control, { ...cur, ...patch });
}
export type BotGuild = { id: string; name: string | null; icon: string | null };
/** Seznam serverů, na kterých bot je (z Redis setu + uložených configů). */
export async function getBotGuilds(): Promise<BotGuild[]> {
  try {
    const ids = await redisClient().smembers(K.guilds);
    const items = await Promise.all(
      ids.map(async (id) => {
        const g = await redisClient().get<GuildConfig>(K.guild(id)).catch(() => null);
        return { id, name: g?.name ?? null, icon: g?.icon ?? null };
      }),
    );
    return items.sort((a, b) => (a.name ?? 'zzz').localeCompare(b.name ?? 'zzz'));
  } catch {
    return [];
  }
}

export async function getBlacklist(): Promise<{ id: string; name: string | null }[]> {
  try {
    const ids = await redisClient().smembers(K.blacklist);
    const named = await Promise.all(
      ids.map(async (id) => {
        const g = await redisClient().get<GuildConfig>(K.guild(id)).catch(() => null);
        return { id, name: g?.name ?? null };
      }),
    );
    return named.sort((a, b) => a.id.localeCompare(b.id));
  } catch { return []; }
}
export async function addToBlacklist(id: string): Promise<void> {
  await redisClient().sadd(K.blacklist, id);
}
export async function removeFromBlacklist(id: string): Promise<void> {
  await redisClient().srem(K.blacklist, id);
}

export type TicketQuestion = {
  id: string;
  label: string;
  style: 'short' | 'paragraph';
  required: boolean;
  placeholder?: string;
  max?: number;
};
export type TicketEmbed = {
  color?: string;
  title?: string;
  description?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  footerText?: string;
  footerIconUrl?: string;
};
export type TicketType = {
  id: string;
  name: string;
  emoji?: string;
  buttonStyle: 'primary' | 'secondary' | 'success' | 'danger';
  categoryId: string | null;
  supportRoleId: string | null;
  logChannelId?: string | null;
  welcome?: string;
  embed?: TicketEmbed;
  questions: TicketQuestion[];
  allowedRoles?: string[]; // když neprázdné, jen tyto role smí otevřít
  blockedRoles?: string[]; // tyto role nesmí otevřít
};
export type TicketPanel = {
  id: string;
  title: string;
  description: string;
  color?: string;
  typeIds: string[];
  channelId?: string | null;
  messageId?: string | null;
};
export type SupportDay = { closed: boolean; from: string; to: string };
export type SupportHours = {
  enabled: boolean;
  timezone: string;
  days: SupportDay[]; // 7 položek, Po–Ne
  message: string;
};
export type TicketsConfig = {
  enabled: boolean;
  types: TicketType[];
  panels: TicketPanel[];
  allowRename?: boolean;
  closePermission?: 'everyone' | 'support';
  autoCloseHours?: number;
  supportHours?: SupportHours;
};

export type AutoAction = {
  warns: number;
  action: 'mute' | 'kick' | 'ban';
  durationMin?: number;
};
export type ModerationConfig = {
  autoActions: AutoAction[];
};

export type AutomodRules = {
  attachments?: number; // 0 = disabled; otherwise maximum attachments per message
  maxLength?: number; // 0 = disabled; otherwise maximum normalized Unicode characters
  invites: boolean;
  links: boolean;
  everyone: boolean;
  duplicate: boolean;
  zalgo: boolean;
  massMention: number; // 0 = vypnuto
  emoji: number; // 0 = vypnuto (max emotikonů)
  newlines: number; // 0 = vypnuto (max řádků)
  spam: { messages: number; seconds: number };
  caps: number; // 0 = vypnuto (jinak % velkých písmen)
  badWords: string[];
};
export type AutomodConfig = {
  mode?: 'enforce' | 'monitor'; // missing = enforce for existing server settings
  duplicateScope?: 'server' | 'channel'; // missing = server (existing behaviour)
  scanEdits?: boolean; allowedDomains?: string[];
  duplicateWindowSec?: number; duplicateLimit?: number;
  punishmentThreshold?: number; violationWindowSec?: number; actionCooldownSec?: number;
  enabled: boolean;
  action: 'delete' | 'warn' | 'mute';
  muteMinutes: number;
  ignoredRoles: string[];
  ignoredChannels: string[];
  rules: AutomodRules;
};
export type AntiRaidConfig = {
  enabled: boolean;
  mode: 'monitor' | 'enforce';
  alertChannelId: string | null;
  joinThreshold: number;
  joinWindowSec: number;
  minAccountAgeDays: number;
  timeoutMinutes: number;
  incidentCooldownSec: number;
  maxActionsPerIncident: number;
};

export type LevelRoleReward = { level: number; roleId: string };
export type LevelXpBoostRole = { roleId: string; multiplier: number };
export type LevelingConfig = {
  enabled: boolean;
  xpPerMessage: number;
  cooldownSec: number;
  announce: boolean;
  levelUpMessage: string;
  levelUpChannelId: string | null;
  roleRewards: LevelRoleReward[];
  xpBoostRoles?: LevelXpBoostRole[];
  ignoredChannels: string[];
  noXpRoles: string[];
};

// Dočasné hlasové kanály (join-to-create) — člen vleze do hub kanálu,
// bot mu vytvoří vlastní kanál a po vyprázdnění ho smaže.
export type TempVoiceConfig = {
  enabled: boolean;
  hubChannelId: string | null;
  categoryId: string | null; // null = kategorie hub kanálu
  nameTemplate: string; // {user}, {count}
  userLimit: number; // 0 = bez limitu
};

// Per-server správa příkazů: vypnutí + black-/whitelist rolí. Ukládají se
// jen příkazy s nastavením (výchozí = zapnuto pro všechny).
export type CommandOverride = {
  enabled: boolean;
  mode: 'none' | 'blacklist' | 'whitelist';
  roles: string[];
};
export type CommandsConfig = Record<string, CommandOverride>;

export type UtilityConfig = {
  remindersEnabled?: boolean;
  afkEnabled?: boolean;
};

// Starboard — síň slávy pro zprávy s dostatkem ⭐ reakcí.
export type StarboardConfig = {
  enabled: boolean;
  channelId: string | null;
  emoji: string;
  threshold: number;
  allowSelf: boolean;
  ignoredChannelIds: string[];
};

export type QodConfig = { enabled: boolean; channelId: string | null; time: string; timeZone: string };
export type BoostConfig = { enabled: boolean; channelId: string | null; title: string; description: string; color: string; imageUrl?: string | null };
export type MusicConfig = {
  enabled: boolean;
  commandChannelId: string | null;
  djRoleId: string | null;
  maxQueueSize: number;
  allowLinks: boolean;
};
export type StaffShiftsConfig = {
  enabled: boolean;
  aTeamRoleId: string | null;
  shiftRoleId: string | null;
  logChannelId: string | null;
  boardChannelId: string | null;
  announcementEnabled: boolean;
  announcementChannelId: string | null;
};

// Návrhy (suggestions) — zrcadlí Main Bot/suggestions.js.
export type SuggestionsConfig = {
  enabled: boolean;
  channelId: string | null;
  reviewChannelId: string | null;
  archiveChannelId: string | null;
  managerRoleIds: string[];
  blockedRoleIds: string[];
  allowAnonymous: boolean;
  allowSelfVote: boolean;
  createThreads: boolean;
  convertMessages: boolean;
  dmAuthor: boolean;
  lockVotesOnDecision: boolean;
  requireReason: boolean;
  cooldownMinutes: number;
  minLength: number;
  maxLength: number;
};
export type SuggestionStatus = 'review' | 'open' | 'considering' | 'approved' | 'denied' | 'implemented';
export type SuggestionItem = {
  n: number;
  authorId: string;
  authorTag: string | null;
  anonymous: boolean;
  content: string;
  status: SuggestionStatus;
  createdAt: number;
  reason: string | null;
  channelId: string | null;
  messageId: string | null;
  up: number;
  down: number;
};

// Sledování pozvánek — zrcadlí Main Bot/invite-tracker.js.
export type InvitesConfig = {
  enabled: boolean;
  logChannelId: string | null;
  fakeAccountDays: number;
  countLeaves: boolean;
  rewards: { invites: number; roleId: string }[];
};

// Uvítací obrázek — zrcadlí Main Bot/welcome-card.js.
export type WelcomeCardTheme = 'aurora' | 'midnight' | 'sunset' | 'forest' | 'halloween' | 'custom';
export type WelcomeCardConfig = {
  enabled: boolean;
  theme: WelcomeCardTheme;
  backgroundUrl: string | null;
  accentColor: string | null;
  overline: string;
  title: string;
  subtitle: string;
};

// Pogxyz Shield (AI moderace) — zrcadlí Main Bot/ai-shield.js.
export type ShieldCategory = 'threat' | 'harassment' | 'hate' | 'self_harm' | 'sexual' | 'doxxing' | 'scam';
export type ShieldAction = 'log' | 'delete' | 'timeout' | 'care';
export type AiShieldConfig = {
  enabled: boolean;
  consent: { at: number; by: string } | null;
  sensitivity: 'relaxed' | 'balanced' | 'strict';
  categories: Record<ShieldCategory, { enabled: boolean; action: ShieldAction }>;
  timeoutMinutes: number;
  alertChannelId: string | null;
  alertRoleId: string | null;
  notifyUser: boolean;
  allowAppeals: boolean;
  careMode: boolean;
  deescalation: boolean;
  exemptRoleIds: string[];
  exemptChannelIds: string[];
  retentionDays: 7 | 14 | 30;
  dailyLimit: number;
};
export type ShieldIncident = {
  id: string;
  source: 'ai' | 'local';
  userId: string;
  channelId: string;
  category: ShieldCategory | 'spam' | 'none';
  severity: number;
  confidence: 'low' | 'medium' | 'high';
  reasonCs: string;
  reasonEn: string;
  action: ShieldAction | 'review' | 'none';
  excerpt: string;
  createdAt: number;
  feedback: 'ok' | 'fp' | null;
  appealed: boolean;
};

export type GuildConfig = {
  aiShield?: AiShieldConfig;
  suggestions?: SuggestionsConfig;
  invites?: InvitesConfig;
  welcomeCard?: WelcomeCardConfig;
  verification?: import('./verification').VerificationConfig;
  loa?: import('./loa').LoaConfig;
  id: string;
  name?: string;
  icon?: string | null;
  modLogChannelId?: string | null;
  moderatorRoleId?: string | null;
  moderation?: ModerationConfig;
  automod?: AutomodConfig;
  antiRaid?: AntiRaidConfig;
  leveling?: LevelingConfig;
  starboard?: StarboardConfig;
  qod?: QodConfig;
  boostAnnouncement?: BoostConfig;
  music?: MusicConfig;
  staffShifts?: StaffShiftsConfig;
  tempVoice?: TempVoiceConfig;
  commands?: CommandsConfig;
  utilities?: UtilityConfig;
  youtube?: import('./youtube').YouTubeConfig;
  ticketCategoryId?: string | null;
  ticketSupportRole?: string | null;
  ticketLogChannelId?: string | null;
  ticketWelcome?: string | null;
  ticketsEnabled?: boolean;
  tickets?: TicketsConfig;
  prefix?: string | null;
  botLang?: 'cs' | 'en';
  onboarded?: boolean;
  welcomeChannelId?: string | null;
  welcomeMessage?: string | null;
  leaveChannelId?: string | null;
  leaveMessage?: string | null;
  autoroleId?: string | null;
  updatedAt?: string;
};

export type ModAction = {
  id: string;
  type: string;
  targetId?: string;
  targetTag?: string;
  moderatorId?: string;
  reason?: string;
  createdAt: string;
};

/** Detailní seznam serverů, kde bot je (pro staff sekci). */
export async function getBotGuildsDetailed(): Promise<{ id: string; name: string | null; icon: string | null }[]> {
  try {
    const ids = await redisClient().smembers(K.guilds);
    const list = await Promise.all(
      ids.map(async (id) => {
        const g = await redisClient().get<GuildConfig>(K.guild(id)).catch(() => null);
        return { id, name: g?.name ?? null, icon: g?.icon ?? null };
      }),
    );
    return list.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  } catch {
    return [];
  }
}

export async function getBotGuildIds(): Promise<string[]> {
  try {
    return await redisClient().smembers(K.guilds);
  } catch {
    return [];
  }
}

export async function getGuildConfig(id: string): Promise<GuildConfig | null> {
  try {
    return (await redisClient().get<GuildConfig>(K.guild(id))) ?? null;
  } catch {
    return null;
  }
}

/** Posledních N návrhů s počty hlasů + souhrn stavů (pro dashboard). */
export async function getSuggestionsOverview(guildId: string, limit = 20): Promise<{ total: number; items: SuggestionItem[]; byStatus: Record<SuggestionStatus, number> }> {
  const byStatus: Record<SuggestionStatus, number> = { review: 0, open: 0, considering: 0, approved: 0, denied: 0, implemented: 0 };
  try {
    const r = redisClient();
    const total = Number(await r.get<number>(`pogxyz:sugg:${guildId}:seq`)) || 0;
    if (!total) return { total: 0, items: [], byStatus };
    const ids = Array.from({ length: Math.min(limit, total) }, (_, i) => total - i);
    const p = r.pipeline();
    for (const n of ids) {
      p.get(`pogxyz:sugg:${guildId}:${n}`);
      p.scard(`pogxyz:sugg:${guildId}:${n}:up`);
      p.scard(`pogxyz:sugg:${guildId}:${n}:down`);
    }
    const res = await p.exec<unknown[]>();
    const items: SuggestionItem[] = [];
    ids.forEach((_, i) => {
      const raw = res[i * 3] as Omit<SuggestionItem, 'up' | 'down'> | null;
      if (!raw || typeof raw !== 'object') return;
      items.push({ ...raw, up: Number(res[i * 3 + 1]) || 0, down: Number(res[i * 3 + 2]) || 0 });
    });
    for (const item of items) if (item.status in byStatus) byStatus[item.status] += 1;
    return { total, items, byStatus };
  } catch {
    return { total: 0, items: [], byStatus };
  }
}

/** Pogxyz Shield: souhrn za 14 dní (jen počty, bez obsahu) + poslední případy (zkrácené úryvky s TTL). */
export async function getShieldOverview(guildId: string): Promise<{ days: { date: string; total: number }[]; totals: Record<string, number>; usedToday: number; incidents: ShieldIncident[] }> {
  const empty = { days: [], totals: {}, usedToday: 0, incidents: [] };
  try {
    const r = redisClient();
    const dates = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 86_400_000).toISOString().slice(0, 10));
    const p = r.pipeline();
    for (const d of dates) p.hgetall(`pogxyz:ai:${guildId}:stats:${d}`);
    p.get(`pogxyz:ai:${guildId}:calls:${dates[dates.length - 1]}`);
    p.lrange(`pogxyz:ai:${guildId}:recent`, 0, 19);
    const res = await p.exec<unknown[]>();
    const totals: Record<string, number> = {};
    const CATS = ['threat', 'harassment', 'hate', 'self_harm', 'sexual', 'doxxing', 'scam'];
    const days = dates.map((date, i) => {
      const h = (res[i] as Record<string, number | string> | null) ?? {};
      let total = 0;
      for (const [k, v] of Object.entries(h)) {
        totals[k] = (totals[k] ?? 0) + (Number(v) || 0);
        if (CATS.includes(k)) total += Number(v) || 0;
      }
      return { date, total };
    });
    const usedToday = Number(res[dates.length]) || 0;
    const ids = ((res[dates.length + 1] as string[] | null) ?? []).filter((id) => /^[a-f0-9]{12}$/.test(id));
    const items = ids.length ? await r.mget<(ShieldIncident | null)[]>(...ids.map((id) => `pogxyz:ai:${guildId}:inc:${id}`)) : [];
    return { days, totals, usedToday, incidents: items.filter((x): x is ShieldIncident => !!x && typeof x === 'object') };
  } catch {
    return empty;
  }
}

/** Okamžitý výmaz všech případů a statistik Shieldu daného serveru (právo na výmaz). */
export async function purgeShieldData(guildId: string): Promise<number> {
  const r = redisClient();
  let cursor = '0';
  let removed = 0;
  do {
    const [next, keys] = await r.scan(cursor, { match: `pogxyz:ai:${guildId}:*`, count: 200 });
    if (keys.length) removed += await r.del(...keys);
    cursor = String(next);
  } while (cursor !== '0');
  return removed;
}

/** Žebříček pozvánek (top N) s rozpadem příchodů/odchodů/falešných/bonusu. */
export async function getInviteLeaderboard(guildId: string, limit = 10): Promise<{ id: string; total: number; joins: number; left: number; fake: number; bonus: number }[]> {
  try {
    const r = redisClient();
    const raw = await r.zrange<(string | number)[]>(`pogxyz:inv:${guildId}:top`, 0, limit - 1, { rev: true, withScores: true });
    const rows: { id: string; total: number }[] = [];
    for (let i = 0; i < raw.length; i += 2) rows.push({ id: String(raw[i]), total: Number(raw[i + 1]) || 0 });
    if (!rows.length) return [];
    const fields = rows.flatMap(({ id }) => [`${id}:j`, `${id}:l`, `${id}:f`, `${id}:b`]);
    const stats = (await r.hmget<Record<string, number | null>>(`pogxyz:inv:${guildId}:stats`, ...fields)) ?? {};
    const num = (key: string) => Number(stats[key] ?? 0) || 0;
    return rows.map(({ id, total }) => ({ id, total, joins: num(`${id}:j`), left: num(`${id}:l`), fake: num(`${id}:f`), bonus: num(`${id}:b`) }));
  } catch {
    return [];
  }
}

export async function saveGuildConfig(id: string, patch: Partial<GuildConfig>): Promise<GuildConfig> {
  const existing = (await redisClient().get<GuildConfig>(K.guild(id))) ?? { id };
  const merged: GuildConfig = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
  await redisClient().set(K.guild(id), merged);
  return merged;
}

export type GuildStats = {
  warnings: number;
  openTickets: number;
  totalTickets: number;
  recentActions: ModAction[];
};

export type ModStats = {
  byDay: { date: string; total: number }[]; // posledních 14 dní
  byType: { type: string; count: number }[];
  total: number;
};

/** Agregované moderační statistiky pro grafy (z denního počítadla). */
export async function getModStats(id: string): Promise<ModStats> {
  let raw: Record<string, Record<string, number>> = {};
  try {
    raw = (await redisClient().get<Record<string, Record<string, number>>>(K.modstats(id))) ?? {};
  } catch {
    raw = {};
  }
  const byDay: { date: string; total: number }[] = [];
  const typeTotals: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    const dayData = raw[d] ?? {};
    let total = 0;
    for (const [t, n] of Object.entries(dayData)) {
      total += n;
      typeTotals[t] = (typeTotals[t] ?? 0) + n;
    }
    byDay.push({ date: d, total });
  }
  const byType = Object.entries(typeTotals)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);
  const total = byType.reduce((s, x) => s + x.count, 0);
  return { byDay, byType, total };
}

export type ServerStats = {
  days: string[];
  members: (number | null)[];
  joins: number[];
  leaves: number[];
  messages: number[];
  totalJoins: number;
  totalLeaves: number;
  totalMessages: number;
  netGrowth: number;
  hasData: boolean;
};

/** Statistiky serveru za posledních 14 dní — růst, členové, zprávy. */
export async function getServerStats(id: string): Promise<ServerStats> {
  const safeGet = async <T,>(key: string): Promise<T> => {
    try {
      return ((await redisClient().get<T>(key)) ?? ({} as T)) as T;
    } catch {
      return {} as T;
    }
  };
  const [growth, snap, msg] = await Promise.all([
    safeGet<Record<string, { joins: number; leaves: number }>>(K.growth(id)),
    safeGet<Record<string, number>>(K.membersnap(id)),
    safeGet<Record<string, number>>(K.msgstats(id)),
  ]);

  const days: string[] = [];
  const members: (number | null)[] = [];
  const joins: number[] = [];
  const leaves: number[] = [];
  const messages: number[] = [];
  let lastKnownMembers: number | null = null;

  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    days.push(d);
    if (typeof snap[d] === 'number') lastKnownMembers = snap[d];
    members.push(lastKnownMembers); // dopředné vyplnění známou hodnotou
    joins.push(growth[d]?.joins ?? 0);
    leaves.push(growth[d]?.leaves ?? 0);
    messages.push(msg[d] ?? 0);
  }

  const totalJoins = joins.reduce((s, x) => s + x, 0);
  const totalLeaves = leaves.reduce((s, x) => s + x, 0);
  const totalMessages = messages.reduce((s, x) => s + x, 0);
  const hasData = totalJoins + totalLeaves + totalMessages > 0 || members.some((m) => m !== null);

  return { days, members, joins, leaves, messages, totalJoins, totalLeaves, totalMessages, netGrowth: totalJoins - totalLeaves, hasData };
}

// Rozšířené statistiky (bot: voicestats/hourstats/chanstats, plní se od
// nasazení verze s temp voice — starší dny budou prázdné).
export type ActivityStats = {
  voiceMinutes: number[]; // člověko-minuty ve voice per den (zarovnáno s days)
  totalVoiceMinutes: number;
  hoursUtc: number[]; // 24 hodnot — zprávy podle hodiny dne (UTC, klient posune)
  topChannels: { id: string; count: number }[]; // top kanály za 14 dní
  hasData: boolean;
};

export async function getActivityStats(id: string): Promise<ActivityStats> {
  const safeGet = async <T,>(key: string): Promise<T> => {
    try {
      return ((await redisClient().get<T>(key)) ?? ({} as T)) as T;
    } catch {
      return {} as T;
    }
  };
  const [voice, hours, chans] = await Promise.all([
    safeGet<Record<string, number>>(`pogxyz:voicestats:${id}`),
    safeGet<Record<string, Record<string, number>>>(`pogxyz:hourstats:${id}`),
    safeGet<Record<string, Record<string, number>>>(`pogxyz:chanstats:${id}`),
  ]);

  const voiceMinutes: number[] = [];
  const hoursUtc = Array(24).fill(0) as number[];
  const chanTotals: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    voiceMinutes.push(voice[d] ?? 0);
    for (const [h, n] of Object.entries(hours[d] ?? {})) {
      const idx = Number(h);
      if (idx >= 0 && idx < 24) hoursUtc[idx] += n;
    }
    for (const [cid, n] of Object.entries(chans[d] ?? {})) chanTotals[cid] = (chanTotals[cid] ?? 0) + n;
  }
  const totalVoiceMinutes = voiceMinutes.reduce((s, x) => s + x, 0);
  const topChannels = Object.entries(chanTotals)
    .map(([cid, count]) => ({ id: cid, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const hasData = totalVoiceMinutes > 0 || hoursUtc.some((x) => x > 0) || topChannels.length > 0;
  return { voiceMinutes, totalVoiceMinutes, hoursUtc, topChannels, hasData };
}

export async function getGuildStats(id: string): Promise<GuildStats> {
  try {
    const [warns, tickets, actions] = await Promise.all([
      redisClient().get<any[]>(K.warns(id)),
      redisClient().get<any[]>(K.tickets(id)),
      redisClient().get<ModAction[]>(K.modactions(id)),
    ]);
    const ticketList = tickets ?? [];
    return {
      warnings: (warns ?? []).length,
      openTickets: ticketList.filter((t) => t.status === 'OPEN').length,
      totalTickets: ticketList.length,
      recentActions: (actions ?? []).slice(0, 8),
    };
  } catch {
    return { warnings: 0, openTickets: 0, totalTickets: 0, recentActions: [] };
  }
}

async function readRetainedErrors(key:string):Promise<BotError[]>{try{const raw=await redisClient().eval<string[],string|BotError[]>(ERROR_LOG_LUA,[key],[new Date(Date.now()-30*86400000).toISOString(),'']);const rows=typeof raw==='string'?JSON.parse(raw):raw;return Array.isArray(rows)?rows:[];}catch{return [];}}
