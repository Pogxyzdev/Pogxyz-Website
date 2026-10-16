'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import {applicationImageId} from '@/lib/application-media';
import {redisClient} from '@/lib/redis';
import { updateApplication, clearDecidedApplications } from '@/lib/recruitment-store';
import { revalidatePath } from 'next/cache';
import { verifyStaff, verifySeniorStaff } from '@/lib/staff';
import {
  getAppForms, saveAppForms, getAppSubmissions, saveAppSubmissions, deleteAppSubmissions,
  getAppsNotify, setAppsNotify, setAppsBoardChannel, enqueueAppNotification,
  type AppForm, type AppPage, type AppQuestion, type AppStatus,
} from '@/lib/redis';

export type AppsActState = { ok: boolean; message: string } | null;

/** Staff may collaborate on reviews; only senior staff can make decisions. */
export async function reviewSubmissionAction(formId:string,subId:string,op:'claim'|'release'|'note',body=''):Promise<AppsActState>{ return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const actor=await verifyStaff();if(!actor.ok)return {ok:false,message:'Přístup zamítnut. / Access denied.'};
  if(!/^[0-9a-f-]{4,40}$/i.test(formId)||!/^[0-9a-f-]{4,40}$/i.test(subId)||!['claim','release','note'].includes(op))return {ok:false,message:'Neplatný požadavek. / Invalid request.'};
  if(op==='note'&&(typeof body!=='string'||!body.trim()||body.length>1500))return {ok:false,message:'Poznámka musí mít 1–1500 znaků. / Use 1–1500 characters.'};
  try{
    const note={id:crypto.randomUUID(),authorId:actor.discordId,authorName:actor.name||actor.discordId,body:body.trim(),at:Date.now()};
    const result=await updateApplication(formId,subId,op,actor.discordId,actor.name||actor.discordId,JSON.stringify(note));
    if(result!==1)return {ok:false,message:result===-3?'Přihlášku má přidělenou někdo jiný. / Another reviewer owns this application.':result===-4?'Dosažen limit poznámek. / Note limit reached.':'Přihláška už není dostupná pro tuto akci. Obnov přehled. / Refresh this application.'};
  }catch{return {ok:false,message:'Změnu se nepodařilo potvrdit. Obnov přehled. / Could not confirm the change; refresh.'};}
  revalidatePath('/staff');return {ok:true,message:op==='note'?'Interní poznámka uložena. / Internal note saved.':'Přiřazení aktualizováno. / Assignment updated.'};
})()); }

const CONTROL = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const clean = (v: unknown, max: number) => String(v ?? '').replace(CONTROL, '').trim().slice(0, max);
const newId = () => crypto.randomUUID();
const SNOWFLAKE = /^\d{17,20}$/;

async function guardSenior(): Promise<string | null> {
  const check = await verifySeniorStaff();
  if (!check.ok) return 'Tuhle akci smí provádět jen vyšší staff (SENIOR_STAFF_IDS). / Senior staff only.';
  return null;
}

// Vstup z editoru — validuje a normalizuje se server-side.
export type AppFormInput = {
  coverImage?: string;
  id?: string;
  title: string;
  emoji: string;
  description: string;
  open: boolean;
  pages: { id?: string; title: string; intro?: string; questions: { id?: string; label: string; type: 'short' | 'long'; required: boolean; placeholder?: string }[] }[];
};

export async function saveAppFormAction(input: AppFormInput): Promise<AppsActState> { return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const denied = await guardSenior();
  if (denied) return { ok: false, message: denied };

  if(!input||typeof input!=='object'||typeof input.open!=='boolean'||!Array.isArray(input.pages)||input.pages.length>5)return {ok:false,message:'Neplatná konfigurace náboru.'};
  if(input.coverImage!==undefined&&typeof input.coverImage!=='string')return {ok:false,message:'Neplatný obrázek. / Invalid image.'};
  const title = clean(input?.title, 80);
  if (title.length < 2) return { ok: false, message: 'Název náboru musí mít alespoň 2 znaky.' };
  const pagesIn = Array.isArray(input?.pages) ? input.pages.slice(0, 5) : [];
  if (!pagesIn.length) return { ok: false, message: 'Nábor musí mít alespoň jednu stránku.' };

  const pages: AppPage[] = [];
  const usedIds=new Set<string>();
  for (const p of pagesIn) {
    const pTitle = clean(p?.title, 80) || 'Stránka';
    const qsIn = Array.isArray(p?.questions) ? p.questions.slice(0, 8) : [];
    if (!qsIn.length) return { ok: false, message: `Stránka „${pTitle}" nemá žádnou otázku.` };
    const questions: AppQuestion[] = qsIn.map((q) => ({
      id: SNOWFLAKE.test(String(q?.id)) || /^[0-9a-f-]{4,40}$/i.test(String(q?.id)) ? String(q.id) : newId(),
      label: clean(q?.label, 200) || 'Otázka',
      type: q?.type === 'long' ? 'long' : 'short',
      required: Boolean(q?.required),
      placeholder: clean(q?.placeholder, 100) || undefined,
    }));
    for(const q of questions){if(usedIds.has(q.id))return {ok:false,message:'Otázky musí mít jedinečná ID.'};usedIds.add(q.id);}
    pages.push({ id: /^[0-9a-f-]{4,40}$/i.test(String(p?.id)) ? String(p.id) : newId(), title: pTitle, intro: clean(p?.intro, 500) || undefined, questions });
  }

  const forms = await getAppForms();
  const existing = input.id ? forms.find((f) => f.id === input.id) : null;
  if(input.id&&!existing)return {ok:false,message:'Nábor už neexistuje. Obnov stránku.'};
  const coverImage=input.coverImage===undefined?(existing?.coverImage??''):input.coverImage;
  if(coverImage){
    const mediaId=applicationImageId(coverImage);
    if(!mediaId)return {ok:false,message:'Neplatný obrázek. Nahraj soubor v editoru. / Upload the image in the editor.'};
    const key='pogxyz:apps:media:'+mediaId;
    const asset=await redisClient().get(key);
    if(!asset)return {ok:false,message:'Obrázek vypršel. Nahraj ho znovu. / Image expired. Upload it again.'};
    await redisClient().set(key,asset);
  }
  const form: AppForm = {
    id: existing?.id ?? newId(),
    title,
    emoji: clean(input?.emoji, 8) || '📋',
    description: clean(input?.description, 2000),
    coverImage: coverImage || undefined,
    open: Boolean(input?.open),
    pages,
    createdAt: existing?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
  };
  const next = existing ? forms.map((f) => (f.id === form.id ? form : f)) : [...forms, form];
  if (next.length > 10) return { ok: false, message: 'Maximum je 10 náborů — nejdřív nějaký smaž.' };
  const activeId = form.open ? form.id : next.find((item) => item.open)?.id;
  await saveAppForms(next.map((item) => ({ ...item, open: item.id === activeId })));
  await enqueueAppNotification({ kind: 'board', ts: Date.now() });
  // Nově otevřený nábor (nový s open, nebo přepnutý z uzavřeného) → oznámení na nástěnku
  if (form.open && !(existing?.open ?? false)) {
    await enqueueAppNotification({ kind: 'opened', formId: form.id, formTitle: form.title, emoji: form.emoji, description: form.description, ts: Date.now() });
  }
  revalidatePath('/staff');
  revalidatePath('/application');
  return { ok: true, message: existing ? `✅ Nábor „${form.title}" uložen.` : `✅ Nábor „${form.title}" vytvořen.` };
})()); }

export async function deleteAppFormAction(formId: string): Promise<AppsActState> { return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const denied = await guardSenior();
  if (denied) return { ok: false, message: denied };
  const forms = await getAppForms();
  const form = forms.find((f) => f.id === formId);
  if (!form) return { ok: false, message: 'Nábor nenalezen.' };
  await saveAppForms(forms.filter((f) => f.id !== formId));
  await deleteAppSubmissions(formId);
  await enqueueAppNotification({ kind: 'board', ts: Date.now() });
  revalidatePath('/staff');
  revalidatePath('/application');
  return { ok: true, message: `🗑️ Nábor „${form.title}" smazán (včetně přihlášek).` };
})()); }

export async function toggleAppFormAction(formId: string, open: boolean): Promise<AppsActState> { return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const denied = await guardSenior();
  if (denied) return { ok: false, message: denied };
  if(typeof open!=='boolean')return {ok:false,message:'Neplatný stav náboru.'};
  const forms = await getAppForms();
  const form = forms.find((f) => f.id === formId);
  if (!form) return { ok: false, message: 'Nábor nenalezen.' };
  const wasOpen = form.open;
  const activeId = open ? formId : forms.find((item) => item.id !== formId && item.open)?.id;
  const next = forms.map((item) => ({
    ...item,
    open: item.id === activeId,
    updatedAt: item.open !== (item.id === activeId) ? Date.now() : item.updatedAt,
  }));
  await saveAppForms(next);
  await enqueueAppNotification({ kind: 'board', ts: Date.now() });
  if (form.open && !wasOpen) {
    await enqueueAppNotification({ kind: 'opened', formId: form.id, formTitle: form.title, emoji: form.emoji, description: form.description, ts: Date.now() });
  }
  revalidatePath('/staff');
  revalidatePath('/application');
  return { ok: true, message: open ? `🟢 Nábor „${form.title}" otevřen.` : `🔴 Nábor „${form.title}" uzavřen.` };
})()); }

export async function decideSubmissionAction(formId: string, subId: string, decision: Extract<AppStatus, 'approved' | 'rejected'>): Promise<AppsActState> { return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const denied = await guardSenior();
  if (denied) return { ok: false, message: denied };
  if (decision !== 'approved' && decision !== 'rejected') return { ok: false, message: 'Neplatné rozhodnutí.' };
  const check = await verifyStaff();
  const subs = await getAppSubmissions(formId);
  const sub = subs.find((s) => s.id === subId);
  if (!sub) return { ok: false, message: 'Přihláška nenalezena.' };
  if (sub.status !== 'pending') return { ok: false, message: 'Tahle přihláška už je rozhodnutá.' };
  if (!check.ok) return {ok:false,message:'Přístup zamítnut.'};
  try {
    const changed=await updateApplication(formId,subId,decision,check.discordId,check.name||check.discordId,String(Date.now()));
    if(changed!==1)return {ok:false,message:'Přihlášku už někdo vyřídil nebo byla odstraněna. Obnov přehled.'};
  } catch {return {ok:false,message:'Rozhodnutí se nepodařilo potvrdit. Obnov přehled.'};}
  // Bot upraví původní embed v kanálu oznámení (nebo pošle nový).
  const forms = await getAppForms();
  const form = forms.find((f) => f.id === formId);
  await enqueueAppNotification({
    kind: 'decision',
    subId: sub.id,
    formTitle: form?.title ?? '—',
    userId: sub.userId,
    username: sub.username,
    avatar: sub.avatar,
    decision,
    deciderId: check.ok ? check.discordId : '0',
    deciderName: check.ok ? check.name : null,
    ts: Date.now(),
  });
  revalidatePath('/staff');
  revalidatePath('/application');
  return { ok: true, message: decision === 'approved' ? `✅ Přihláška uživatele ${sub.username} schválena.` : `❌ Přihláška uživatele ${sub.username} zamítnuta.` };
})()); }

export async function saveAppsNotifyAction(channelId: string): Promise<AppsActState> { return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const denied = await guardSenior();
  if (denied) return { ok: false, message: denied };
  const id = String(channelId ?? '').trim();
  if (id && !SNOWFLAKE.test(id)) return { ok: false, message: 'Neplatné ID kanálu (17–20 číslic), nebo nech prázdné pro vypnutí.' };
  await setAppsNotify({ channelId: id || null });
  revalidatePath('/staff');
  return { ok: true, message: id ? `🔔 Oznámení o nových přihláškách půjdou do kanálu ${id}.` : '🔕 Oznámení vypnuta.' };
})()); }

export async function saveAppsBoardAction(channelId: string): Promise<AppsActState> { return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const denied = await guardSenior();
  if (denied) return { ok: false, message: denied };
  const id = String(channelId ?? '').trim();
  if (id && !SNOWFLAKE.test(id)) return { ok: false, message: 'Neplatné ID kanálu (17–20 číslic), nebo nech prázdné pro vypnutí.' };
  await setAppsBoardChannel(id || null);
  if (id) await enqueueAppNotification({ kind: 'board', ts: Date.now() });
  revalidatePath('/staff');
  return { ok: true, message: id ? `📌 Nástěnka náborů se bude udržovat v kanálu ${id}.` : '📌 Nástěnka náborů vypnuta.' };
})()); }

/** Smaže všechny už rozhodnuté (schválené/zamítnuté) přihlášky daného náboru. */
export async function clearDecidedSubmissionsAction(formId: string): Promise<AppsActState> { return localizeActionResult(await (async (): Promise<AppsActState> => {
  await assertWebOperational();
  const denied = await guardSenior();
  if (denied) return { ok: false, message: denied };
  const subs = await getAppSubmissions(formId);
  const keep = subs.filter((s) => s.status === 'pending');
  const removed = subs.length - keep.length;
  if (!removed) return { ok: false, message: 'Žádné vyřízené přihlášky ke smazání.' };
  const actualRemoved = await clearDecidedApplications(formId);
  revalidatePath('/staff');
  revalidatePath('/application');
  return { ok: true, message: `🧹 Smazáno ${actualRemoved} vyřízených přihlášek.` };
})()); }

// Jen ať má klient jak zjistit aktuální stav po refreshi (nepoužívá se k zápisu).
export async function getAppsNotifyChannel(): Promise<string | null> { return localizeActionResult(await (async (): Promise<string | null> => {
  await assertWebOperational();
  const check=await verifyStaff();if(!check.ok)return null;
  const cfg = await getAppsNotify();
  return cfg.channelId;
})()); }
