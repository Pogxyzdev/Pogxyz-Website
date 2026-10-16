import {createHash} from 'node:crypto';
export const MEDIA_PREFIX='/api/application-media/';
export function decodeApplicationImage(input:unknown){
 if(typeof input!=='string'||input.length>180000)throw new Error('Image too large');
 const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(input);
 if(!m)throw new Error('Use PNG, JPEG or WebP');
 const bytes=Buffer.from(m[2],'base64');
 if(bytes.length<12||bytes.length>128000||bytes.toString('base64')!==m[2])throw new Error('Invalid image');
 const valid=m[1]==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m[1]==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(!valid)throw new Error('Invalid image format');
 return {id:createHash('sha256').update(bytes).digest('hex'),mime:'image/'+m[1],data:m[2]};
}
export function applicationImageId(url:unknown){return typeof url==='string'&&/^\/api\/application-media\/[a-f0-9]{64}$/.test(url)?url.slice(MEDIA_PREFIX.length):null;}
