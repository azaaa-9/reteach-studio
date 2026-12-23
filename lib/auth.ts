import {createHmac,timingSafeEqual} from "node:crypto";
export const localMode=()=>!process.env.VERCEL&&!process.env.BLOB_READ_WRITE_TOKEN&&!process.env.BLOB_STORE_ID;
export const isLocal=(req:Request)=>localMode()&&["localhost","127.0.0.1","[::1]"].includes(new URL(req.url).hostname);
const cookieName="reteach_session";
const same=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
const secret=()=>process.env.ADMIN_PASSWORD||"";
const mac=(v:string)=>createHmac("sha256",secret()).update(v).digest("hex");
export function role(req:Request):"editor"|"viewer"|"none" {
 if(isLocal(req))return "editor";
 const raw=req.headers.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith(cookieName+"="))?.slice(cookieName.length+1);
 if(raw&&secret()){const [r,e,s]=raw.split(".");if((r==="editor"||r==="viewer")&&Number(e)>Date.now()&&s&&same(s,mac(r+"."+e)))return r;}
 return process.env.VIEWER_PASSWORD?"none":"viewer";
}
export function authenticate(password:string):"editor"|"viewer"|null{
 if(secret()&&same(password,secret()))return "editor";
 if(secret()&&process.env.VIEWER_PASSWORD&&same(password,process.env.VIEWER_PASSWORD))return "viewer";
 return null;
}
export function sessionCookie(r:"editor"|"viewer",req:Request){const ttl=7*86400;const v=r+"."+(Date.now()+ttl*1000);return cookieName+"="+v+"."+mac(v)+"; HttpOnly; SameSite=Lax; Path=/; Max-Age="+ttl+(new URL(req.url).protocol==="https:"||process.env.VERCEL?"; Secure":"")}
export const clearCookie=()=>cookieName+"=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0";
export const configured=()=>localMode()||Boolean(secret()&&process.env.BLOB_READ_WRITE_TOKEN);
export function sameOrigin(req:Request){const origin=req.headers.get("origin");if(!origin)return true;try{const u=new URL(origin);return u.origin===new URL(req.url).origin||u.host===req.headers.get("host")}catch{return false}}
