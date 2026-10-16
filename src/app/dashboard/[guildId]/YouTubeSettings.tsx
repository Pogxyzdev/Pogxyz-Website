'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ResourceSelect } from '@/components/ResourceSelect';
import { IconPlus, IconX, IconChevronDown, IconExternal, IconMessage, IconVideo } from '@/components/icons';
import type { Locale } from '@/lib/i18n';
import type { SimpleChannel, SimpleRole } from '@/lib/discord';
import { YOUTUBE_MAX_FEEDS, normalizeYouTubeChannel, youtubePreview, type YouTubeConfig, type YouTubeFeed } from '@/lib/youtube';
import type { YouTubeHealth } from '@/lib/youtube-store';
import { SaveBar, Toggle } from './FeatureControls';
import { saveYouTube } from './youtube-actions';
import './community-tools.css';

const errors: Record<string, {cs:string;en:string}> = {
  feed_unavailable: {cs:'YouTube je dočasně nedostupný. Bot kontrolu zopakuje.',en:'YouTube is temporarily unavailable. The bot will retry.'},
  invalid_feed: {cs:'Zdroj nelze načíst. Zkontroluj ID veřejného YouTube kanálu.',en:'The feed could not be read. Check the public YouTube channel ID.'},
  channel_unavailable: {cs:'Cílový Discord kanál není dostupný. Vyber ho znovu.',en:'The Discord destination is unavailable. Select it again.'},
  missing_permissions: {cs:'Bot potřebuje v cílovém kanálu zobrazovat kanál, odesílat zprávy, vkládat odkazy a číst historii.',en:'The bot needs View Channel, Send Messages, Embed Links and Read Message History in the destination.'},
  role_unavailable: {cs:'Vybraná role není dostupná nebo ji bot nemůže zmínit.',en:'The selected role is unavailable or cannot be mentioned by the bot.'},
  delivery_uncertain: {cs:'Doručení poslední zprávy nelze potvrdit. Zkontroluj kanál; bot ji znovu neposlal, aby nevznikla duplicita.',en:'The last delivery could not be confirmed. Check the channel; the bot did not resend it to avoid a duplicate.'},
  storage_unavailable: {cs:'Stav nelze načíst z databáze. Zkus přehled obnovit později.',en:'Status could not be loaded from the database. Refresh later.'},
};
const stamp = (value:number) => `${new Date(value).toISOString().slice(0,16).replace('T',' ')} UTC`;

export function YouTubeSettings({ guildId, initial, channels, roles, lang, health = {} }: {guildId:string; initial?:YouTubeConfig; channels:SimpleChannel[]; roles:SimpleRole[]; lang:Locale; health?:Record<string,YouTubeHealth>}) {
  const cs = lang === 'cs';
  const router = useRouter();
  const [cfg, setCfg] = useState<YouTubeConfig>(() => initial ?? {enabled:false, feeds:[]});
  const [expanded, setExpanded] = useState(0);
  const [status, setStatus] = useState<{ok:boolean;message:string}|null>(null);
  const [pending, startTransition] = useTransition();
  const [refreshing, refresh] = useTransition();
  const update = (index:number, patch:Partial<YouTubeFeed>) => {setStatus(null);setCfg(old => ({...old, feeds:old.feeds.map((feed,i) => i===index ? {...feed,...patch} : feed)}));};
  const add = () => { if(cfg.feeds.length>=YOUTUBE_MAX_FEEDS) return; setExpanded(cfg.feeds.length);setStatus(null);setCfg(old => ({...old,feeds:[...old.feeds,{channelId:'',discordChannelId:'',mentionRoleId:null,message:'',enabled:true}]}));};
  const save = () => startTransition(async () => {
    try {setStatus(await saveYouTube(guildId,cfg));}
    catch {setStatus({ok:false,message:cs?'Uložení se nepodařilo potvrdit. Zkus to znovu.':'Saving could not be confirmed. Please try again.'});}
  });
  return <div className="community-tools">
    <section className="tools-intro">
      <span className="tools-symbol"><IconVideo width={26} height={26}/></span>
      <div><span className="tools-eyebrow">{cs?'OBSAH PRO TVOU KOMUNITU':'CONTENT FOR YOUR COMMUNITY'}</span><h2>{cs?'Nové video. Rovnou na serveru.':'New upload. Straight to your server.'}</h2><p>{cs?'Vyber tvůrce, kanál pro oznámení a podobu zprávy. O další videa se postará Pogxyz.':'Choose a creator, a destination and a message. Pogxyz takes care of future uploads.'}</p></div>
      <div className="tools-master"><Toggle on={cfg.enabled} label={cs?'Oznámení YouTube':'YouTube notifications'} onChange={enabled=>{setCfg(old=>({...old,enabled}));setStatus(null);}}/><span>{cfg.enabled?(cs?'Zapnuto':'Enabled'):(cs?'Vypnuto':'Disabled')}</span></div>
    </section>
    <div className="tools-info"><IconMessage width={19} height={19}/><p>{cs?'První kontrola pouze načte stávající videa. Nové uploady bot kontroluje přibližně každých 5 minut; při výpadku se doručení může zpozdit. Videa se nestahují.':'The first check only records existing videos. New uploads are checked about every 5 minutes; outages can delay delivery. Videos are not downloaded.'}</p></div>
    <div className="tools-section-heading"><div><h3>{cs?'Sledované kanály':'Subscriptions'}</h3><p>{cfg.feeds.length} / {YOUTUBE_MAX_FEEDS} · {cs?'Nastavení si můžeš připravit i při vypnutém modulu.':'You can prepare settings while the module is disabled.'}</p></div><button type="button" className="btn-ghost" disabled={pending||cfg.feeds.length>=YOUTUBE_MAX_FEEDS} onClick={add}><IconPlus width={16} height={16}/>{cs?'Přidat kanál':'Add channel'}</button></div>
    {cfg.feeds.length===0&&<div className="tools-empty"><IconVideo width={35} height={35}/><h3>{cs?'Který kanál má komunita sledovat?':'Who should your community follow?'}</h3><p>{cs?'Přidej první YouTube kanál. Po uložení bot začne sledovat jeho nové uploady.':'Add your first YouTube channel. After saving, the bot can track its new uploads.'}</p><button type="button" className="btn-primary" onClick={add}><IconPlus width={17} height={17}/>{cs?'Nastavit první oznámení':'Set up notifications'}</button></div>}
    <fieldset disabled={pending} className="tools-feed-list">
      {cfg.feeds.map((feed,index)=>{
        const open=expanded===index;
        const channel=channels.find(item=>item.id===feed.discordChannelId);
        const current=health[normalizeYouTubeChannel(feed.channelId)];
        const error=current?.lastError?errors[current.lastError]?.[lang]:null;
        return <article className="tools-feed" key={index} data-open={open}>
          <button type="button" className="tools-feed-heading" onClick={()=>setExpanded(open?-1:index)} aria-expanded={open} aria-controls={`youtube-source-${index}`}>
            <span className="tools-feed-number">{String(index+1).padStart(2,'0')}</span><span><strong>{feed.channelId?normalizeYouTubeChannel(feed.channelId):(cs?'Nový YouTube kanál':'New YouTube channel')}</strong><small>{channel?`#${channel.name}`:(cs?'Vyber cílový Discord kanál':'Choose a Discord destination')}</small></span><span className="tools-status" data-active={cfg.enabled&&feed.enabled}>{cfg.enabled&&feed.enabled?(cs?'Sledování':'Tracking'):(cs?'Pozastaveno':'Paused')}</span><IconChevronDown width={18} height={18} className={open?'rotate-180':''}/>
          </button>
          <div id={`youtube-source-${index}`} hidden={!open} className="tools-feed-body">
            <div className="tools-feed-form">
              <label className="tools-field"><span>{cs?'ID nebo URL YouTube kanálu':'YouTube channel ID or URL'}</span><input className="input-base" value={feed.channelId} maxLength={300} placeholder="UC… / https://www.youtube.com/channel/UC…" spellCheck={false} onChange={e=>update(index,{channelId:e.target.value})}/><small>{cs?'Použij ID začínající UC. Adresy s @jménem a odkazy na jednotlivá videa sem nepatří.':'Use the channel ID starting with UC. @handle URLs and individual video links are not supported.'} <a href="https://www.youtube.com/account_advanced" target="_blank" rel="noopener noreferrer">{cs?'Najít vlastní ID':'Find your channel ID'} <IconExternal width={12} height={12}/></a></small></label>
              <div className="tools-field"><span>{cs?'Kam posílat oznámení':'Post notifications to'}</span><ResourceSelect label={cs?'Discord kanál pro YouTube':'Discord channel for YouTube'} prefix="#" options={channels} value={feed.discordChannelId} onChange={discordChannelId=>update(index,{discordChannelId})}/></div>
              <div className="tools-field"><span>{cs?'Zmíněná role':'Role to notify'} <em>{cs?'volitelné':'optional'}</em></span><ResourceSelect label={cs?'Role pro oznámení':'Notification role'} prefix="@" options={roles.filter(role=>role.id!==guildId&&!role.managed)} value={feed.mentionRoleId??''} onChange={value=>update(index,{mentionRoleId:value||null})} placeholder={cs?'Bez zmínky':'No mention'}/><small>{cs?'Pogxyz zmíní pouze tuto roli. Role musí jít zmínit nebo k tomu bot potřebuje oprávnění.':'Pogxyz will only ping this role. The role must be mentionable or the bot needs permission to mention it.'}</small></div>
              <label className="tools-field"><span>{cs?'Vlastní zpráva':'Custom message'} <em>{cs?'volitelné':'optional'}</em></span><textarea className="input-base" rows={3} value={feed.message} maxLength={500} placeholder={cs?'Nové video od {channel}: {title}\n{url}':'New video from {channel}: {title}\n{url}'} onChange={e=>update(index,{message:e.target.value})}/><small><code>{'{title}'}</code> · <code>{'{channel}'}</code> · <code>{'{url}'}</code><span>{feed.message.length}/500</span></small></label>
              <div className="tools-feed-actions"><label><Toggle on={feed.enabled} label={cs?'Sledovat tento kanál':'Track this channel'} onChange={enabled=>update(index,{enabled})}/><span>{cs?'Sledovat tento kanál':'Track this channel'}</span></label><button type="button" className="tools-remove" onClick={()=>{setStatus(null);setCfg(old=>({...old,feeds:old.feeds.filter((_,i)=>i!==index)}));setExpanded(-1);}}><IconX width={16} height={16}/>{cs?'Odebrat':'Remove'}</button></div>
            </div>
            <aside className="tools-preview"><span className="tools-eyebrow">{cs?'UKÁZKA ZPRÁVY':'MESSAGE PREVIEW'}</span><div className="tools-preview-message"><strong>Pogxyz <span>APP</span></strong>{feed.mentionRoleId&&<div className="tools-role">@{roles.find(role=>role.id===feed.mentionRoleId)?.name??(cs?'Vybraná role':'Selected role')}</div>}<p>{youtubePreview(feed.message,lang)}</p><div className="tools-video-placeholder"><IconVideo width={36} height={36}/><span>{cs?'Náhled nového videa':'New video thumbnail'}</span></div></div><small>{cs?'Ukázkový obsah. Prázdná zpráva použije jazyk bota nastavený pro tento server.':'Sample content. An empty message uses the bot language selected for this server.'}</small>
              <div className="tools-health" role="status" data-error={Boolean(error)}><strong>{cs?'Poslední potvrzený stav':'Last confirmed status'}</strong><p>{error??(current?.checkedAt?(cs?'Zdroj byl zkontrolován.':'Feed checked.'):(cs?'Zatím bez kontroly. Bot musí běžet s aktualizací YouTube.':'Not checked yet. The bot must be running the YouTube update.'))}</p>{current?.checkedAt&&<small>{stamp(current.checkedAt)}</small>}{current?.lastSentAt&&<small>{cs?'Poslední odeslání: ':'Last sent: '}{stamp(current.lastSentAt)}</small>}</div>
            </aside>
          </div>
        </article>;
      })}
    </fieldset>
    <div className="tools-bottom"><a href="#navody">{cs?'Jak oznámení nastavit? Otevřít návod':'Need help setting up? Open the guide'} <IconExternal width={14} height={14}/></a><button type="button" className="btn-ghost" disabled={refreshing} onClick={()=>refresh(()=>router.refresh())}>{refreshing?(cs?'Obnovuji…':'Refreshing…'):(cs?'Obnovit stav':'Refresh status')}</button></div>
    <SaveBar value={cfg} onDiscard={value=>{setCfg(value);setStatus(null);}} onSave={save} pending={pending} status={status} saveLabel={cs?'Uložit oznámení':'Save notifications'} savingLabel={cs?'Ukládám…':'Saving…'}/>
  </div>;
}
