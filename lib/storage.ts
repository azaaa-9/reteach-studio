import {get,put,list,head,del,issueSignedToken,presignUrl} from "@vercel/blob";
import {mkdir,readFile,writeFile,readdir,rename,stat,unlink,open} from "node:fs/promises";
import {createReadStream} from "node:fs";
import {Readable} from "node:stream";
import path from "node:path";
import {localMode} from "./auth";
import {type Card,FILE_KEY,ID,uploadType,MAX_FILE_BYTES} from "./types";
const root=path.join(process.cwd(),".reteach-data");
const filepath=(key:string)=>path.join(root,key);
export async function getCard(id:string):Promise<Card|null>{
 if(!ID.test(id))return null;
 if(localMode()){try{return JSON.parse(await readFile(filepath("cards/"+id+".json"),"utf8"))}catch(e:any){if(e.code==="ENOENT")return null;throw e}}
 const result=await get("cards/"+id+".json",{access:"private",useCache:false});return result?.statusCode===200?JSON.parse(await new Response(result.stream).text()):null;
}
export async function listCards():Promise<Card[]>{
 if(localMode()){await mkdir(filepath("cards"),{recursive:true});const entries=await readdir(filepath("cards"));const all=await Promise.all(entries.filter(n=>n.endsWith(".json")).map(n=>getCard(n.slice(0,-5))));return all.filter((c):c is Card=>!!c)}
 const names:string[]=[];let cursor:string|undefined;do{const r=await list({prefix:"cards/",cursor,limit:500});names.push(...r.blobs.map(b=>b.pathname));cursor=r.hasMore?r.cursor:undefined}while(cursor);
 const cards:Card[]=[];for(let i=0;i<names.length;i+=10){const group=await Promise.all(names.slice(i,i+10).map(n=>getCard(n.slice(6,-5))));cards.push(...group.filter((c):c is Card=>!!c))}return cards;
}
export async function saveCard(c:Card){
 const key="cards/"+c.id+".json",data=JSON.stringify(c);
 if(localMode()){await mkdir(filepath("cards"),{recursive:true});const temp=filepath(key+"."+crypto.randomUUID()+".tmp");await writeFile(temp,data);await rename(temp,filepath(key));return}
 await put(key,data,{access:"private",contentType:"application/json",addRandomSuffix:false,allowOverwrite:true,cacheControlMaxAge:60});
}
export async function deleteCard(id:string){if(!ID.test(id))return;if(localMode()){await unlink(filepath("cards/"+id+".json")).catch(()=>{});return}await del("cards/"+id+".json")}
export async function deleteFile(key:string){if(!FILE_KEY.test(key))return;if(localMode()){await unlink(filepath(key)).catch(()=>{});return}await del(key)}
export async function fileInfo(key:string){if(!FILE_KEY.test(key))throw Error("Файлын нэр буруу.");if(localMode()){const s=await stat(filepath(key));return {size:s.size}}const h=await head(key);return {size:h.size,contentType:h.contentType}}
export async function writeChunk(key:string,offset:number,total:number,data:Uint8Array){
 if(!localMode()||!FILE_KEY.test(key)||!Number.isSafeInteger(offset)||!Number.isSafeInteger(total)||total<0||total>MAX_FILE_BYTES||offset<0||offset+data.length>total)throw Error("Файлын мэдээлэл буруу.");
 const p=filepath(key);await mkdir(path.dirname(p),{recursive:true});const f=await open(p,offset===0?"wx":"r+");try{const s=await f.stat();if(s.size!==offset)throw Error("Файлын хэсэг дараалал алдагдсан.");let written=0;while(written<data.length){const r=await f.write(data,written,data.length-written,offset+written);if(!r.bytesWritten)throw Error("Файл бичихэд алдаа.");written+=r.bytesWritten}}finally{await f.close()}
}
export function localFile(key:string,start?:number,end?:number){return Readable.toWeb(createReadStream(filepath(key),{start,end})) as ReadableStream<Uint8Array>}
export async function signedFile(key:string){const until=Date.now()+30*60*1000;const token=await issueSignedToken({pathname:key,operations:["get"],validUntil:until});return (await presignUrl(token,{operation:"get",pathname:key,access:"private",validUntil:until})).presignedUrl}
export async function findAttachment(cardId:string,key:string){const c=await getCard(cardId);return c?.files.find(f=>f.key===key)||null}
