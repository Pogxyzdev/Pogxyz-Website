'use server';
import {localizeActionResult} from '@/lib/action-locale';
import {assertWebOperational} from '@/lib/executive';

import { insertApplication } from '@/lib/recruitment-store';
import { auth } from '@/auth';
import { getAppForms, getAppSubmissions, saveAppSubmissions, enqueueAppNotification, type AppSubmission } from '@/lib/redis';

export type SubmitState = { ok: boolean; message: string } | null;

const CONTROL = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const clean = (v: unknown, max: number) => String(v ?? '').replace(CONTROL, '').trim().slice(0, max);

export async function submitApplication(formId: string, answers: Record<string, string>): Promise<SubmitState> { return localizeActionResult(await (async (): Promise<SubmitState> => {
  await assertWebOperational();
  const session = await auth();
  if (!session?.discordId) return { ok: false, message: 'Nejsi přihlášený/á. Přihlas se přes Discord a zkus to znovu.' };

  if (typeof formId!=='string' || !/^[0-9a-f-]{4,40}$/i.test(formId) || !answers || typeof answers!=='object' || Array.isArray(answers) || Object.keys(answers).length>40) return {ok:false,message:'Neplatná přihláška. / Invalid application.'};
  if(Object.values(answers).some(v=>typeof v!=='string'||v.length>2000))return {ok:false,message:'Odpovědi musí být text do 2000 znaků. / Answers must be text up to 2000 characters.'};
  try {
  const forms = await getAppForms();
  const form = forms.find((f) => f.id === formId);
  if (!form) return { ok: false, message: 'Tenhle nábor už neexistuje.' };
  if (!form.open) return { ok: false, message: 'Tenhle nábor je momentálně uzavřený.' };

  // Validace odpovědí podle definice formuláře (nikdy nevěříme klientovi).
  const cleanAnswers: Record<string, string> = {};
  for (const page of form.pages) {
    for (const q of page.questions) {
      const v = clean(answers?.[q.id], q.type === 'long' ? 2000 : 300);
      if (q.required && !v) return { ok: false, message: `Chybí odpověď na povinnou otázku „${q.label}".` };
      if (v) cleanAnswers[q.id] = v;
    }
  }

  const subs = await getAppSubmissions(formId);
  if (subs.some((s) => s.userId === session.discordId && s.status === 'pending')) {
    return { ok: false, message: 'U tohohle náboru už máš přihlášku ve zpracování — počkej prosím na vyhodnocení. 💜' };
  }
  const dayAgo = Date.now() - 86_400_000;
  if (subs.filter((s) => s.userId === session.discordId && s.createdAt > dayAgo).length >= 3) {
    return { ok: false, message: 'Za posledních 24 hodin jsi to zkoušel/a už 3× — zkus to zase zítra.' };
  }

  const sub: AppSubmission = {
    id: crypto.randomUUID(),
    formId,
    userId: session.discordId,
    username: clean(session.user?.name, 64) || 'Neznámý',
    avatar: typeof session.user?.image === 'string' ? session.user.image : null,
    answers: cleanAnswers,
    questionSnapshot: form.pages.flatMap(p=>p.questions.map(q=>({id:q.id,label:q.label}))),
    status: 'pending',
    createdAt: Date.now(),
  };
  const result=await insertApplication(formId,form.updatedAt,sub);
  if(result!==1)return {ok:false,message: result===-3?'Přihlášku už máš ve zpracování. / Your application is already pending.':result===-4?'Dosažen limit 3 přihlášek za den. / Daily limit reached.':result===-5?'Nábor je zaplněný, kontaktuj tým. / Applications are at capacity; contact the team.':'Nábor byl mezitím změněn nebo uzavřen. Obnov stránku. / Opening changed or closed; refresh the page.'};
  await enqueueAppNotification({ subId: sub.id, formTitle: form.title, userId: sub.userId, username: sub.username, avatar: sub.avatar, ts: Date.now() });

  return { ok: true, message: 'Přihláška odeslána! Tým se na ni podívá co nejdřív.' };
  } catch { return {ok:false,message:'Odeslání se nepodařilo potvrdit. Obnov stránku a ověř stav přihlášky. / Submission could not be confirmed. Refresh and check its status.'}; }
})()); }
