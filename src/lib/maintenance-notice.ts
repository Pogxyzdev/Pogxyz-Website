export const NOTICE_KEY = 'pogxyz:maintenance:notice:v1';
export const NOTICE_TYPES = ['full', 'partial', 'services'] as const;
export type NoticeType = typeof NOTICE_TYPES[number];
export type MaintenanceNotice = {
  revision: string;
  active: boolean;
  type: NoticeType;
  detailCs: string;
  detailEn: string;
  updatedAt: number;
};
export const EMPTY_NOTICE: MaintenanceNotice = { revision: 'initial', active: false, type: 'full', detailCs: '', detailEn: '', updatedAt: 0 };
export const NOTICE_COPY = {
  cs: {
    full: { title: 'Úplná údržba bota', text: 'Pogxyz je po dobu údržby nedostupný. Příkazy ani ostatní funkce bota nebudou fungovat.' },
    partial: { title: 'Částečná údržba bota', text: 'Některé funkce Pogxyz jsou dočasně nedostupné. Ostatní části bota mohou fungovat běžně.' },
    services: { title: 'Údržba dalších služeb', text: 'Probíhá údržba souvisejících služeb, například hostingu. Může ovlivnit dostupnost Pogxyz.' },
  },
  en: {
    full: { title: 'Full bot maintenance', text: 'Pogxyz is unavailable during maintenance. Commands and all other bot features will not work.' },
    partial: { title: 'Partial bot maintenance', text: 'Some Pogxyz features are temporarily unavailable. Other parts of the bot may continue to work normally.' },
    services: { title: 'Related services maintenance', text: 'Related services, such as hosting, are undergoing maintenance. This may affect Pogxyz availability.' },
  },
} as const;

export function parseNotice(value: unknown): MaintenanceNotice {
  if (value === null) return { ...EMPTY_NOTICE };
  if (!value || typeof value !== 'object') throw Error('Invalid notice');
  const n = value as MaintenanceNotice;
  if (typeof n.revision !== 'string' || !/^[\w-]{1,80}$/.test(n.revision) || typeof n.active !== 'boolean' || !NOTICE_TYPES.includes(n.type) ||
    typeof n.detailCs !== 'string' || typeof n.detailEn !== 'string' || n.detailCs.length > 600 || n.detailEn.length > 600 ||
    !Number.isFinite(n.updatedAt) || n.updatedAt < 0) throw Error('Invalid notice');
  // Only these public fields may leave the server.
  return { revision: n.revision, active: n.active, type: n.type, detailCs: n.detailCs, detailEn: n.detailEn, updatedAt: n.updatedAt };
}
