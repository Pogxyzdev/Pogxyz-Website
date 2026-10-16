import EN from './action-messages-en.json';
import type {Locale} from './i18n';
const entries=Object.entries(EN);
const escape=(text:string)=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const patterns=entries.filter(([source])=>source.includes('{#}')).map(([source,en])=>({pattern:new RegExp('^'+source.split('{#}').map(escape).join('([\\s\\S]*?)')+'$'),en}));
/** Only translate system response messages; never traverse submitted content or database records. */
export function actionMessage(message:string,lang:Locale):string{
 if(lang==='cs')return Object.hasOwn(EN,message)&&message.includes(' / ')?message.split(' / ')[0]:message;
 const exact=(EN as Record<string,string>)[message];if(exact)return exact;
 const accountAge=/^Účet musí být starý alespoň (\d+) dní\. \/ Account must be at least \1 days old\.$/.exec(message);
 if(accountAge)return `Account must be at least ${accountAge[1]} days old.`;
 if(message.startsWith('Eventy uloženy. ⚠️ '))return 'Events saved. ⚠️ '+actionMessage(message.slice('Eventy uloženy. ⚠️ '.length),lang);
 const journal=' Zásah odeslán, ale zápis do deníku selhal.';
 if(message.endsWith(journal))return actionMessage(message.slice(0,-journal.length),lang)+actionMessage(journal,lang);
 for(const {pattern,en}of patterns){const match=pattern.exec(message);if(match){let i=0;return en.split('{#}').map((part,n)=>n?match[++i]+part:part).join('');}}
 // Composite system notifications (e.g. a template warning after a successful save).
 const separator='⚠️ ';if(message.includes(separator)){const at=message.indexOf(separator);return actionMessage(message.slice(0,at).trim(),lang)+' '+separator+actionMessage(message.slice(at+separator.length),lang);}
 return message;
}
