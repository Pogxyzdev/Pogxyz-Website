export function ApplicationCover({src,title,emoji='📋',compact=false}:{src?:string;title:string;emoji?:string;compact?:boolean}){
 return <div className={'application-cover '+(compact?'application-cover-small':'')}>
 {src?<img src={src} alt="" width={1400} height={560} className="h-full w-full object-cover" loading="lazy"/>:<><span aria-hidden className="application-cover-emblem">{emoji}</span><span className="application-cover-wordmark">POGXYZ / TEAM</span><strong>{title}</strong></>}
 </div>;
}
