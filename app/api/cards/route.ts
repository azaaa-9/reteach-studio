import {role,configured,sameOrigin,localMode} from "../../../lib/auth";
import {type Card,type Attachment,FILE_KEY,ID,MAX_FILE_BYTES,MAX_ATTACHMENTS,CATEGORIES,uploadType} from "../../../lib/types";
import {getCard,listCards,listPeople,getPerson,saveCard,deleteCard,deleteFile,fileInfo} from "../../../lib/storage";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:Request){try{
 if(!configured())return json({error:"Vercel Blob storage болон ADMIN_PASSWORD тохируулна уу.",configured:false},503);
 const r=role(req);if(r==="none")return json({error:"Үзэхийн тулд нууц үгээ оруулна уу.",locked:true},401);
 const [cards,people]=await Promise.all([listCards(),listPeople()]);
 return json({cards,people,canEdit:r==="editor",mode:localMode()?"local":"blob",configured:true});
 }catch(e){return json({error:"Материалын санг уншиж чадсангүй. Storage тохиргоогоо шалгана уу."},500)}}
export async function POST(req:Request){
 if(!configured()||role(req)!=="editor"||!sameOrigin(req))return json({error:"Зөвхөн эзэмшигч материал засна."},403);
 try{
 const b=await req.json();const id=String(b.id||"");const title=String(b.title||"").trim();const category=String(b.category||"");const description=String(b.description||"").trim();const url=String(b.url||"").trim();
 if((id&&!ID.test(id))||!title||title.length>180||description.length>4000||url.length>3000||!CATEGORIES.includes(category))return json({error:"Гарчиг, ангилал, тайлбараа шалгана уу."},400);
 if(url){try{if(!["http:","https:"].includes(new URL(url).protocol))throw Error()}catch{return json({error:"http эсвэл https холбоос оруулна уу."},400)}}
 const old=id?await getCard(id):null;if(id&&!old)return json({error:"Материал олдсонгүй."},404);
 const personId=b.personId===undefined?old?.personId||"":String(b.personId||"");if(b.personId&&!(await getPerson(personId)))return json({error:"Сонгосон хүн олдсонгүй."},400);
 const remove=new Set(Array.isArray(b.remove)?b.remove.filter((x:unknown)=>typeof x==="string"):[]);
 const keep=(old?.files||[]).filter(f=>!remove.has(f.key));const added:Attachment[]=Array.isArray(b.files)?b.files:[];
 if(keep.length+added.length>MAX_ATTACHMENTS)return json({error:"Нэг картанд 1000 хүртэл файл байршуулна."},400);
 const seen=new Set(keep.map(f=>f.key));const checked:Attachment[]=[];
 for(let i=0;i<added.length;i+=10){const results=await Promise.all(added.slice(i,i+10).map(async f=>{
 if(!f||typeof f.key!=="string"||!FILE_KEY.test(f.key)||seen.has(f.key)||typeof f.name!=="string"||!f.name.trim()||!Number.isSafeInteger(f.size)||f.size<0||f.size>MAX_FILE_BYTES)throw Error("Хавсралтын мэдээлэл буруу.");
 seen.add(f.key);const info=await fileInfo(f.key);if(info.size!==f.size)throw Error("Файл дутуу байршуулсан байна.");
 return {key:f.key,name:f.name.slice(0,250),type:uploadType("contentType" in info?String(info.contentType||""):String(f.type||"")),size:info.size};
 }));checked.push(...results)}
 const c:Card={id:id||crypto.randomUUID(),title,category,description,url,files:[...keep,...checked],created:old?.created||Date.now(),...(personId?{personId}:{})};
 await saveCard(c);
 for(const f of old?.files||[])if(remove.has(f.key)&&!c.files.some(x=>x.key===f.key))await deleteFile(f.key).catch(()=>{});
 return json({ok:true,card:c});
 }catch(e){return json({error:e instanceof Error?e.message:"Материал хадгалах алдаа."},400)}
}
export async function DELETE(req:Request){if(role(req)!=="editor"||!sameOrigin(req))return json({error:"Зөвхөн эзэмшигч устгана."},403);try{const b=await req.json();const c=await getCard(String(b.id||""));if(!c)return json({error:"Материал олдсонгүй."},404);await deleteCard(c.id);for(const f of c.files)await deleteFile(f.key).catch(()=>{});return json({ok:true})}catch{return json({error:"Устгаж чадсангүй."},500)}}
