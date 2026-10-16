import {redisClient} from '@/lib/redis';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[a-f0-9]{64}$/.test(id))return new Response(null,{status:404});
 try{
 const image=await redisClient().get<{mime:string;data:string}>('pogxyz:apps:media:'+id);
 if(!image||!['image/png','image/jpeg','image/webp'].includes(image.mime))return new Response(null,{status:404});
 return new Response(Buffer.from(image.data,'base64'),{headers:{'Content-Type':image.mime,'Cache-Control':'public, max-age=86400, immutable','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});}
}
