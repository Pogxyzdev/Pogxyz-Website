import {Fragment} from 'react';
function inline(text:string){return text.split(/(\*\*[^*]+\*\*)/g).map((part,i)=>part.startsWith('**')?<strong key={i}>{part.slice(2,-2)}</strong>:<Fragment key={i}>{part}</Fragment>);}
export function RecruitmentDescription({text}:{text:string}){
 const lines=text.split('\n');const nodes=[];let i=0;
 while(i<lines.length){const line=lines[i].trim();
 if(!line){i++;continue;}
 if(/^[-*] /.test(line)){const list=[];while(i<lines.length&&/^[-*] /.test(lines[i].trim()))list.push(lines[i++].trim().slice(2));nodes.push(<ul key={i}>{list.map((x,j)=><li key={j}>{inline(x)}</li>)}</ul>);continue;}
 nodes.push(line.startsWith('## ')?<h3 key={i}>{inline(line.slice(3))}</h3>:<p key={i}>{inline(line)}</p>);i++;
 }
 return <div className="recruitment-description">{nodes}</div>;
}
