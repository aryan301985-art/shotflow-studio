"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const fields=["title","duration","rate","aspect","characters","locationTag","location","style","rules"];
  const colors=["#9be6c2","#72b6f9","#c0a7f9","#f2b48d","#e3d17f","#91d0e8"];
  const clone=o=>JSON.parse(JSON.stringify(o));
  const blank=()=>({camera:"Medium close-up",speaker:"",dialogue:"",action:"",hold:0.3});
  let project=clone(ShotFlow.defaults);
  let toastTimer;
  try {const stored=localStorage.getItem("shotflow-v1");if(stored)project=ShotFlow.normalize(JSON.parse(stored));}catch{}
  function toast(message){$("toast").textContent=message;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,2700);}
  function persist(){try{localStorage.setItem("shotflow-v1",JSON.stringify(project));}catch{}}
  function el(tag,props={},text){const n=document.createElement(tag);Object.assign(n,props);if(text!==undefined)n.textContent=text;return n;}
  function label(text,control){const n=el("label",{},text);n.append(control);return n;}
  function control(s,key,kind,options={}){
    const n=el(kind,options); n.value=s[key];
    n.addEventListener("input",()=>{s[key]=key==="hold"?Number(n.value):n.value;refresh();});
    return n;
  }
  function renderShots(){
    $("shots").replaceChildren();
    $("shot-count").textContent="("+project.shots.length+")";
    project.shots.forEach((s,i)=>{
      const box=el("article",{className:"shot"}),head=el("div",{className:"shothead"}),tools=el("div",{className:"shot-tools"});
      head.append(el("span",{className:"shot-number"},"SHOT "+String(i+1).padStart(2,"0")));
      function action(name, title, handler,disabled=false,cls=""){const b=el("button",{type:"button",title,disabled,className:cls},name);b.setAttribute("aria-label",title+" "+(i+1));b.addEventListener("click",handler);tools.append(b);}
      action("↑","Move shot up",()=>move(i,-1),i===0);action("↓","Move shot down",()=>move(i,1),i===project.shots.length-1);
      action("Duplicate","Duplicate shot",()=>{if(project.shots.length>=100)return;project.shots.splice(i+1,0,clone(s));renderShots();refresh();},project.shots.length>=100);
      action("×","Remove shot",()=>{project.shots.splice(i,1);renderShots();refresh();},project.shots.length===1,"remove");
      head.append(tools);box.append(head);
      const row=el("div",{className:"fields two"});
      const camera=control(s,"camera","input",{placeholder:"Camera framing"});
      camera.setAttribute("list","camera-options");
      row.append(label("Camera",camera),label("Speaker",control(s,"speaker","input",{placeholder:"Character name (optional)"})));
      box.append(row,label("Visual action",control(s,"action","textarea",{rows:2,placeholder:"Blocking, movements, expressions, props"})),
        label("Dialogue — preserved verbatim",control(s,"dialogue","textarea",{rows:3,placeholder:"Paste dialogue in any language"})),
        label("Extra action time (seconds)",control(s,"hold","input",{type:"number",min:0,max:60,step:.1})));
      $("shots").append(box);
    });
    $("add").disabled=project.shots.length>=100;
  }
  const dl=el("datalist",{id:"camera-options"});ShotFlow.cameras.forEach(c=>dl.append(el("option",{value:c})));document.body.append(dl);
  function move(i,d){const [s]=project.shots.splice(i,1);project.shots.splice(i+d,0,s);renderShots();refresh();}
  function renderProject(){fields.forEach(f=>{$(f).value=project[f]});renderShots();refresh();}
  function refresh(){
    let p;
    try{p=ShotFlow.plan(project);}catch(e){
      $("warning").textContent=e.message;$("warning").hidden=false;$("status").textContent="Check settings";$("status").className="status over";
      $("target").textContent=$("planned").textContent=$("words").textContent="—";$("timeline").replaceChildren();$("timings").replaceChildren();$("output").textContent="Correct the settings to generate a prompt.";
      $("copy").disabled=$("download").disabled=$("save").disabled=true;return;
    }
    $("copy").disabled=$("download").disabled=$("save").disabled=false;
    $("target").textContent=p.target.toFixed(1)+"s";$("planned").textContent=p.total.toFixed(1)+"s";$("words").textContent=p.wordCount;
    $("status").textContent=p.exceeds?"Over target":"Fits target";$("status").className="status"+(p.exceeds?" over":"");
    $("warning").hidden=!p.exceeds;
    $("warning").textContent="Estimated minimum is "+p.minimum.toFixed(1)+"s. Add at least "+p.extraNeeded.toFixed(1)+"s or revise the speech rate. No dialogue has been removed.";
    $("timeline").className="timeline";$("timeline").replaceChildren();$("timings").replaceChildren();
    p.shots.forEach((s,i)=>{
      const color=colors[i%colors.length],bar=el("span");
      bar.style.background=color;bar.style.flex=String(s.duration);bar.title="Shot "+(i+1)+": "+s.duration.toFixed(1)+"s";$("timeline").append(bar);
      const line=el("div",{className:"timing"}),name=el("b"),dot=el("span",{className:"dot"});dot.style.background=color;
      name.append(dot,document.createTextNode("Shot "+(i+1)));line.append(name,el("span",{},s.start.toFixed(1)+"–"+s.end.toFixed(1)+"s · "+s.count+" words"));$("timings").append(line);
    });
    $("output").textContent=ShotFlow.prompt(project);persist();
  }
  fields.forEach(f=>$(f).addEventListener("input",()=>{project[f]=["rate","duration"].includes(f)?Number($(f).value):$(f).value;refresh();}));
  $("add").addEventListener("click",()=>{if(project.shots.length>=100)return;project.shots.push(blank());renderShots();refresh();});
  $("new").addEventListener("click",()=>{if(!confirm("Start a blank project? Export your current project first if you want to keep it."))return;project={...clone(ShotFlow.defaults),title:"Untitled video",characters:"",locationTag:"",location:"",shots:[blank()]};renderProject();toast("New project created.");});
  function download(content,ext,type){const name=(project.title||"shotflow-project").replace(/[^\p{L}\p{N}._-]+/gu,"-").replace(/^-+|-+$/g,"")||"shotflow-project";const url=URL.createObjectURL(new Blob([content],{type}));const a=el("a",{href:url,download:name+"."+ext});a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $("save").addEventListener("click",()=>{download(JSON.stringify(project,null,2),"json","application/json;charset=utf-8");toast("Project exported.");});
  $("download").addEventListener("click",()=>{download(ShotFlow.prompt(project),"txt","text/plain;charset=utf-8");toast("Prompt exported.");});
  $("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("output").textContent);toast("Prompt copied.");}catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents($("output"));selection.removeAllRanges();selection.addRange(range);toast("Prompt selected. Use your device’s copy command.");}});
  $("import").addEventListener("click",()=>$("file").click());
  $("file").addEventListener("change",async()=>{const file=$("file").files[0];if(!file)return;try{if(file.size>2_000_000)throw Error("Project file exceeds 2 MB.");const next=ShotFlow.normalize(JSON.parse(await file.text()));if(confirm("Replace the current project with this imported file?")){project=next;renderProject();toast("Project imported.");}}catch(e){toast("Import failed: "+e.message);}finally{$("file").value="";}});
  renderProject();
})();
