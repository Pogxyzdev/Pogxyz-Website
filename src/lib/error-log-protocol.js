const ERROR_LOG_LUA=`
local rows=cjson.decode(redis.call('GET',KEYS[1]) or '[]')
local keep={}
for _,r in ipairs(rows) do if type(r.t)=='string' and r.t>=ARGV[1] then table.insert(keep,r) end end
if ARGV[2]~='' then table.insert(keep,1,cjson.decode(ARGV[2])) end
while #keep>50 do table.remove(keep) end
local encoded=#keep==0 and '[]' or cjson.encode(keep)
redis.call('SET',KEYS[1],encoded,'EX',2592000)
return encoded
`;
module.exports={ERROR_LOG_LUA};
