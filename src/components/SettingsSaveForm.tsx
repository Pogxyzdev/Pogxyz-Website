'use client';
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { useDiscardPanel } from './DiscardPanel';
import { IconSave, IconCheck, IconAlert } from './icons';

type Result = { ok: boolean; message: string } | null;
const snapshot = (form: HTMLFormElement) => JSON.stringify(Array.from(new FormData(form).entries()).filter(([key]) => !key.startsWith('$ACTION_')));

function SaveStatus({ dirty, result, lang, pending, onDiscard }: { dirty: boolean; result: Result; lang: 'cs' | 'en'; pending: boolean; onDiscard: (()=>void)|null }) {
  const [notice,setNotice] = useState(false);
  useEffect(()=>{if(result?.ok){setNotice(true);const timer=setTimeout(()=>setNotice(false),1800);return()=>clearTimeout(timer);}},[result]);
  const cs = lang === 'cs';
  const failed = result?.ok === false;
  const title = pending ? (cs ? 'Ukládám nastavení…' : 'Saving settings…') : dirty ? (cs ? 'Máš neuložené změny' : 'You have unsaved changes') : (cs ? 'Vše je aktuální' : 'Everything is up to date');
  if (!dirty && !pending && !notice) return null;
  return <div className="workspace-savebar" data-dirty={dirty} aria-busy={pending}>
    <span className={`save-state-icon ${pending ? 'save-pending' : ''}`}>{failed ? <IconAlert width={19} height={19}/> : dirty || pending ? <IconSave width={19} height={19}/> : <IconCheck width={19} height={19}/>}</span>
    <div className="save-state-copy" role="status" aria-live="polite"><strong>{title}</strong><span>{pending ? (cs ? 'Počkej na potvrzení serveru.' : 'Waiting for server confirmation.') : failed ? result.message : dirty ? (cs ? 'Potvrď změny pro tento modul.' : 'Apply changes to this module.') : result?.message ?? (cs ? 'Změny se projeví po uložení.' : 'Changes take effect after saving.')}</span></div>
    {dirty && onDiscard && <button type="button" className="btn-ghost" disabled={pending} onClick={onDiscard}>{cs?'Zrušit změny':'Discard changes'}</button>}
    <button type="submit" className="workspace-save-button" disabled={!dirty || pending}>{pending ? <span className="save-spinner" aria-hidden/> : <IconSave width={16} height={16}/>}<span>{pending ? (cs ? 'Ukládám…' : 'Saving…') : (cs ? 'Uložit změny' : 'Save changes')}</span></button>
  </div>;
}

/** Compare submitted fields, including controlled hidden inputs; never report success before the server. */
export function SettingsSaveForm({ action, result, lang, children }: { action: (data: FormData) => void; result: Result; lang: 'cs' | 'en'; children: ReactNode }) {
  const onDiscard=useDiscardPanel();
  const form = useRef<HTMLFormElement>(null);
  const baseline = useRef('');
  const submitted = useRef('');
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const compare = () => { if (form.current) setDirty(snapshot(form.current) !== baseline.current); };
  useEffect(() => {
    if (!form.current) return;
    baseline.current = snapshot(form.current);
    const observer = new MutationObserver(compare);
    observer.observe(form.current, { subtree: true, childList: true, attributes: true, attributeFilter: ['value', 'checked', 'selected'] });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (result?.ok && submitted.current) { baseline.current = submitted.current; compare(); }
  }, [result]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return <form ref={form} onSubmit={event => { event.preventDefault(); if (!form.current || pending) return; submitted.current = snapshot(form.current); const data = new FormData(form.current); startTransition(() => action(data)); }} onChange={compare} onInput={compare} onClickCapture={() => requestAnimationFrame(compare)} className="settings-form space-y-4">
    {children}<SaveStatus onDiscard={onDiscard} dirty={dirty} result={result} lang={lang} pending={pending}/>
  </form>;
}
