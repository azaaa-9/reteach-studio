import {role,localMode,sameOrigin} from "../../../lib/auth";
import {MAX_CHUNK,FILE_KEY} from "../../../lib/types";
import {writeChunk,deleteFile} from "../../../lib/storage";
export const runtime="nodejs";
export async function POST(req:Request){
 if(!localMode()||role(req)!=="editor"||!sameOrigin(req))return Response.json({error:"Local upload зөвшөөрөгдөөгүй."},{status:403});
 const u=new URL(req.url),key=u.searchParams.get("key")||"",offset=Number(u.searchParams.get("offset")),total=Number(u.searchParams.get("total"));
 try{if(!FILE_KEY.test(key)||Number(req.headers.get("content-length"))>MAX_CHUNK)return Response.json({error:"Файлын хэсэг хэт том."},{status:413});const bytes=new Uint8Array(await req.arrayBuffer());if(bytes.length>MAX_CHUNK)return Response.json({error:"Файлын хэсэг хэт том."},{status:413});await writeChunk(key,offset,total,bytes);return Response.json({ok:true})}catch(e){return Response.json({error:e instanceof Error?e.message:"Файл хадгалах алдаа."},{status:400})}
}
