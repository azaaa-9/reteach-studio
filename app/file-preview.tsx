"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowLeft,ChevronLeft,ChevronRight,Download,ExternalLink,FileText,Presentation,Table,Image,Video,Music,FileCode,X} from "lucide-react";
import type {Attachment} from "../lib/types";
import {safeInline} from "../lib/types";
export const fileUrl=(f:Attachment,cardId:string,download=false)=>"/api/files?key="+encodeURIComponent(f.key)+"&card="+encodeURIComponent(cardId)+(download?"&download=1":"");
const extension=(f:Attachment)=>f.name.split(".").pop()?.toLowerCase()||"";
export function kind(f:Attachment){
 if(safeInline(f.type)){if(f.type.startsWith("image"))return "image";if(f.type.startsWith("video"))return "video";if(f.type.startsWith("audio"))return "audio";if(f.type==="application/pdf")return "pdf"}
 const ext=extension(f);
 if(ext==="pptx"||ext==="docx"||ext==="xlsx")return ext;
 if(/^(txt|csv|md|json|xml|html|htm|css|js|ts|py|sql|log|svg|yaml|yml)$/.test(ext))return "text";
 return "other";
}
export function fileIcon(f:Attachment){return ({image:Image,video:Video,audio:Music,pptx:Presentation,xlsx:Table,text:FileCode,docx:FileText,pdf:FileText,other:FileText})[kind(f)]}
const label=(f:Attachment)=>extension(f).toUpperCase()||"FILE";
const fmt=(n:number)=>n<1048576?Math.max(1,Math.round(n/1024))+" KB":(n/1048576).toFixed(1)+" MB";
type Sheet={name:string;rows:string[][];more:boolean};
const docKinds=["docx","xlsx","pptx","text"];
export default function FilePreview({file,files,cardId,onChange,onClose}:{file:Attachment;files:Attachment[];cardId:string;onChange:(f:Attachment)=>void;onClose:()=>void}){
 const index=files.findIndex(f=>f.key===file.key);
 const ref=useRef<HTMLDivElement>(null);
 const closeRef=useRef<HTMLButtonElement>(null);
 const [list,setList]=useState(true);
 useEffect(()=>{closeRef.current?.focus();const before=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=before}},[]);
 useEffect(()=>{function key(e:KeyboardEvent){if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;if(e.key==="ArrowLeft"&&index>0){e.preventDefault();onChange(files[index-1])}if(e.key==="ArrowRight"&&index<files.length-1){e.preventDefault();onChange(files[index+1])}}window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[index,files,onChange]);
 const Icon=fileIcon(file);
 return <div className="file-view-overlay" role="dialog" aria-modal="true" aria-label={file.name} ref={ref}>
  <header className="file-view-header"><button ref={closeRef} className="quiet back-files" onClick={onClose}><ArrowLeft size={18}/> <span>Материал руу буцах</span></button><div className="view-file-name"><Icon size={22}/><div><b>{file.name}</b><small>{label(file)} · {fmt(file.size)}</small></div></div><div className="file-view-actions">{safeInline(file.type)&&<a className="quiet" href={fileUrl(file,cardId)} target="_blank" rel="noopener noreferrer" title="Шинэ табд нээх"><ExternalLink size={18}/><span>Шинэ таб</span></a>}<a className="quiet" href={fileUrl(file,cardId,true)} title="Татах"><Download size={18}/><span>Татах</span></a><button className="icon-btn" onClick={onClose} aria-label="Хаах"><X/></button></div></header>
  <div className="file-view-main">
   <aside className={"view-file-list "+(list?"":"list-hidden")}><div className="view-list-title">Хавсралтууд <span>{files.length}</span></div>{files.map((f,i)=>{const ItemIcon=fileIcon(f);return <button key={f.key} className={i===index?"current":""} onClick={()=>onChange(f)} aria-current={i===index?"true":undefined}><ItemIcon size={21}/><div>{f.name}<small>{fmt(f.size)}</small></div></button>})}</aside>
   <section className="view-file-content"><PreviewContent key={file.key} file={file} cardId={cardId}/></section>
  </div>
  <footer className="file-view-footer"><button className="quiet" onClick={()=>setList(!list)}><FileText size={17}/><span>{list?"Жагсаалт нуух":"Жагсаалт харах"}</span></button><div className="file-view-nav"><button className="quiet" disabled={index<=0} onClick={()=>onChange(files[index-1])}><ChevronLeft size={21}/><span>Өмнөх</span></button><b>{index+1} / {files.length}</b><button className="quiet" disabled={index>=files.length-1} onClick={()=>onChange(files[index+1])}><span>Дараах</span><ChevronRight size={21}/></button></div><span className="view-key-hint">← → шилжих · Esc буцах</span></footer>
 </div>
}
function PreviewContent({file,cardId}:{file:Attachment;cardId:string}){
 const type=kind(file),url=fileUrl(file,cardId);
 const [error,setError]=useState(""),[loading,setLoading]=useState(docKinds.includes(type)),[html,setHtml]=useState(""),[plain,setPlain]=useState(""),[sheets,setSheets]=useState<Sheet[]>([]),[sheet,setSheet]=useState(0),[ppt,setPpt]=useState<ArrayBuffer|null>(null);
 useEffect(()=>{
 if(!docKinds.includes(type))return;
 if(file.size>(type==="text"?5:100)*1024*1024){setError("Энэ файл урьдчилан харахад хэт том байна. Татах боломж хэвээр.");setLoading(false);return}
 const controller=new AbortController();let active=true;
 async function read(){
  try{
   const res=await fetch(url+"&preview=1",{signal:controller.signal,cache:"no-store"});if(!res.ok)throw Error("Файлыг нээж чадсангүй.");
   if(type==="text"){const t=await res.text();if(active)setPlain(t)}
   else{
    const buffer=await res.arrayBuffer();if(!active)return;
    if(type==="pptx")setPpt(buffer);
    else if(type==="docx"){
     const [{default:mammoth},{default:DOMPurify}]=await Promise.all([import("mammoth"),import("dompurify")]);
     const result=await mammoth.convertToHtml({arrayBuffer:buffer},{externalFileAccess:false});
     const sanitized=DOMPurify.sanitize(result.value,{FORBID_TAGS:["a","style","form","iframe","svg","math","video","audio"],FORBID_ATTR:["srcset","style","id","name"]});
     if(active)setHtml(sanitized)
    }else{
     const {Workbook}=await import("exceljs");const wb=new Workbook();await wb.xlsx.load(buffer);
     const parsed:Sheet[]=wb.worksheets.map(ws=>{const nr=Math.min(ws.rowCount,300),nc=Math.min(ws.columnCount,60);const rows:string[][]=[];for(let r=1;r<=nr;r++){const a:string[]=[];for(let c=1;c<=nc;c++)a.push(ws.getCell(r,c).text||"");rows.push(a)}return {name:ws.name,rows,more:ws.rowCount>nr||ws.columnCount>nc}});if(active)setSheets(parsed)
    }
   }
  }catch(e){if(active&&!controller.signal.aborted)setError("Файлыг урьдчилан харах боломжгүй байна. Эвдэрсэн эсвэл дэмжигдэхгүй формат байж болно.")}
  finally{if(active)setLoading(false)}
 }
 read();return()=>{active=false;controller.abort()}
 },[file.size,type,url]);
 if(error)return <div className="preview-status"><FileText size={40}/><h3>Файл нээх боломжгүй</h3><p>{error}</p><a className="primary" href={fileUrl(file,cardId,true)}><Download size={18}/> Файл татах</a></div>;
 if(loading)return <div className="preview-status" role="status"><div className="preview-spinner"/><p>Файлыг нээж байна…</p></div>;
 if(type==="image")return <div className="media-preview"><img src={url} alt={file.name} onError={()=>setError("Зургийг ачаалж чадсангүй.")}/></div>;
 if(type==="video")return <div className="media-preview"><video src={url} controls playsInline preload="metadata" onError={()=>setError("Энэ видеоны кодекийг хөтөч дэмжихгүй эсвэл файл ачаалагдсангүй.")}/></div>;
 if(type==="audio")return <div className="preview-status"><Music size={48}/><h3>{file.name}</h3><audio src={url} controls onError={()=>setError("Аудио тоглуулах боломжгүй байна.")}/></div>;
 if(type==="pdf")return <iframe className="document-frame" title={file.name} src={url}/>;
 if(type==="text")return <pre className="text-file">{plain}</pre>;
 if(type==="docx")return <div className="office-view"><div className="preview-note">Word · Агуулгын урьдчилсан харагдац. Хуудасны эх загвар зөрж болно.</div><iframe title={file.name} sandbox="" className="document-frame" srcDoc={'<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:"><style>body{max-width:850px;margin:30px auto;padding:0 25px;color:#252e28;font:16px/1.65 Arial,sans-serif;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #ccd2cc;padding:6px}</style>'+html}/></div>;
 if(type==="xlsx")return <div className="office-view"><div className="preview-note">Excel · Нүдний утгуудын харагдац {sheets[sheet]?.more?"· Эхний 300 мөр, 60 багана":""}</div><div className="sheet-tabs">{sheets.map((s,i)=><button key={i} className={sheet===i?"current":""} onClick={()=>setSheet(i)}>{s.name}</button>)}</div><div className="sheet-scroll">{sheets[sheet]?.rows.length?<table className="sheet-table"><tbody>{sheets[sheet].rows.map((row,i)=><tr key={i}><th>{i+1}</th>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table>:<p>Хоосон хүснэгт</p>}</div></div>;
 if(type==="pptx"&&ppt)return <PptxFrame buffer={ppt} title={file.name} onError={()=>setError("PPTX слайдыг дүрслэх боломжгүй байна. PDF хувилбар нэмж үзээрэй.")}/>;
 return <div className="preview-status"><FileText size={48}/><h3>{label(file)} файлын харагдац дэмжигдээгүй</h3><p>Энэ форматыг татаж нээнэ. Шууд үзүүлэх бол PDF, PPTX, DOCX эсвэл XLSX болгож хадгалаарай.</p><a className="primary" href={fileUrl(file,cardId,true)}><Download size={18}/> Файл татах</a></div>
}
function PptxFrame({buffer,title,onError}:{buffer:ArrayBuffer;title:string;onError:()=>void}){
 const frame=useRef<HTMLIFrameElement>(null);const sent=useRef(false);const done=useRef(false);const [ready,setReady]=useState(false);
 function send(){if(!sent.current&&frame.current?.contentWindow){sent.current=true;frame.current.contentWindow.postMessage({kind:"pptx-data",buffer},"*")}}
 useEffect(()=>{function message(e:MessageEvent){if(e.source!==frame.current?.contentWindow)return;if(e.data?.kind==="pptx-ready")send();else if(e.data?.kind==="pptx-done"){done.current=true;setReady(true)}else if(e.data?.kind==="pptx-error"){done.current=true;onError()}}window.addEventListener("message",message);const timer=window.setTimeout(()=>{if(!done.current)onError()},90000);return()=>{window.removeEventListener("message",message);window.clearTimeout(timer)}},[buffer,onError]);
 return <div className="office-view"><div className="preview-note">{ready?"PowerPoint · Слайдуудыг доош гүйлгэж үзнэ. Зарим эффект, фонт эх файлаас зөрж болно.":"PowerPoint · Слайдуудыг бэлтгэж байна…"}</div><iframe ref={frame} title={title} sandbox="allow-scripts" className="document-frame" src="/pptx-viewer.html" onLoad={send}/></div>
}
