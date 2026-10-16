import catalog from './command-catalog.json';
import type {Locale} from './i18n';
type Command={name:string;description:string;description_localizations?:Record<string,string>|null};
export function commandDescription(command:Command,lang:Locale):string{
 if(lang==='cs')return command.description_localizations?.cs??command.description;
 return command.description_localizations?.['en-US']??command.description_localizations?.['en-GB']??(catalog as Record<string,string>)[command.name]??'Open this command in Discord to see its options.';
}
