import {handleUpload,type HandleUploadBody} from "@vercel/blob/client";
import {configured,role,sameOrigin,localMode} from "../../../lib/auth";
import {FILE_KEY,MAX_FILE_BYTES,uploadType} from "../../../lib/types";
export const runtime="nodejs";
export async function POST(req:Request){
 if(localMode()||!configured())return Response.json({error:"Blob storage тохируулаагүй."},{status:503});
 try{const body=await req.json() as HandleUploadBody;
 const result=await handleUpload({body,request:req,onBeforeGenerateToken:async(pathname,payload)=>{
  if(role(req)!=="editor"||!sameOrigin(req)||!FILE_KEY.test(pathname))throw Error("Зөвхөн эзэмшигч файл нэмнэ.");
  let meta:{type?:string;size?:number}={};try{meta=JSON.parse(payload||"{}")}catch{}
  if(!Number.isSafeInteger(meta.size)||Number(meta.size)<=0||Number(meta.size)>MAX_FILE_BYTES)throw Error("Файлын хэмжээ 5 GB-аас их байна.");
  return {allowedContentTypes:[uploadType(meta.type||"")],maximumSizeInBytes:Number(meta.size),addRandomSuffix:false,allowOverwrite:false};
 },onUploadCompleted:async()=>{}});
 return Response.json(result);
 }catch(e){return Response.json({error:e instanceof Error?e.message:"Файл байршуулж чадсангүй."},{status:400})}}
