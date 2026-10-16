import { redisClient } from './redis';
export type StaffEvent={id:string;actorId:string;actorName:string;action:string;detail:string;at:number};
const KEY='pogxyz:staff:journal:v1';
export async function recordStaffEvent(actorId:string,actorName:string,action:string,detail:string){
 const event:StaffEvent={id:crypto.randomUUID(),actorId,actorName,action,detail,at:Date.now()};
 await redisClient().multi().lpush(KEY,event).ltrim(KEY,0,199).exec();
}
export async function getStaffJournal():Promise<StaffEvent[]>{return redisClient().lrange<StaffEvent>(KEY,0,99);}
