'use client';
import { ResourceSelect } from '@/components/ResourceSelect';
import { useState, useTransition } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { saveInvitesAction, type FeatureResult } from './community-actions';
import { Section, SettingRow, SwitchRow, NumInput, SaveBar, StatusPill } from './FeatureControls';
import { IconMail, IconShield, IconGift, IconTrophy, IconPlus, IconX } from '@/components/icons';
import type { InvitesConfig as IConfig } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

const DEFAULTS: IConfig = { enabled: false, logChannelId: null, fakeAccountDays: 7, countLeaves: true, rewards: [] };

const T = {
  cs: {
    title: 'Sledování pozvánek', sub: 'Bot pozná, kdo koho pozval, vede žebříček nejlepších zvačů a umí za pozvánky rozdávat role.',
    master: 'Sledování zapnuté', masterHint: 'Bot potřebuje oprávnění Spravovat server, aby viděl pozvánky.',
    counting: 'Jak se počítá', countingSub: 'Pravidla, která drží žebříček férový.',
    log: 'Kanál pro log příchodů', logHint: 'Kdo přišel, přes čí pozvánku a kolik jich teď má.', none: '— bez logu —',
    fake: 'Falešné účty', fakeHint: 'Účty mladší než tento počet dní se nezapočítají (0 = počítat vše).', days: 'dní',
    leaves: 'Odečítat odchody', leavesHint: 'Když pozvaný člen odejde, pozvánka se zvačovi odečte.',
    rewards: 'Odměny za pozvánky', rewardsSub: 'Role, kterou člen dostane po dosažení počtu pozvánek. Bot musí mít roli výš než odměny.',
    addReward: 'Přidat odměnu', noRewards: 'Zatím bez odměn — přidej první, ať má zvaní smysl. 🎁', invitesLabel: 'pozvánek', role: '— vyber roli —', remove: 'Odebrat odměnu',
    board: 'Žebříček', boardSub: 'Top 10 zvačů na serveru. Stejný žebříček ukáže /invites top.',
    empty: 'Zatím nikdo nikoho nepozval', emptyHint: 'Po zapnutí se počítají nové příchody.',
    joins: 'příchody', left: 'odešli', fakeShort: 'falešné', bonus: 'bonus',
    placeholders: 'Do uvítací zprávy můžeš přidat {inviter} (kdo pozval) a {invites} (kolik pozvánek má).',
    save: 'Uložit pozvánky', saving: 'Ukládám…', on: 'Zapnuto', off: 'Vypnuto',
  },
  en: {
    title: 'Invite tracking', sub: 'The bot knows who invited whom, keeps a top inviters leaderboard and can hand out roles for invites.',
    master: 'Tracking enabled', masterHint: 'The bot needs the Manage Server permission to see invites.',
    counting: 'Counting', countingSub: 'Rules that keep the leaderboard fair.',
    log: 'Join log channel', logHint: 'Who joined, whose invite they used and the new total.', none: '— no log —',
    fake: 'Fake accounts', fakeHint: 'Accounts younger than this many days are not counted (0 = count all).', days: 'days',
    leaves: 'Subtract leaves', leavesHint: 'When an invited member leaves, the inviter loses that invite.',
    rewards: 'Invite rewards', rewardsSub: 'A role members get after reaching an invite count. The bot’s role must be above the rewards.',
    addReward: 'Add reward', noRewards: 'No rewards yet — add one to make inviting worth it. 🎁', invitesLabel: 'invites', role: '— pick a role —', remove: 'Remove reward',
    board: 'Leaderboard', boardSub: 'Top 10 inviters on this server. /invites top shows the same list.',
    empty: 'Nobody has invited anyone yet', emptyHint: 'New joins are counted once tracking is on.',
    joins: 'joins', left: 'left', fakeShort: 'fake', bonus: 'bonus',
    placeholders: 'Your welcome message can use {inviter} (who invited) and {invites} (their invite count).',
    save: 'Save invites', saving: 'Saving…', on: 'On', off: 'Off',
  },
} as const;

type Row = { id: string; total: number; joins: number; left: number; fake: number; bonus: number; name: string; avatar: string };

export function InvitesConfig({ guildId, initial, textChannels, roles, lang, leaderboard }: {
  guildId: string;
  initial: IConfig | undefined;
  textChannels: { id: string; name: string }[];
  roles: { id: string; name: string }[];
  lang: Locale;
  leaderboard: Row[];
}) {
  const t = T[lang];
  const reduced = useReducedMotion();
  const [cfg, setCfg] = useState<IConfig>({ ...DEFAULTS, ...(initial ?? {}), rewards: initial?.rewards ?? [] });
  const [status, setStatus] = useState<FeatureResult | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<IConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const setReward = (i: number, patch: Partial<IConfig['rewards'][number]>) => set({ rewards: cfg.rewards.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const addReward = () => {
    const last = cfg.rewards[cfg.rewards.length - 1]?.invites ?? 0;
    set({ rewards: [...cfg.rewards, { invites: last ? last * 2 : 5, roleId: '' }] });
  };
  const save = () => startTransition(async () => setStatus(await saveInvitesAction(guildId, { ...cfg, rewards: cfg.rewards.filter((r) => r.roleId) })));
  const medals = ['🥇', '🥈', '🥉'];
  const max = Math.max(1, ...leaderboard.map((r) => r.total));

  return (
    <div className="space-y-5">
      <Section icon={<IconMail width={18} height={18} />} title={t.title} description={t.sub} tone="accent"
        actions={<StatusPill on={cfg.enabled}>{cfg.enabled ? t.on : t.off}</StatusPill>}>
        <SwitchRow title={t.master} description={t.masterHint} on={cfg.enabled} onChange={(v) => set({ enabled: v })} />
      </Section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <Section icon={<IconShield width={18} height={18} />} title={t.counting} description={t.countingSub}>
            <SettingRow title={t.log} description={t.logHint} control={<ResourceSelect value={cfg.logChannelId ?? ''} onChange={(v) => set({ logChannelId: v || null })} options={textChannels} label={t.log} placeholder={t.none} prefix="#" />} />
            <SettingRow title={t.fake} description={t.fakeHint} control={<NumInput value={cfg.fakeAccountDays} onChange={(v) => set({ fakeAccountDays: v })} min={0} max={90} suffix={t.days} label={t.fake} />} />
            <SwitchRow title={t.leaves} description={t.leavesHint} on={cfg.countLeaves} onChange={(v) => set({ countLeaves: v })} />
            <p className="invite-hint">💡 {t.placeholders}</p>
          </Section>

          <Section icon={<IconGift width={18} height={18} />} title={t.rewards} description={t.rewardsSub}
            actions={<button type="button" className="btn-ghost btn-sm" onClick={addReward} disabled={cfg.rewards.length >= 15}><IconPlus width={14} height={14} />{t.addReward}</button>}>
            {cfg.rewards.length === 0 ? (
              <div className="pog-empty"><span>{t.noRewards}</span></div>
            ) : (
              <ul className="reward-list">
                <AnimatePresence initial={false}>
                  {cfg.rewards.map((reward, i) => (
                    <motion.li key={i} className="reward-row" initial={reduced ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }} transition={{ duration: 0.18 }}>
                      <span className="reward-step" aria-hidden>{i + 1}</span>
                      <NumInput value={reward.invites} onChange={(v) => setReward(i, { invites: v })} min={1} max={100000} label={t.invitesLabel} suffix={t.invitesLabel} />
                      <span className="reward-arrow" aria-hidden>→</span>
                      <div className="min-w-0 flex-1"><ResourceSelect value={reward.roleId} onChange={(v) => setReward(i, { roleId: v })} options={roles} label={t.role} placeholder={t.role} prefix="@" /></div>
                      <button type="button" className="reward-remove" aria-label={t.remove} onClick={() => set({ rewards: cfg.rewards.filter((_, j) => j !== i) })}><IconX width={15} height={15} /></button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </Section>
        </div>

        <Section icon={<IconTrophy width={18} height={18} />} title={t.board} description={t.boardSub}>
          {leaderboard.length === 0 ? (
            <div className="pog-empty"><span className="text-2xl" aria-hidden>📨</span><strong>{t.empty}</strong><span>{t.emptyHint}</span></div>
          ) : (
            <ol className="pog-list">
              {leaderboard.map((row, i) => (
                <li className="pog-list-row leaderboard-row" key={row.id}>
                  <span className="leaderboard-rank">{medals[i] ?? i + 1}</span>
                  <div className="flex min-w-0 items-center gap-3">
                    <img src={row.avatar} alt="" width={32} height={32} className="leaderboard-avatar" />
                    <div className="min-w-0 flex-1">
                      <p className="leaderboard-name">{row.name}</p>
                      <div className="leaderboard-bar"><i style={{ width: `${Math.max(4, (row.total / max) * 100)}%` }} /></div>
                      <p className="leaderboard-meta">{row.joins} {t.joins} · {row.left} {t.left} · {row.fake} {t.fakeShort}{row.bonus ? ` · ${row.bonus > 0 ? '+' : ''}${row.bonus} ${t.bonus}` : ''}</p>
                    </div>
                  </div>
                  <span className="leaderboard-total">{row.total}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>

      <SaveBar onDiscard={(value) => { setCfg(value); setStatus(null); }} value={cfg} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
