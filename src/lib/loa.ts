export type LoaConfig={enabled:boolean;staffRoleIds:string[];approverRoleIds:string[];logChannelId:string|null;maxDays:number};
export type LoaRecord={userId:string;name:string;reason:string;createdAt:number;endsAt:number;status:'pending'|'approved'|'rejected'|'cancelled';reviewedBy?:string;updatedAt?:number};
export const defaultLoa:LoaConfig={enabled:false,staffRoleIds:[],approverRoleIds:[],logChannelId:null,maxDays:30};
