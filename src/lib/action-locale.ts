import {getLocale} from './i18n-server';
import {actionMessage} from './action-messages';
export async function localizeActionResult<T>(result:T):Promise<T>{
 if(result&&typeof result==='object'&&'message' in result&&typeof result.message==='string')return {...result,message:actionMessage(result.message,await getLocale())};
 return result;
}
