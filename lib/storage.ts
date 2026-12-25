import {get,put,list,head,del,issueSignedToken,presignUrl} from "@vercel/blob";
import {mkdir,readFile,writeFile,readdir,rename,stat,unlink,open} from "node:fs/promises";
import {createReadStream} from "node:fs";
import {Readable} from "node:stream";
import path from "node:path";
import {localMode} from "./auth";
import {type Card,type Person,FILE_KEY,ID,uploadType,MAX_FILE_BYTES} from "./types";
const root=path.join(process.cwd(),".reteach-data");
const filepath=(key:string)=>path.join(root,key);
type Folder="cards"|"people";
async function readDoc<T>(folder:Folder,id:string):Promise<T|null>{
 if(!ID.test(id))return null;const key=folder+"/"+id+".json";
 if(localMode()){try{return JSON.parse(await readFile(filepath(key),"utf8"))}catch(e:any){if(e.code==="ENOENT")return null;throw e}}
 const result=await get(key,{access:"private",useCache:false});return result?.statusCode===200?JSON.parse(await new Response(result.stream).text()):null;
}
async function listDocs<T>(folder:Folder):Promise<T[]>{
 const readAll=async(ids:string[])=>(await Promise.all(ids.map(id=>readDoc<T>(folder,id)))).filter(d=>d!==null) as T[];
 if(localMode()){await mkdir(filepath(folder),{recursive:true});const entries=await readdir(filepath(folder));return readAll(entries.filter(n=>n.endsWith(".json")).map(n=>n.slice(0,-5)))}
 const names:string[]=[];let cursor:string|undefined;do{const r=await list({prefix:folder+"/",cursor,limit:500});names.push(...r.blobs.map(b=>b.pathname));cursor=r.hasMore?r.cursor:undefined}while(cursor);
 const docs:T[]=[];for(let i=0;i<names.length;i+=10)docs.push(...await readAll(names.slice(i,i+10).map(n=>n.slice(folder.length+1,-5))));return docs;
}
async function saveDoc(folder:Folder,doc:{id:string}){
 const key=folder+"/"+doc.id+".json",data=JSON.stringify(doc);
 if(localMode()){await mkdir(filepath(folder),{recursive:true});const temp=filepath(key+"."+crypto.randomUUID()+".tmp");await writeFile(temp,data);await rename(temp,filepath(key));return}
 await put(key,data,{access:"private",contentType:"application/json",addRandomSuffix:false,allowOverwrite:true,cacheControlMaxAge:60});
}
async function deleteDoc(folder:Folder,id:string){if(!ID.test(id))return;const key=folder+"/"+id+".json";if(localMode()){await unlink(filepath(key)).catch(()=>{});return}await del(key)}
export const getCard=(id:string)=>readDoc<Card>("cards",id);
export const listCards=()=>listDocs<Card>("cards");
export const saveCard=(c:Card)=>saveDoc("cards",c);
export const deleteCard=(id:string)=>deleteDoc("cards",id);
export const getPerson=(id:string)=>readDoc<Person>("people",id);
export const listPeople=()=>listDocs<Person>("people");
export const savePerson=(p:Person)=>saveDoc("people",p);
export const deletePerson=(id:string)=>deleteDoc("people",id);
export async function deleteFile(key:string){if(!FILE_KEY.test(key))return;if(localMode()){await unlink(filepath(key)).catch(()=>{});return}await del(key)}
export async function fileInfo(key:string){if(!FILE_KEY.test(key))throw Error("Файлын нэр буруу.");if(localMode()){const s=await stat(filepath(key));return {size:s.size}}const h=await head(key);return {size:h.size,contentType:h.contentType}}
export async function writeChunk(key:string,offset:number,total:number,data:Uint8Array){
 if(!localMode()||!FILE_KEY.test(key)||!Number.isSafeInteger(offset)||!Number.isSafeInteger(total)||total<0||total>MAX_FILE_BYTES||offset<0||offset+data.length>total)throw Error("Файлын мэдээлэл буруу.");
 const p=filepath(key);await mkdir(path.dirname(p),{recursive:true});const f=await open(p,offset===0?"wx":"r+");try{const s=await f.stat();if(s.size!==offset)throw Error("Файлын хэсэг дараалал алдагдсан.");let written=0;while(written<data.length){const r=await f.write(data,written,data.length-written,offset+written);if(!r.bytesWritten)throw Error("Файл бичихэд алдаа.");written+=r.bytesWritten}}finally{await f.close()}
}
export function localFile(key:string,start?:number,end?:number){return Readable.toWeb(createReadStream(filepath(key),{start,end})) as ReadableStream<Uint8Array>}
export async function signedFile(key:string){const until=Date.now()+30*60*1000;const token=await issueSignedToken({pathname:key,operations:["get"],validUntil:until});return (await presignUrl(token,{operation:"get",pathname:key,access:"private",validUntil:until})).presignedUrl}
export async function findAttachment(cardId:string,key:string){const c=await getCard(cardId);return c?.files.find(f=>f.key===key)||null}
