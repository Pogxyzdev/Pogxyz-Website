import { redisClient, type AppSubmission } from './redis';
export const SUBMIT_LUA = `
local forms=cjson.decode(redis.call('GET',KEYS[1]) or '[]')
local form=nil
for _,f in ipairs(forms) do if f.id==ARGV[1] then form=f end end
if not form or not form.open then return -1 end
if form.updatedAt~=tonumber(ARGV[2]) then return -2 end
local subs=cjson.decode(redis.call('GET',KEYS[2]) or '[]')
local incoming=cjson.decode(ARGV[3])
local recent=0
for _,s in ipairs(subs) do
 if s.userId==incoming.userId then
  if s.status=='pending' then return -3 end
  if s.createdAt>incoming.createdAt-86400000 then recent=recent+1 end
 end
end
if recent>=3 then return -4 end
if #subs>=200 then return -5 end
table.insert(subs,incoming)
redis.call('SET',KEYS[2],cjson.encode(subs))
return 1`;
export async function insertApplication(formId:string,revision:number,sub:AppSubmission){
 return redisClient().eval<string[],number>(SUBMIT_LUA,['pogxyz:apps:forms',`pogxyz:apps:subs:${formId}`],[formId,String(revision),JSON.stringify(sub)]);
}
export const REVIEW_LUA = `
local subs=cjson.decode(redis.call('GET',KEYS[1]) or '[]')
for _,s in ipairs(subs) do
 if s.id==ARGV[1] then
  local op=ARGV[2]
  if op=='note' then
   s.notes=s.notes or {}
   if #s.notes>=50 then return -4 end
   table.insert(s.notes,cjson.decode(ARGV[5]))
  elseif op=='claim' then
   if s.status~='pending' then return -2 end
   if s.reviewerId and s.reviewerId~=ARGV[3] then return -3 end
   s.reviewerId=ARGV[3];s.reviewerName=ARGV[4]
  elseif op=='release' then
   if s.reviewerId~=ARGV[3] then return -3 end
   s.reviewerId=nil;s.reviewerName=nil
  elseif op=='approved' or op=='rejected' then
   if s.status~='pending' then return -2 end
   s.status=op;s.decidedBy=ARGV[3];s.decidedAt=tonumber(ARGV[5])
  else return -5 end
  redis.call('SET',KEYS[1],cjson.encode(subs));return 1
 end
end
return -1`;
export async function updateApplication(formId:string,subId:string,op:string,userId:string,name:string,data:string){
 return redisClient().eval<string[],number>(REVIEW_LUA,[`pogxyz:apps:subs:${formId}`],[subId,op,userId,name,data]);
}
export async function clearDecidedApplications(formId:string){
 return redisClient().eval<string[],number>(`local subs=cjson.decode(redis.call('GET',KEYS[1]) or '[]');local keep={};local count=0;for _,s in ipairs(subs) do if s.status=='pending' then table.insert(keep,s) else count=count+1 end end;redis.call('SET',KEYS[1],cjson.encode(keep));return count`,[`pogxyz:apps:subs:${formId}`],[]);
}
