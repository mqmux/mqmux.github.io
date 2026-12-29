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
 let initial={}, lastRaw=null;
 try{
   lastRaw=localStorage.getItem(key);
   initial=JSON.parse(lastRaw||"{}")||{};
 }catch{}
 const editing=kind==="edit",reply=["comment","answer"].includes(kind),poll=kind==="poll";
 const existing=!!(initial.body||initial.title||initial.tags||initial.options||initial.photos?.length);
 const incoming=typeof seed==="string"?{body:seed}:seed;
 const original={body:editing?x.body:"",title:editing?x.title:""};
 const first=existing?initial:{...original,...incoming};
 const top=div(d,"cwLine cwEditorTop");
 const modes=div(top,"qTools qModes");
 const counter=div(top,"qInfo grow cwCount");
 const status=div(top,"qInfo cwStatus");
 const notice=div(d,"cwNotice");notice.hidden=true;
 const form=div(d,"qWrite");
 function inp(t,val="",type="text",p=form){let i=el(p,"input");i.type=type;i.placeholder=t;i.setAttribute("aria-label",t);i.value=val;return i}
 const title=inp("标题",first.title??original.title);title.maxLength=150;title.className="cwTitle";
 title.placeholder=kind==="question"?"你的问题是什么？":poll?"输入投票主题":"输入标题";
 title.hidden=reply||kind==="moment"||editing&&!x.title;
 const tools=div(form,"qTools qFormats"),panes=div(form,"qPanes"),body=el(panes,"textarea");
 tools.setAttribute("role","group");tools.setAttribute("aria-label","排版工具");
 body.setAttribute("aria-label","Markdown 正文");
 body.value=first.body??original.body;body.maxLength=32000;
 body.placeholder=({question:"补充背景和你已经尝试过的方法…",poll:"说明投票背景和选项…",moment:"有什么新鲜事？",comment:"写下你的评论…",answer:"分享你的经验和看法…"})[kind]||"开始写作，支持 Markdown…";
 const preview=div(panes,"qCard qProof");preview.hidden=true;
 const attachments=div(form,"cwLine cwActions");
 const aiTools=div(form,"qTools cwAssist");aiTools.hidden=true;
 const images=div(form,"cwImages");
 const files=inp("图片","","file");files.multiple=true;files.accept="image/jpeg,image/png,image/webp";files.hidden=true;
 const tags=inp("添加话题，用空格分隔",initial.tags||"");tags.hidden=editing||reply;tags.maxLength=150;
 const pollBox=div(form,"cwPoll");pollBox.hidden=!poll;
 const pollTop=div(pollBox,"cwLine");
 el(pollTop,"strong","grow","投票选项");
 const multi=el(pollTop,"select");multi.setAttribute("aria-label","选择方式");
 for(const t of ["单选","多选"])el(multi,"option","",t);multi.selectedIndex=initial.multi?1:0;
 const options=div(pollBox,"cwOptions");
 const add=btn(pollBox,"＋ 添加选项",()=>{addOption("").focus();cache()},"cwLink");
 const when=el(pollBox,"label","cwLine cwDate","投票截止");
 const deadline=inp("截止时间",initial.deadline||"","datetime-local",when);
 function refreshOptions(){
   const rows=[...options.children];
   add.disabled=rows.length>=10;
   rows.forEach((row,i)=>{
     const name="选项 "+(i+1);
     row.firstChild.placeholder=name;
     row.firstChild.setAttribute("aria-label",name);
     row.lastChild.hidden=rows.length<=2;
     row.lastChild.setAttribute("aria-label","删除"+name);
   });
 }
 function addOption(val){
   const row=div(options,"cwLine");
   const field=inp("选项",val,"text",row);
   btn(row,"×",()=>{row.remove();refreshOptions();cache()});
   refreshOptions();return field;
 }
 function setOptions(values){
   options.replaceChildren();
   if(!poll)return;
   for(const v of values)addOption(v);
   while(options.children.length<2)addOption("");
 }
 setOptions(Array.isArray(initial.choices)?initial.choices:String(initial.options||"").split(/[|｜]/));
 const scheduleBox=el(form,"label","cwLine cwDate","发布时间");
 const schedule=inp("定时发布",initial.publish||"","datetime-local",scheduleBox);scheduleBox.hidden=!schedule.value;
 const tip=div(form,"qInfo cwFeedback");tip.setAttribute("role","status");
 const bar=div(form,"cwLine cwFooter");
 let photos=Array.isArray(initial.photos)?initial.photos.slice(0,9):[],uploads=0,saving=false;
 function snap(){
   const choices=[...options.querySelectorAll("input")].map(a=>a.value);
   return {body:body.value,title:title.value,tags:tags.value,choices,options:choices.some(Boolean)?choices.join("|"):"",deadline:deadline.value,multi:!!multi.selectedIndex,publish:schedule.value,photos};
 }
 function count(){counter.textContent=body.value.length.toLocaleString()+" 字"}
 function cache(){
   if(!d.isConnected||saving)return;
   count();
   try{
     if(localStorage.getItem(key)!==lastRaw){
       status.textContent="其他页面已更新，自动保存已暂停";return;
     }
     const raw=JSON.stringify({...snap(),updated:Date.now()});
     localStorage.setItem(key,raw);lastRaw=raw;
     status.textContent="已存本机草稿";
   }catch{status.textContent="本机草稿保存失败，请复制备份"}
 }
 count();
 if(existing)status.textContent="已恢复草稿";
 if(incoming&&existing){
   notice.hidden=false;
   el(notice,"span","grow",editing?"已恢复草稿，要用选中的历史版本替换吗？":"已恢复文章草稿，要插入选中的聊天内容吗？");
   btn(notice,editing?"使用历史版本":"追加到正文",()=>{
     body.value=editing?incoming.body:[body.value,incoming.body].filter(Boolean).join("\n\n");
     if(incoming.title!=null)title.value=incoming.title;
     notice.hidden=true;cache();switchMode("编辑")
   },"cwLink");
   btn(notice,"保留草稿",()=>notice.hidden=true);
 }else if(incoming)cache();
 let mode="编辑",timer;
 const wide=matchMedia("(min-width:900px)");
 function render(){
   clearTimeout(timer);
   preview.replaceChildren();
   if(!preview.isConnected)return;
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
 const toolLabels=["H₂","B","I","S","引用","列表","编号","‹ ›","代码块","链接","表格","分隔线"];
 formats.forEach(([label,...args],i)=>{
   const b=btn(tools,toolLabels[i],()=>insert(...args));
   b.title=label;b.setAttribute("aria-label",label);
 });
 body.addEventListener("keydown",e=>{
   if(!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing)return;
   const f=formats[({b:1,i:2,k:9})[e.key.toLowerCase()]];
   if(f){e.preventDefault();insert(...f.slice(1))}
 });
 function paint(){
   images.replaceChildren();
   for(const path of editing?x.photos||[]:photos){
     const box=div(images,"cwImage"),img=el(box,"img");
     img.src=api.storage.from("light-ask").getPublicUrl(path).data.publicUrl;
     img.alt="配图 "+images.children.length;
     if(!editing){
       const remove=btn(box,"×",()=>{photos=photos.filter(v=>v!==path);paint();cache()});
       remove.setAttribute("aria-label","移除"+img.alt);
     }
   }
 }
 paint();
 async function upload(batch){
   if(editing||uploads)return toast("请等待图片上传完成");
   uploads++;try{
    for(const f of Array.from(batch)){
     if(!form.isConnected)break;
     if(photos.length>=9||f.size>5242880||!["image/jpeg","image/png","image/webp"].includes(f.type)){toast("最多 9 张，每张限 5 MB 的 JPG、PNG 或 WebP");continue}
     const path=user.id+"/"+crypto.randomUUID()+"."+f.type.split("/")[1];
     tip.textContent="图片上传中…";
     const {error}=await api.storage.from("light-ask").upload(path,f);if(error)throw error;
     photos.push(path);paint();cache();tip.textContent=""
    }
   }catch{tip.textContent="图片上传失败，请重试。"}finally{uploads--;files.value=""}
 }
 const assist=btn(attachments,"✦ 小沐助手",()=>{
   aiTools.hidden=!aiTools.hidden;assist.setAttribute("aria-expanded",String(!aiTools.hidden))
 },"cwLink");
 assist.setAttribute("aria-expanded","false");
 let timing;
 function updateSchedule(){
   if(!timing)return;
   timing.setAttribute("aria-pressed",String(!scheduleBox.hidden));
   timing.textContent=scheduleBox.hidden?"定时发布":"取消定时";
   publish.textContent=scheduleBox.hidden?"发布":"确认定时";
 }
 if(!editing){
  btn(attachments,"＋ 图片",()=>files.click()).title="粘贴、拖入或选择图片，最多 9 张，每张限 5 MB";
  files.onchange=()=>upload(files.files);
  body.ondragover=e=>e.preventDefault();body.ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();upload(e.dataTransfer.files)}};
  body.onpaste=e=>{if(e.clipboardData.files.length)upload(e.clipboardData.files)};
  const illustrate=btn(aiTools,"配图",async()=>{
    if(uploads)return toast("请等待图片上传完成");
    if(photos.length>=9)return toast("最多 9 张图片");
    if(!body.value.trim())return toast("请先填写正文或画面描述");
    illustrate.disabled=true;uploads++;tip.textContent="小沐正在生成配图…";
    try{const path=await ai("配图",body.value);photos.push(path);paint();cache();tip.textContent=""}
    finally{uploads--;illustrate.disabled=false;if(tip.textContent.includes("生成配图"))tip.textContent="未生成配图，可手动上传"}
  });
  if(!reply&&!poll)timing=btn(attachments,"定时发布",()=>{
    scheduleBox.hidden=!scheduleBox.hidden;
    if(scheduleBox.hidden)schedule.value="";else schedule.focus();
    updateSchedule();cache()
  })
 }
 for(const [label,tgt] of [["润色",body],["整理讨论",body],["审核建议",body],["拟标题",title],["推荐话题",tags]]){
  if(tgt.hidden)continue;
  const b=btn(aiTools,label,async()=>{if(!body.value.trim())return toast("请先输入正文");
    b.disabled=true;b.textContent="生成中…";try{
    const text=await ai(label,body.value);
    if(!form.isConnected||saving)return;
    switchMode(wide.matches?"分栏":"预览");preview.replaceChildren();rich(preview,text);
    if(label!=="审核建议")btn(preview,"采用"+label+"结果",()=>{
      if(text.length>tgt.maxLength && tgt===body)return toast("生成内容超过正文上限");
      tgt.value=text.slice(0,tgt.maxLength);cache();switchMode("编辑");
    },"qPrimary");
    btn(preview,"返回编辑",()=>switchMode("编辑"));
    preview.scrollIntoView({block:"nearest"});
  }finally{b.disabled=false;b.textContent=label}})
 }
 function removeDraft(){
   try{
     if(localStorage.getItem(key)!==lastRaw)return false;
     localStorage.removeItem(key);lastRaw=null;return true;
   }catch{return false}
 }
 const clear=btn(bar,editing?"恢复原文":"清空草稿",()=>{
   if(uploads)return toast("请等待图片上传完成");
   clear.hidden=true;question.hidden=false
 },"cwQuiet");
 const question=div(bar,"cwLine");question.hidden=true;
 btn(question,"取消",()=>{clear.hidden=false;question.hidden=true});
 btn(question,"确认清空",()=>{
   if(uploads)return toast("请等待图片上传完成");
   if(!removeDraft())return toast("草稿已更新或不可访问，请先检查本机草稿");
   body.value=original.body;title.value=original.title;
   tags.value=deadline.value=schedule.value="";
   scheduleBox.hidden=true;multi.selectedIndex=0;setOptions([]);
   clear.hidden=false;notice.hidden=question.hidden=true;
   photos=[];paint();switchMode("编辑");updateSchedule();count();
   status.textContent="草稿已清空";tip.textContent="";
 },"cwDanger");
 div(bar,"grow");
 const publish=btn(bar,editing?"保存修改":reply?(kind==="answer"?"发布回答":"发表评论"):"发布",async()=>{
   if(saving)return;
   if(uploads)return toast("请等待图片上传完成");
   const a=snap();
   if(!title.hidden&&!a.title.trim()){title.focus();return toast("请填写标题")}
   if(!a.body.trim()){switchMode("编辑");body.focus();return toast("请填写正文")}
   if(a.body.length>32000 || a.title.length>150)return toast("标题最多 150 字，正文最多 32,000 字");
   a.options=a.choices.map(t=>t.trim()).filter(Boolean);delete a.choices;
   if(poll){
     if(!a.deadline||!(Date.parse(a.deadline)>Date.now()))return toast("请填写未来的截止时间");
     if(a.options.length<2||a.options.length>10||new Set(a.options).size!==a.options.length)return toast("请填写 2–10 个不同的选项");
     if(JSON.stringify(a.options).length+a.options.length>800)return toast("选项总长度超限，请缩短内容");
   }
   if(!scheduleBox.hidden&&!(Date.parse(a.publish)>Date.now()))return toast("请选择未来的发布时间或取消定时");
   for(const k of ["publish","deadline"])a[k]=a[k]?new Date(a[k]).toISOString():null;
   const label=publish.textContent;
   cache();saving=true;publish.disabled=true;d.inert=true;publish.textContent="提交中…";
   try{await save(a);removeDraft()}
   catch(e){
     tip.textContent=e.message||"提交失败，请重试";
     if(photos.length)tip.textContent+="。如果草稿图片已超过 7 天，请移除后重新上传。";
     if(form.isConnected)toast("未提交成功，已保留编辑内容");
   }finally{
     saving=false;publish.disabled=false;publish.textContent=label;d.inert=false;
   }
 },"qPrimary");
 updateSchedule();
 if(matchMedia("(pointer:fine)").matches)(title.hidden?body:title).focus({preventScroll:true});
};
