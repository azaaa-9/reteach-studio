"use client";
import {upload} from "@vercel/blob/client";
import {MAX_CHUNK,uploadType,type Attachment} from "./types";
export async function readJson<T>(r:Response):Promise<T>{
 const raw=await r.text();let data:any;try{data=JSON.parse(raw)}catch{throw Error(r.status===413?"Файлын хүсэлт хэт том байна. Дахин оролдоно уу.":raw.slice(0,150)||"Серверээс хариу ирсэнгүй.")}
 if(!r.ok)throw Error(data.error||"Серверийн алдаа.");return data as T;
}
export async function sendFile(file:File,mode:"local"|"blob",progress:(p:number)=>void):Promise<Attachment>{
 const name=file.name.replace(/[^a-zA-Z0-9._-]/g,"_").replace(/^\.+/,"").slice(-125)||"file";
 const key="files/"+crypto.randomUUID()+"/"+name;
 const type=uploadType(file.type);
 if(mode==="blob"){const blob=await upload(key,file,{access:"private",handleUploadUrl:"/api/upload",contentType:type,clientPayload:JSON.stringify({type,size:file.size}),multipart:file.size>10*1024*1024,onUploadProgress:e=>progress(e.percentage)});return {key:blob.pathname,name:file.name,type,size:file.size}}
 for(let offset=0;offset<file.size;offset+=MAX_CHUNK){
 const chunk=file.slice(offset,offset+MAX_CHUNK);const query=new URLSearchParams({key,offset:String(offset),total:String(file.size)});
 const r=await fetch("/api/local-upload?"+query,{method:"POST",body:chunk});await readJson(r);progress(Math.min(100,(offset+chunk.size)/file.size*100))}
 return {key,name:file.name,type,size:file.size};
}
