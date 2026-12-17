Light.editor=({div,el,btn})=>{
  const md=window.markdownit({html:false,linkify:true,breaks:true,maxNesting:24}).disable("image");
  md.linkify.set({fuzzyLink:false,fuzzyEmail:false});
  md.validateLink=url=>/^https?:\/\/[^/\s]/i.test(url);
  const htmlCache=new Map();
  function rich(p,text,assistant=false){
    const box=div(p,"md");
    const key=(assistant?"a":"m")+text;
    try{
      let output=htmlCache.get(key);
      if(output===undefined){
        const tokens=md.parse(text,{});
        // Normalize literal bullets only outside code blocks.
        if(assistant&&/^[•●] /m.test(text)){
          const lines=text.split("\n"),skip=new Set();
          for(const t of tokens)if(["fence","code_block"].includes(t.type)&&t.map)
            for(let i=t.map[0];i<t.map[1];i++)skip.add(i);
          output=md.render(lines.map((l,i)=>skip.has(i)?l:l.replace(/^[•●] /,"- ")).join("\n"));
        }else output=md.renderer.render(tokens,md.options,{});
        if(htmlCache.size>=120)htmlCache.delete(htmlCache.keys().next().value);
        htmlCache.set(key,output)
      }
      box.innerHTML=output.replace(/<br>\n/g,"<br>");
      for(const a of box.querySelectorAll("a")){
        a.target="_blank";a.rel="noopener noreferrer nofollow";a.referrerPolicy="no-referrer"
      }
      for(const t of box.querySelectorAll("table")){
        const d=document.createElement("div");d.className="mdTable";t.replaceWith(d);d.append(t)
      }
      for(const pre of box.querySelectorAll("pre")){
        const code=pre.querySelector("code");if(!code)continue;
        if(code.className&&code.textContent.length<=48000){
          const source=code.textContent;
          const re=/(\/\/[^\n]*|#[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:true|false|null|function|let|const|var|async|await|return|if|else|for|while|new|def|class|import|from|in|of|try|except|SELECT|FROM|WHERE|INSERT|UPDATE|JOIN)\b|\b\d+(?:\.\d+)?\b)/g;
          code.replaceChildren();source.split(re).forEach((piece,index)=>{
            if(index%2)el(code,"span",/^[#\/]/.test(piece)?"qComment":/^["']/.test(piece)?"qStr":/^\d/.test(piece)?"qNum":"qKeyword",piece);
            else code.append(document.createTextNode(piece))
          })
        }
        const d=document.createElement("div");d.className="mdCode";pre.replaceWith(d);
        const bar=div(d,"");el(bar,"span","",code.className.replace(/^language-/,"").slice(0,36)||"代码");
        const copy=btn(bar,"复制代码",async()=>{
          await navigator.clipboard.writeText(code.textContent.replace(/\n$/,""));
          copy.textContent="已复制";setTimeout(()=>copy.textContent="复制代码",1600)
        });d.append(pre)
      }
      if(assistant){
        const last=box.lastElementChild;
        if(last?.tagName==="P"){
          const lines=last.innerHTML.split(/<br\s*\/?>/i).map(line=>{const tmp=document.createElement("div");tmp.innerHTML=line;return tmp.textContent.trim()}).filter(Boolean);
          const pairs=[];
          for(let i=0;i<lines.length;i+=2){
            const m=lines[i].match(/^\[(\d+)\]\s*(.+)$/),u=lines[i+1];
            if(!m||!/^https?:\/\/\S+$/i.test(u))break;
            pairs.push([m[1],m[2],new URL(u)])
          }
          if(pairs.length&&pairs.length*2===lines.length){
            last.remove();const refs=div(box,"refs");
            el(refs,"small","","参考来源 · "+pairs.length);
            for(const [n,t,url] of pairs){
              const a=el(refs,"a","","["+n+"] "+t);a.href=url.href;a.target="_blank";a.rel="noopener noreferrer nofollow";
              el(a,"small","","  · "+url.hostname+" ↗")
            }
          }
        }
      }
    }catch{box.textContent=text;box.style.whiteSpace="pre-wrap"}
  }
return rich;
};
Light.write=({d,kind,x,user,div,el,btn,rich,ai,save,toast,seed,api})=>{
 const key="askDraft:"+user.id+":"+kind+":"+(x?.id||0);
 let initial={};try{initial=JSON.parse(localStorage.getItem(key)||"{}")}catch{}
 const editing=kind==="edit",reply=["comment","answer"].includes(kind),poll=kind==="poll";
 const form=div(d,"qWrite");
 function inp(t,val="",type="text"){let i=el(form,"input");i.type=type;i.placeholder=t;i.ariaLabel=t;i.value=val;return i}
 const title=inp("标题",initial.title??(editing?x.title:""));title.maxLength=150;
 title.hidden=reply||kind==="moment"||editing&&!x.title;
 const dialog=d.closest("dialog");
 dialog.classList.add("qWriter");
 const modes=div(dialog.querySelector(".head"),"qTools qModes");
 modes.after(dialog.querySelector(".head > button"));
 const tools=div(form,"qTools qFormats"),panes=div(form,"qPanes"),body=el(panes,"textarea");
 body.setAttribute("aria-label","Markdown 正文");
 body.value=seed||initial.body||(editing?x.body:"");body.placeholder="写下你的想法，支持 Markdown、粘贴或拖入图片";body.maxLength=32000;
 const preview=div(panes,"qCard qProof");preview.hidden=true;
 const tags=inp("话题，用空格分隔",initial.tags||"");tags.hidden=editing||reply;tags.maxLength=150;
 const options=inp("投票选项，用 | 分隔",initial.options||""),deadline=inp("截止时间",initial.deadline||"","datetime-local"),multi=el(form,"select");
 for(const t of ["单选","多选"])el(multi,"option","",t);multi.selectedIndex=initial.multi?1:0;
 options.hidden=deadline.hidden=multi.hidden=!poll;
 const schedule=inp("定时发布",initial.publish||"","datetime-local");schedule.hidden=!schedule.value;
 const images=div(form,"qPhotos"),files=inp("图片","","file");files.multiple=true;files.accept="image/jpeg,image/png,image/webp";files.hidden=true;
 const tip=div(form,"qInfo"),bar=div(form,"qTools");let photos=initial.photos||[],uploads=0;
 function snap(){return {body:body.value,title:title.value,tags:tags.value,options:options.value,deadline:deadline.value,multi:!!multi.selectedIndex,publish:schedule.value,photos}}
 function cache(){try{localStorage.setItem(key,JSON.stringify(snap()));tip.textContent=body.value.length+" 字 · 草稿已保存至此浏览器"}catch{tip.textContent="草稿保存失败，请检查浏览器空间"}}
 let mode="编辑",timer;
 const wide=matchMedia("(min-width:900px)");
 function render(){
   clearTimeout(timer);
   preview.replaceChildren();
   if(body.value)rich(preview,body.value);
   else div(preview,"qInfo","输入正文后在这里预览");
 }
 function switchMode(next){
   mode=next;
   tools.hidden=body.hidden=mode==="预览";preview.hidden=mode==="编辑";
   panes.classList.toggle("split",mode==="分栏");
   for(const b of modes.children){
     b.classList.toggle("qOn",b.textContent===mode);
     b.setAttribute("aria-pressed",b.textContent===mode);
   }
   if(!preview.hidden)render();
 }
 for(const label of ["编辑","分栏","预览"])btn(modes,label,()=>switchMode(label));
 switchMode("编辑");
 const resize=()=>{if(!wide.matches&&mode==="分栏")switchMode("编辑")};
 wide.addEventListener("change",resize);
 dialog.addEventListener("close",()=>{wide.removeEventListener("change",resize);clearTimeout(timer)},{once:true});
 form.oninput=cache;
 body.oninput=()=>{if(mode==="分栏"){clearTimeout(timer);timer=setTimeout(render,180)}};
 function insert(left,right,sample="内容"){
   if(mode==="预览")switchMode("编辑");
   const a=body.selectionStart,b=body.selectionEnd,selected=body.value.slice(a,b)||sample;
   if(left.startsWith("\n")&&(!a||body.value[a-1]==="\n"))left=left.slice(1);
   if(body.value.length-b+a+left.length+selected.length+right.length>body.maxLength)return toast("正文长度超限");
   body.setRangeText(left+selected+right,a,b,"end");
   body.focus();body.setSelectionRange(a+left.length,a+left.length+selected.length);
   cache();if(mode==="分栏")render();
 }
 const formats=[["标题","\n## ","","小标题"],["粗体","**","**"],["斜体","*","*"],["删除线","~~","~~"],["引用","\n> ",""],["列表","\n- ",""],["编号","\n1. ",""],["行内代码","`","`"],["代码","\n```\n","\n```\n"],["链接","[","](https://)"],["表格","\n| "," | 数值 |\n| --- | --- |\n| 示例 | 1 |\n","项目"],["分隔线","\n\n---\n\n","",""]];
 for(const [label,...args] of formats)btn(tools,label,()=>insert(...args));
 body.addEventListener("keydown",e=>{
   if(!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing)return;
   const f=formats[({b:1,i:2,k:9})[e.key.toLowerCase()]];
   if(f){e.preventDefault();insert(...f.slice(1))}
 });
 function paint(){images.replaceChildren();for(const path of photos){const img=el(images,"img");img.src=api.storage.from("light-ask").getPublicUrl(path).data.publicUrl;img.title="点击移除";img.onclick=()=>{photos=photos.filter(v=>v!==path);paint();cache()}}}
 paint();
 async function upload(batch){
   if(editing||uploads)return;
   uploads++;try{
    for(const f of batch){
     if(photos.length>=9||f.size>5242880||!["image/jpeg","image/png","image/webp"].includes(f.type)){toast("最多 9 张，每张限 5 MB 的 JPG、PNG 或 WebP");continue}
     const path=user.id+"/"+crypto.randomUUID()+"."+f.type.split("/")[1];
     tip.textContent="图片上传中…";
     const {error}=await api.storage.from("light-ask").upload(path,f);if(error)throw error;
     photos.push(path);paint();cache()
    }
   }catch{toast("图片上传失败")}finally{uploads--;files.value=""}
 }
 if(!editing){
  btn(tools,"图片",()=>files.click());files.onchange=()=>upload(files.files);
  body.ondragover=e=>e.preventDefault();body.ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();upload(e.dataTransfer.files)}};
  body.onpaste=e=>{if(e.clipboardData.files.length)upload(e.clipboardData.files)};
  const illustrate=btn(tools,"✦ 配图",async()=>{
    if(photos.length>=9)return toast("最多 9 张图片");
    if(!body.value.trim())return toast("请先填写正文或画面描述");
    illustrate.disabled=true;uploads++;tip.textContent="小沐正在生成配图…";
    try{const path=await ai("配图",body.value);photos.push(path);paint();cache()}
    finally{uploads--;illustrate.disabled=false;if(tip.textContent.includes("生成配图"))tip.textContent="未生成配图，可手动上传"}
  });
  if(!reply&&!poll)btn(tools,"定时",()=>{schedule.hidden=!schedule.hidden;if(schedule.hidden)schedule.value="";cache()})
 }
 for(const [label,tgt] of [["润色",body],["整理讨论",body],["审核建议",body],["拟标题",title],["推荐话题",tags]]){
  if(tgt.hidden)continue;
  const b=btn(tools,"✦ "+label,async()=>{if(!body.value.trim())return;b.disabled=true;try{
    const text=await ai(label,body.value);
    if(tgt===body){switchMode(wide.matches?"分栏":"预览");preview.replaceChildren();rich(preview,text);if(label!=="审核建议")btn(preview,"采用整理结果",()=>{body.value=text;cache();switchMode("编辑")},"solid")}
    else{tgt.value=text.slice(0,150);cache()}
  }finally{b.disabled=false}})
 }
 btn(bar,"清空草稿",()=>{localStorage.removeItem(key);body.value=tags.value=title.value=options.value=schedule.value="";photos=[];paint();switchMode("编辑");tip.textContent="草稿已清空"});
 const publish=btn(bar,editing?"保存修改":"发布",async()=>{
   if(uploads)return toast("请等待图片上传完成");
   const a=snap();if(!a.body.trim()||(!title.hidden&&!a.title.trim()))return toast("请填写标题和正文");
   a.options=a.options.split(/[|｜]/).map(t=>t.trim()).filter(Boolean);
   if(poll&&(!a.deadline||Date.parse(a.deadline)<=Date.now()||a.options.length<2||a.options.length>10))return toast("请填写 2–10 项及未来的截止时间");
   for(const k of ["publish","deadline"])a[k]=a[k]?new Date(a[k]).toISOString():null;
   publish.disabled=true;try{await save(a);localStorage.removeItem(key)}finally{publish.disabled=false}
 },"solid");
 if(!title.hidden)title.focus();else body.focus();
};
