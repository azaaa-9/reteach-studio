import {init} from "pptx-preview";
const root=document.getElementById("slides");
document.addEventListener("click",e=>{if(e.target.closest?.("a"))e.preventDefault()});
window.addEventListener("message",async e=>{
 if(e.source!==parent||e.data?.kind!=="pptx-data"||!(e.data.buffer instanceof ArrayBuffer))return;
 try {
  const width=Math.max(320,Math.min(1300,document.documentElement.clientWidth-24));
  const viewer=init(root,{width,height:Math.round(width*9/16),mode:"list"});
  await viewer.preview(e.data.buffer);
  parent.postMessage({kind:"pptx-done"},"*");
 }catch{root.textContent="PPTX файлыг дүрслэх боломжгүй байна.";parent.postMessage({kind:"pptx-error"},"*")}
},{once:true});
parent.postMessage({kind:"pptx-ready"},"*");
