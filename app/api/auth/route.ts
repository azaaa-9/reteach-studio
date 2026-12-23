import {authenticate,clearCookie,configured,role,sameOrigin,sessionCookie,localMode} from "../../../lib/auth";
export const runtime="nodejs";
export async function GET(req:Request){return Response.json({role:role(req),configured:configured(),mode:localMode()?"local":"blob"},{headers:{"Cache-Control":"no-store"}})}
export async function POST(req:Request){if(!sameOrigin(req))return Response.json({error:"Хүсэлт зөвшөөрөгдөөгүй."},{status:403});try{const {password}=await req.json();const r=typeof password==="string"?authenticate(password):null;if(!r)return Response.json({error:"Нууц үг буруу."},{status:401});return Response.json({role:r},{headers:{"Set-Cookie":sessionCookie(r,req)}})}catch{return Response.json({error:"Нэвтэрч чадсангүй."},{status:400})}}
export async function DELETE(req:Request){if(!sameOrigin(req))return new Response(null,{status:403});return Response.json({ok:true},{headers:{"Set-Cookie":clearCookie()}})}
