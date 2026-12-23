import {get} from "@vercel/blob";
import {role,configured,localMode} from "../../../lib/auth";
import {findAttachment,localFile,signedFile} from "../../../lib/storage";
import {FILE_KEY,ID,safeInline} from "../../../lib/types";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 if(!configured()||role(req)==="none")return new Response("Forbidden",{status:403});
 const u=new URL(req.url),key=u.searchParams.get("key")||"",card=u.searchParams.get("card")||"";
 if(!FILE_KEY.test(key)||!ID.test(card))return new Response("Not found",{status:404});
 const f=await findAttachment(card,key);if(!f)return new Response("Not found",{status:404});
 // Same-origin authenticated streaming for browser document parsers.
 if(u.searchParams.has("preview")){
  if(f.size>100*1024*1024)return new Response("Preview too large",{status:413});
  const headers={"Content-Type":"application/octet-stream","Content-Disposition":"attachment","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  if(localMode())return new Response(localFile(key),{headers});
  try{const blob=await get(key,{access:"private",useCache:false});if(blob?.statusCode===200)return new Response(blob.stream,{headers});return new Response("File unavailable",{status:404})}catch{return new Response("File unavailable",{status:502})}
 }
 const download=u.searchParams.has("download")||!safeInline(f.type);
 if(!localMode()){
 try{const dest=new URL(await signedFile(key));if(download)dest.searchParams.set("download","1");return Response.redirect(dest,302)}catch{return new Response("File unavailable",{status:502})}
 }
 const header=new Headers({"Content-Type":safeInline(f.type)?f.type:"application/octet-stream","Content-Length":String(f.size),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Disposition":(download?"attachment":"inline")+"; filename*=UTF-8''"+encodeURIComponent(f.name),"Accept-Ranges":"bytes"});
 const r=req.headers.get("range");if(r){const m=/^bytes=(\d*)-(\d*)$/.exec(r);if(!m||!f.size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+f.size}});const start=m[1]?Number(m[1]):Math.max(0,f.size-Number(m[2]));const end=m[1]&&m[2]?Math.min(Number(m[2]),f.size-1):f.size-1;if(start>end||start>=f.size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+f.size}});header.set("Content-Range","bytes "+start+"-"+end+"/"+f.size);header.set("Content-Length",String(end-start+1));return new Response(localFile(key,start,end),{status:206,headers:header})}
 return new Response(localFile(key),{headers:header});
}
