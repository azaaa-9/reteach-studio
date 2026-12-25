import {role,configured,sameOrigin} from "../../../lib/auth";
import {type Person,ID,MAX_PERSON_NAME} from "../../../lib/types";
import {getPerson,savePerson,deletePerson} from "../../../lib/storage";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const allowed=(req:Request)=>configured()&&role(req)==="editor"&&sameOrigin(req);
export async function POST(req:Request){
 if(!allowed(req))return json({error:"Зөвхөн эзэмшигч хүн нэмнэ."},403);
 try{
 const b=await req.json();const id=String(b.id||"");const name=String(b.name||"").trim().replace(/\s+/g," ");
 if((id&&!ID.test(id))||!name||name.length>MAX_PERSON_NAME)return json({error:"Нэрээ шалгана уу."},400);
 const old=id?await getPerson(id):null;if(id&&!old)return json({error:"Хүн олдсонгүй."},404);
 const person:Person={id:id||crypto.randomUUID(),name,created:old?.created||Date.now()};
 await savePerson(person);
 return json({ok:true,person});
 }catch{return json({error:"Хүний мэдээллийг хадгалж чадсангүй."},500)}
}
// Only the person is removed. Their cards stay and appear under "Бүх хүн".
export async function DELETE(req:Request){
 if(!allowed(req))return json({error:"Зөвхөн эзэмшигч устгана."},403);
 try{const b=await req.json();const p=await getPerson(String(b.id||""));if(!p)return json({error:"Хүн олдсонгүй."},404);await deletePerson(p.id);return json({ok:true})}catch{return json({error:"Устгаж чадсангүй."},500)}
}
