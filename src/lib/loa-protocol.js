// Shared atomic LoA state transition, also shipped with the bot.
const LOA_LUA = `
local now=tonumber(ARGV[1])
local op=ARGV[2]
local user=ARGV[3]
local raw=cjson.decode(redis.call('GET',KEYS[1]) or '[]')
local rows={}
for _,r in ipairs(raw) do if r.endsAt>now-2592000000 then table.insert(rows,r) end end
local row=nil
for _,r in ipairs(rows) do if r.userId==user then row=r end end
if op=='request' then
 if row and row.endsAt>now and (row.status=='pending' or row.status=='approved') then return -1 end
 local incoming=cjson.decode(ARGV[4])
 if row then for i,r in ipairs(rows) do if r.userId==user then rows[i]=incoming end end
 else if #rows>=200 then return -4 end;table.insert(rows,incoming) end
elseif op=='cancel' then
 if not row or row.endsAt<=now or (row.status~='pending' and row.status~='approved') then return -2 end
 row.status='cancelled';row.updatedAt=now
elseif op=='approve' or op=='reject' then
 if not row or row.endsAt<=now or row.status~='pending' then return -2 end
 if user==ARGV[5] then return -3 end
 row.status=op=='approve' and 'approved' or 'rejected';row.reviewedBy=ARGV[5];row.updatedAt=now
else return -5 end
redis.call('SET',KEYS[1],cjson.encode(rows),'EX',10368000)
return 1
`;
module.exports={LOA_LUA};
