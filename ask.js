Light.ask=ctx=>{
 const {$,api,btn,div,el,pop,close,rich,toast,get,enter,rpc,login,toggle,user,rooms,title,tab,go}=ctx;
 const root=$("forum"),types={question:"提问",answer:"回答",article:"文章",moment:"动态",poll:"投票",comment:"评论"};
 const modes={recommend:"推荐",new:"最新",hot:"热榜",following:"关注",unanswered:"待回答",question:"问答",article:"文章",moment:"动态",poll:"投票",mine:"我的创作",save:"我的收藏",watch:"关注的问题",view:"浏览历史"};
 let version=0,unread=0,live,can=false;
 const assistantName=()=> "✦ "+LightBot.name+" · AI";
 function refreshBot(){
   for(const node of root.querySelectorAll(".askBotAuthor"))node.textContent=assistantName();
   for(const node of root.querySelectorAll(".askBotFace"))LightBot.show(node);
   for(const node of root.querySelectorAll(".askBotAction"))node.textContent="✦ "+LightBot.name;
   for(const node of root.querySelectorAll(".askBotEditor"))node.textContent="✦ "+LightBot.name+"助手";
 }
 window.addEventListener("lightbotchange",refreshBot);
 LightBot.load();
 const dt=t=>new Date(t).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
 const call=async(op,data={})=>{
  const {data:v,error:e}=await api.rpc("ask_api",{p:{...data,op}});
    if(e)throw Error(({locked:"讨论已关闭",vote:"投票已截止或选项无效",rate:"发布过于频繁",blocked:"已屏蔽", "account required":"仅正式账号可参与",
      "private entry":"内容已设为仅自己可见","visibility changed":"可见范围在其他设备上改过了，请刷新后核对草稿",
      "home fields":"请核对主页主题、短句和标签","home cover":"封面图片格式或大小不合适，请重新选择","photo":"配图已失效或已被使用，请重新上传"
    })[e.message]||"操作未完成，请刷新重试");return v;
 };
 const goto=h=>{close();if(location.hash==="#"+h)route();else location.hash=h};
 function chat(){close();location.hash="chat";root.hidden=true;document.body.classList.remove("reading");requestAnimationFrame(ctx.seen)}
 Light.chat=chat;
 let resumeHash;
 function loginNow(type="登录"){
   resumeHash=location.hash.slice(1);
   chat();login(type);
 }
 Light.resume=()=>{if(resumeHash){const h=resumeHash;resumeHash=null;goto(h)}};
 Light.back=fallback=>{if(history.state?.lightFrom)history.back();else goto(fallback)};
 function eligible(){
   if(can && user()&&!user().is_anonymous)return true;
   if(!user())loginNow();else toast("请使用正式账号参与轻问");return false
 }
 const heading=x=>x.title||x.body.slice(0,46);
 function nav(p,t,h,c=""){
   const a=el(p,"a",("pageLink "+c).trim(),t);
   a.href="#"+h;
   a.addEventListener("click",e=>{
      if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey && a.hash===location.hash){
        e.preventDefault();close();root.scrollTo({top:0,behavior:"smooth"});
      }
   });
   return a;
 }
 const paths={
   lock:"M6 10V7a6 6 0 0 1 12 0v3M4 10h16v11H4zM12 14v3",
   paper:"M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h4",
   user:"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
   compass:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 8l-2.4 5.6L8 16l2.4-5.6z",
   heart:"M20 5a5.4 5.4 0 0 0-8 1 5.4 5.4 0 0 0-8-1C-1 10 5 15 12 21c7-6 13-11 8-16Z",
   trend:"M3 18l6-7 4 4 8-9m-7 0h7v7",
   help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3v.25",
   poll:"M4 20V9h4v11H4ZM10 20V4h4v16h-4ZM16 20v-8h4v8h-4Z",
   thumb:"M3 10h4v11H3zM7 11l5-9q4 0 2 7h5q3 0 2 4l-2 6q-.5 2-3 2H7",
   down:"M5 9l7 7 7-7",
   bookmark:"M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5z",
   share:"M14 3l7 6-7 6v-4C7 11 5 15 3 19c0-9 4-12 11-12z",
   check:"M4 12l5 5 11-11",
   refresh:"M21 4v6h-6m-12 10v-6h6M20 10a8 8 0 0 0-15-3M4 14a8 8 0 0 0 15 3",
   sun:"M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"
 };
 function visual(node,k){
    const icon=paths[k]?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>':ctx.icon(k);
    node.insertAdjacentHTML("afterbegin",icon);
    node.firstElementChild.setAttribute("aria-hidden","true");return node
 }
 function tag(b,t){b.title=t;b.setAttribute("aria-label",t);return b}
 function post(id){goto("post/"+id)}
 const link=x=>location.origin+location.pathname+"#post/"+x.id;
 async function ai(action,text,id){
  const {data,error}=await api.functions.invoke("light-ask",{body:{action,text:text.slice(0,12000),id}});
  if(error||!data?.text)throw Error(error?.context?.status===429?"AI 次数已用完或已关闭":LightBot.name+"暂时无法回复，请稍后重试");
  return action==="回答"?data:data.text
 }
 let seedDraft=null;
 function takeSeed(kind,id){
   const v=seedDraft;seedDraft=null;
   if(v&&v.kind===kind && v.id===id)return v
 }
 function compose(kind,x,seed){
   if(!eligible())return;
   seedDraft=seed?{body:seed,title:x?.title,kind,id:x?.id||0}:null;
   goto("write/"+kind+(x?.id?"/"+x.id:""))
 }
 Light.compose=async text=>{
   if(!user()||user().is_anonymous)return;
   can=(await call("read",{mode:"author"})).formal;
   compose("article",null,text)
 };
 async function share(x){
  if(x.is_private||Date.parse(x.born)>Date.now())return;
  const p=pop("分享轻问");
  btn(p,"复制分享链接",async()=>{await navigator.clipboard.writeText(link(x));toast("链接已复制")},"solid");
  const me=user();
  if(!me)return;
  const self=rooms().find(r=>r.kind==="dm"&&r.pair==="self:"+me.id);
  function target(name,roomId,personal=false){
    btn(p,"发送到 "+name,()=>{
      const d=pop("确认分享给 "+name),token=crypto.randomUUID();
      div(d,"",heading(x));
      const send=btn(d,"发送",async()=>{
        if(send.disabled)return;
        send.disabled=true;
        try{
          const id=roomId||await rpc("self");
          await get(api.rpc("ch_send",{r:id,msg:"[轻问 #"+x.id+"] 轻问分享\n"+link(x),token}));
          if(d.isConnected&&d.closest("dialog")?.open)close();
          toast("已发送");
          if(personal)ctx.sync().catch(()=>{});
        }finally{send.disabled=false}
      },"solid")
    })
  }
  if(!me.is_anonymous)target("文件传输助手",self?.id,true);
  for(const r of rooms())if(r!==self)target(title(r),r.id)
 }
 function image(src){
   const d=pop("图片",true),im=el(d,"img");im.src=src;im.style.cssText="width:100%;height:75dvh;object-fit:contain;touch-action:none";let z=1;
   im.onwheel=e=>{e.preventDefault();const rect=im.parentNode.getBoundingClientRect();im.style.transformOrigin=(e.clientX-rect.left)+"px "+(e.clientY-rect.top)+"px";im.style.transform="scale("+(z=Math.max(1,Math.min(6,z*Math.exp(-e.deltaY*.002))))+")"};
   im.onclick=()=>{z=z===1?2:1;im.style.transform="scale("+z+")"}
 }
 async function assistant(x,action){
  const d=pop("✦ "+LightBot.name+" · "+action),input=el(d,"textarea");input.placeholder="输入想追问的内容";input.hidden=action!=="追问";
  const out=div(d,"qCard");const run=async()=>{
    runBtn.disabled=true;out.textContent=LightBot.name+"正在思考…";try{
      const more=action==="综合回答"?(await call("read",{id:x.id})).rows.filter(v=>v.kind==="answer").map(v=>v.body).join("\n"):"";
      const result=await ai(action,[input.value,x.title,x.body,more].join("\n"),x.id);const text=result.text||result;textProof=result.proof;out.replaceChildren();rich(out,text,true);
      if(action==="回答")btn(out,"发布为"+LightBot.name+"的回答",async()=>{await get(api.functions.invoke("light-ask",{body:{action:"发布",id:x.id,proof:textProof}}));close();post(x.id)},"solid")
    }catch(e){out.textContent=e.message}finally{runBtn.disabled=false}
  };
  let textProof;
  const runBtn=btn(d,"提交",run,"solid");if(input.hidden)await run();
 }
 function poll(p,x){
   const list=div(p,"qVote"),voted=x.mine.vote!==undefined,end=Date.parse(x.deadline)<Date.now();
   div(list,"qInfo",x.votes+" 人投票 · "+(x.multi?"多选":"单选")+" · "+(end?"已结束":dt(x.deadline)+" 截止"));
   x.options.forEach((t,i)=>{
    const row=el(list,"label"),input=el(row,"input");input.type=x.multi?"checkbox":"radio";input.name="vote"+x.id;input.value=i;
    input.checked=x.mine.vote?.split(",").includes(String(i))||false;input.disabled=voted||end||!can||x.is_private||Date.parse(x.born)>Date.now();
    const percent=Math.round(100*(x.counts?.[i]||0)/Math.max(x.votes,1));
    div(row,"grow",String(t));div(row,"qInfo",percent+"%");row.style.background="linear-gradient(90deg,var(--sel) "+percent+"%,var(--chip) "+percent+"%)";
   });
   if(!voted&&!end&&can&&!x.is_private&&Date.parse(x.born)<=Date.now())btn(list,"提交投票",async()=>{const value=[...list.querySelectorAll(":checked")].map(n=>n.value).join(",");if(!value)return toast("请先选择");await call("mark",{action:"vote",id:x.id,value});route(true)},"qOn")
 }
 // A pagination redraw can recreate a card while its toggle is in flight.
 const feedback=new WeakMap();
 async function toggleMark(x,key){
   const ui=feedback.get(x);
   if(ui.pending||!eligible())return;
   ui.pending=true;ui.draw();
   try{
     await call("mark",{id:x.id,action:key});
     const hadLike="like" in x.mine, hadSave="save" in x.mine;
     if(key in x.mine)delete x.mine[key];
     else {
       if(key==="like")delete x.mine.down;
       if(key==="down")delete x.mine.like;
       x.mine[key]="";
     }
     const likes=Number("like" in x.mine)-Number(hadLike);
     x.likes=Math.max(0,Number(x.likes||0)+likes);
     x.saves=Math.max(0,Number(x.saves||0)+Number("save" in x.mine)-Number(hadSave));
     ui.changed?.(key,likes);
   }finally{
     ui.pending=false;ui.draw();
   }
 }
 function card(p,x,detail=false,parent,onMark){
  const box=div(p,"qCard"),h=div(box,"qHead"),id=x.id,mine=x.author&&x.author===user()?.id;
  const limited=x.is_private||Date.parse(x.born)>Date.now();
  const by=x.ai?assistantName():x.nick||"已注销用户";
  const href=x.author&&!x.ai?(mine?"me":"user/"+x.author):null;
  const avatar=href?tag(nav(h,by[0],href,"qAva"),by+"的主页"):div(h,"qAva",by[0]);
  if(x.ai){
    avatar.classList.add("askBotFace");LightBot.show(avatar);
  }else if(/^data:image\/(webp|png|jpeg);base64,/i.test(x.avatar)){
    avatar.replaceChildren();ctx.renderPortrait(avatar,x.avatar,"qPortrait",by[0])
  }
  if(href)nav(h,by,href,"qAuthor");else div(h,x.ai?"askBotAuthor cut":"",by);
  div(h,"qKind",types[x.kind]+(x.featured?" · 精选":"")+(parent?.accepted===id?" · 已采纳":"")+(x.locked?" · 已关闭":""));
  const stamp=el(h,"time","", (Date.parse(x.born)>Date.now()?"待发布 ":"")+dt(x.born)+(x.edited?" 已编辑":""));
  stamp.dateTime=x.born;stamp.title=new Date(x.born).toLocaleString("zh-CN");
  if(x.title)nav(box,x.title,"post/"+id,"qTitle");
  if(detail)rich(box,x.body,x.ai);
  else if(x.body)nav(box,x.body.slice(0,250),"post/"+id,"qSnippet");
  if(x.parent&&!parent)nav(box,"查看上文","post/"+x.parent,"qParent");
  if(x.photos?.length){const grid=div(box,"qPhotos");for(const path of x.photos){
    const img=el(grid,"img");img.alt="查看配图";img.tabIndex=0;img.setAttribute("role","button");img.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();img.click()}};Light.askPhoto(img,path);img.onclick=()=>{if(img.src)image(img.src)}
  }}
  if(x.kind==="poll")poll(box,x);
  if(x.tags){const tags=div(box,"qTags");for(const tag of x.tags.split(/[\s,#，]+/).filter(Boolean).slice(0,8))nav(tags,"# "+tag,"search/"+encodeURIComponent(tag))}
  const bar=div(box,"qTools qFeedback");
  const ui=feedback.get(x)||{}, buttons=[];
  feedback.set(x,ui);
  ui.changed=(key,likeDelta)=>{if(box.isConnected)onMark?.({key,item:x,box,likeDelta})};
  ui.draw=()=>{for(const draw of buttons)draw()};
  function mark(k,label,ic,desc,section=bar){
    const b=btn(section,"",()=>toggleMark(x,k));
    if(ic)visual(b,ic);
    const text=document.createTextNode("");
    b.append(text);
    const draw=()=>{
      const active=k in x.mine;
      text.data=label(active);
      b.classList.toggle("qOn",active);
      b.setAttribute("aria-pressed",String(active));
      b.setAttribute("aria-disabled",String(!!ui.pending));
      tag(b,(active?"取消":"")+desc);
    };
    buttons.push(draw);draw()
  }
  if(limited){
    if(x.is_private)visual(el(bar,"span","qPrivateBadge","仅自己可见"),"lock");
    if(mine&&!x.ai&&!x.parent)visual(btn(bar,"编辑",()=>compose("edit",x)),"edit");
  }else{
  mark("like",()=>x.likes||"赞同","thumb","赞同");
  mark("down",()=>"","down","反对");
  const count=(x.kind==="question"?"回答":"评论")+(x.replies?" "+x.replies:"");
  const comments=detail&&!parent?btn(bar,count,()=>root.querySelector(".replyTabs")?.scrollIntoView({block:"start",behavior:"smooth"})):nav(bar,count,"post/"+id);
  visual(comments,"chat");
  mark("save",active=>x.saves||(active?"已收藏":"收藏"),"bookmark","收藏");
  visual(btn(bar,"分享",()=>share(x)),"share");
  }
  if(can&&detail&&!x.locked&&!limited){
    const actions=div(box,"qTools qRespond");
    if(x.kind==="question"){
      btn(actions,"写回答",()=>compose("answer",x),"qPrimary");mark("watch",active=>active?"已关注":"关注问题","bell","关注问题",actions);
      btn(actions,"临时讨论群",()=>enter(call("discussion",{id:x.id})),"")
    }
    btn(actions,x.kind==="question"?"写评论":"回复",()=>compose("comment",x),x.kind==="question"?"":"qOn");
    if(parent?.author===user()?.id&&x.kind==="answer")btn(actions,"采纳",async()=>{await call("accept",{id:parent.id,answer:id});route(true)});
    btn(actions,"✦ "+LightBot.name,()=>{
      const p=pop(LightBot.name+" · 阅读助手");
      for(const k of ["总结","追问","翻译","联网查证",...(x.kind==="question"?["回答","综合回答"]:[])])btn(p,k,()=>assistant(x,k),"sub")
    },"sub askBotAction")
  }
  const menuButton=btn(bar,"",()=>{
    const d=pop("内容操作");
    if(x.parent)btn(d,"查看上文",()=>{close();post(x.parent)});
    btn(d,"导出 Markdown",()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([(x.title?"# "+x.title+"\n\n":"")+x.body],{type:"text/markdown"}));a.download="轻问-"+id+".md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)});
    if(!can||limited&&(!mine||x.parent))return;
    if(mine){
      if(!x.ai){
       btn(d,"修改内容",()=>compose("edit",x));
       if(!x.parent)btn(d,x.is_private?"改为公开":"设为仅自己可见",()=>{
         const next=!x.is_private, scheduled=Date.parse(x.born)>Date.now();
         const confirm=pop(next?"设为仅自己可见？":scheduled?"改为定时公开？":"改为公开？");
         div(confirm,"",next?"内容、配图和已有回复将从公开页面隐藏。已发送的聊天消息会保留。":(scheduled?"到达发布时间后，":"")+"所有人都能查看这条内容、配图及已有回复。");
         const save=btn(confirm,next?"仅自己可见":"确认公开",async()=>{
           if(save.disabled)return;
           save.disabled=true;
           try{
             await call("visibility",{id,is_private:next,was_private:!!x.is_private});
             if(!confirm.isConnected)return;
             close();toast(next?"已设为仅自己可见":scheduled?"已设为定时公开":"已公开");
             await route(true);
           }finally{save.disabled=false}
         },"solid");
       });
       btn(d,"历史版本",async()=>{const hist=await call("history",{id});const z=pop("历史版本");if(!hist.length)div(z,"hint","暂无历史版本");for(const v of hist)btn(z,dt(v.at)+" · "+v.body.slice(0,30),()=>compose("edit",{...x,title:v.title},v.body))});
      }
      btn(d,"删除",()=>{const z=pop("删除内容");div(z,"","删除会同时移除下方回复，无法恢复。");btn(z,"确认删除",async()=>{await call("delete",{id});close();goto("ask")},"danger")},"danger")
    }else{
      const reason=el(d,"input");reason.placeholder="举报原因";btn(d,"提交举报",async()=>{if(!reason.value.trim())return;await call("mark",{id,action:"report",value:reason.value});close();toast("已提交")})
    }
  },"moreAction");
  visual(tag(menuButton,"更多操作"),"more")
 }


 async function notices(p){
   if(!can)return div(p,"qCard","登录正式账号后可接收社区通知");
   const rows=await get(api.from("ask_notice").select().order("id",{ascending:false}).limit(80));
   if(!p.isConnected)return;
   const head=div(p,"qTabs");btn(head,"全部已读",async()=>{await call("readall");await badge();route(true)},"qOn");
   if(!rows.length)div(p,"qCard","暂无通知");
   for(const v of rows){
     const a=nav(p,"","post/"+v.entry,"qCard noticeRow"+(v.seen?"":" unread"));
     visual(div(a,"noticeIcon"),v.info.includes("赞")?"thumb":"chat");
     const info=div(a,"grow");
     const actor=ctx.people()[v.actor];
     el(info,"strong","",v.info);
     div(info,"qInfo",(actor?actor.nick+" · ":"")+dt(v.stamp));
     if(!v.seen)el(a,"span","noticeDot","未读");
   }
 }
 async function badge(){
   if(!user()||user().is_anonymous)return;
   const {count}=await api.from("ask_notice").select("*",{count:"exact",head:true}).eq("seen",false);unread=count||0;Light.badge()
 }
 Light.badge=()=>{for(const n of document.querySelectorAll("#askBell,.qNotice")){if(unread)n.dataset.count=unread;else delete n.dataset.count}};
 Light.listen=()=>{
   if(live||user()?.is_anonymous)return;
   live=api.channel("ask:"+user().id).on("postgres_changes",{event:"*",schema:"public",table:"ask_notice",filter:"recipient=eq."+user().id},()=>{badge();if(location.hash==="#notifications")route(true)}).subscribe();badge()
 };

 const composer=Light.composer({...ctx,call,ai,goto,eligible,types,nav,heading,takeSeed});
 modes.private="仅自己可见";
 const glyph={private:"lock",recommend:"compass",new:"clock",hot:"trend",following:"heart",unanswered:"help",
  question:"chat",article:"paper",moment:"face",poll:"poll",mine:"edit",save:"star",watch:"bell",view:"clock"};
 function topBar(path,arg,mode){
    const top=div(root,"qTop"),bar=div(top,"qBar");
    const editing=path==="write"&&!!arg&&user()&&!user().is_anonymous;
    if(editing)top.classList.add("writerTop");
    visual(nav(bar,"轻聊","chat","qBrand"),"logo");
    const active=path==="ask"||path==="search"||["post","article","question"].includes(path);
    nav(bar,"消息","chat","deskNav");
    nav(bar,"轻问","ask","deskNav"+(active?" current":""));
    const form=el(bar,"form","qSearch");
    visual(form,"search");
    const search=el(form,"input");search.type="search";search.placeholder=matchMedia("(max-width:760px)").matches?"搜索轻问":"搜索内容、话题或用户";
    search.maxLength=100;search.setAttribute("aria-label",search.placeholder);
    if(path==="search")try{search.value=decodeURIComponent(arg||"").slice(0,100)}catch{}
    form.onsubmit=e=>{e.preventDefault();const q=search.value.trim();if(q)goto("search/"+encodeURIComponent(q));else search.focus()};
    const theme=btn(bar,"",()=>{toggle();drawTheme()},"topIcon");
    function drawTheme(){
      const dark=document.body.classList.contains("dark");
      theme.replaceChildren();visual(tag(theme,dark?"切换浅色":"切换深色"),dark?"sun":"moon")
    }
    drawTheme();
    if(user()){
      if(!user().is_anonymous){
        visual(tag(nav(bar,"","notifications","qNotice topIcon qDesk"+(path==="notifications"?" current":"")),"通知"),"bell");
        if(path!=="write"&&path!=="drafts")visual(nav(bar,"发布","write","qPrimary writeBtn"),"plus");
      }
      const meLink=tag(nav(bar,"","me","topMe"),"我的主页");ctx.av(meLink,user().id);
    }else btn(bar,"登录",()=>loginNow(),"qPrimary");
    if(editing){Light.badge();return search}
    const mobile=div(root,"qMobile");
    const mine=["me","settings","favorites","drafts"].includes(path)||["mine","private","view","watch","save"].includes(mode);
    for(const [label,icon,h,on] of [["消息","chat","chat",false],["轻问","compass","ask",active&&!mine],
      ...(user()&&!user().is_anonymous?[["通知","bell","notifications",path==="notifications"]]:[]),
      ...(user()?[["我的","user","me",mine]]:[])]){
      const a=visual(nav(mobile,label,h,(on?"active ":"")+(icon==="bell"?"qNotice":"")),icon);
      if(on)a.setAttribute("aria-current","page");
    }
    Light.badge();return search
 }
 function bindPublish(main,kind){
   const bar=root.querySelector(".writerTop .qBar");
   const submit=main.querySelector(".cwFooter .qPrimary");
   if(!bar||!submit)return;
   const action=btn(bar,"",()=>submit.click(),"qPrimary writeBtn");
   const label={article:"发布文章",question:"发布提问",poll:"发布投票",moment:"发布动态"}[kind];
   const update=()=>{
     action.disabled=submit.disabled;
     action.textContent=label&&submit.textContent==="发布"?label:submit.textContent;
   };
   // Keep the schedule and submission states identical at both entry points.
   new MutationObserver(update).observe(submit,{childList:true,attributeFilter:["disabled"]});
   update();
 }
 function sidebars(left,side,mode,path,data){
    for(const k of ["recommend","new","hot","following","unanswered","question","article","moment","poll","mine","private","save","watch","view"]){
      if(!can&&privateModes.includes(k))continue;
      if(k==="question"||k==="mine")div(left,"qOver",k==="mine"?"我的空间":"内容分类");
      const active=["ask","favorites"].includes(path)&&mode===k;
      const a=visual(nav(left,modes[k],"ask/"+k,active?"qOn":""),glyph[k]);
      if(active)a.setAttribute("aria-current","page");
    }
    if(can)visual(nav(left,"草稿箱","drafts"),"paper");
    const active=left.querySelector(".qOn");
    if(active&&matchMedia("(max-width:760px)").matches)
      left.scrollLeft=active.getBoundingClientRect().left-left.getBoundingClientRect().left-(left.clientWidth-active.offsetWidth)/2;
    const topBox=div(side,"qCard");
    if(can){
      el(topBox,"h3","","创作中心");
      const actions=div(topBox,"qCreate");
      for(const k of ["question","article","moment","poll"])visual(nav(actions,types[k],"write/"+k),glyph[k]);
      nav(topBox,"查看我的草稿","drafts","draftShortcut")
    }else {
      el(topBox,"h3","","欢迎来到轻问");
      div(topBox,"qInfo","浏览公开讨论与经验分享，登录正式账号后可以参与创作。");
      if(!user())btn(topBox,"登录轻聊",()=>loginNow(),"qPrimary")
    }
    if(path==="notifications"||!matchMedia("(min-width:981px)").matches)return;
    const hot=div(side,"qCard");visual(el(hot,"h3","rankHeading","热门讨论"),"trend");
    const trends=mode==="hot"?Promise.resolve(data):call("read",{mode:"hot"});
    trends.then(r=>{
      if(!hot.isConnected)return;
      if(!r.rows.length)div(hot,"qInfo","暂无公开讨论");
      r.rows.slice(0,6).forEach((x,i)=>{const b=nav(hot,heading(x),"post/"+x.id,"qRank");b.prepend(Object.assign(document.createElement("b"),{textContent:i+1}))});
      const tags=new Set(r.rows.flatMap(x=>(x.tags||"").split(/[\s,#，]+/)).filter(Boolean));if(tags.size){const d=div(hot,"qTags");for(const t of [...tags].slice(0,10))nav(d,"# "+t,"search/"+encodeURIComponent(t))}
    }).catch(()=>hot.remove())
 }
 // Only page position & cursors live in memory. Never persist chat or search results here.
 const pages=new Map();
 let previousKey;
 let lastHash="";
 function pageState(hash){
   const key=history.state?.lightId || crypto.randomUUID();
   if(!history.state?.lightId)history.replaceState({...history.state,lightId:key,lightFrom:lastHash||""},"");
   if(previousKey && pages.has(previousKey))pages.get(previousKey).scroll=root.scrollTop;
   previousKey=key;lastHash=hash;
   if(!pages.has(key))pages.set(key,{scroll:0,batches:1,latest:false});
   if(pages.size>50)pages.delete(pages.keys().next().value);
   return pages.get(key)
 }
 const privateModes=["following","mine","private","watch","save","view"];
 async function route(keep=false){
   const rev=++version,hash=location.hash.slice(1)||"chat";
   const [path,arg,extra]=hash.split("/");
   const state=pageState(hash),current=()=>rev===version && hash===(location.hash.slice(1)||"chat");
   const pos=state.scroll;
   root.replaceChildren();root.scrollTop=0;
   if(!["ask","search","user","post","article","question","favorites","notifications","me","settings","write","drafts"].includes(path)){
     root.hidden=true;document.body.classList.remove("reading");
     if(path!=="room"){
       document.title="轻聊";
       if(user()&&path==="contacts")tab("联系人");
       if(user())requestAnimationFrame(ctx.seen)
     }
     return
   }
   document.body.classList.add("reading");root.hidden=false;close();
   const home=path==="user"||path==="me", writing=path==="write"||path==="drafts";
   const mode=path==="favorites"?"save":home?"author":path==="ask"&&Object.hasOwn(modes,arg)?arg:"recommend";
   const detail=["post","article","question"].includes(path);
   const search=topBar(path,arg,mode);
   const grid=div(root,"qGrid"+(home?" homeGrid":writing?" writeGrid":path==="settings"?" settingsGrid":""));
   const special=home||writing||path==="settings";
   const left=!special&&div(grid,"qNav"),main=home?grid:div(grid,"qFeed"),side=!special&&div(grid,"qExtra");
   const backLabel=()=>visual(btn(main,"返回",()=>Light.back("ask"),"backLink"),"back");
   const restore=()=>{if(current())root.scrollTop=pos};
   document.title=({notifications:"通知",settings:"资料与账号",write:"发布",drafts:"草稿箱",search:"搜索",me:"我的主页",user:"个人主页"}[path]||modes[mode])+" · 轻聊";
   let info;
   try{
     if((!user() && (["me","settings","notifications"].includes(path)||writing||privateModes.includes(mode))) ||
       user()?.is_anonymous && (writing||privateModes.includes(mode)||path==="notifications")){
       const box=div(main,"qCard emptyBox");
       el(box,"h2","",user()?"游客暂不能使用此功能":"登录后查看");
       if(!user())btn(box,"登录轻聊",()=>loginNow(),"qPrimary");
       else nav(box,"账号设置","settings","sub");
       nav(box,"浏览轻问","ask","sub");return
     }
     if(path==="settings"){
       backLabel();el(main,"h1","sectionHeading","资料与账号");
       ctx.editProfile(div(main,"qCard profileEditor stack"));restore();return
     }
     if(path==="drafts"){
       await composer.render(main,path,arg,extra);
       restore();return
     }
     if(path==="search"&&!search.value.trim()){
       el(main,"h2","qCard","请在上方输入搜索内容");search.focus();return
     }
     info=div(main,"qCard loadingPage","正在加载…");info.setAttribute("role","status");
     const id=path==="me"?user().id:arg;
     if(home&&!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id))throw Error("主页链接无效");
     const req={mode,id:detail?Number(arg):undefined,author:home?id:undefined,q:search.value.trim()};
     if(detail&&(!Number.isSafeInteger(req.id)||req.id<1))throw Error("链接无效");
     let failed=false;
     const data=await call("read",writing||path==="notifications"?{mode:"author"}:req).catch(e=>{
       if(writing)return {formal:false,rows:[]};
       if(!home||!ctx.people()[id])throw e;
       failed=true;return {formal:false,rows:[]}
     });
     if(!current())return;
     can=!!data.formal;info.remove();
     if(home){
       const profile=Light.home({ctx,nav,call,card,visual,goto,image,loginNow,route,current});
       await profile.render(grid,{id,own:user()?.id===id,personal:path==="me",section:path==="me"?arg:extra,
         req,data,formal:can,failed,batches:state.batches,remember:n=>state.batches=n});
       restore();return
     }
     if(writing){
       await composer.render(main,path,arg,extra,{localOnly:!can});
       if(!current())return;
       bindPublish(main,arg);
       if(pos)restore();return
     }
     sidebars(left,side,mode,path,data);
     if(path==="notifications"){el(main,"h1","sectionHeading","通知中心");await notices(main);restore();return}
     const rows=data.rows;
     let offset=rows.length,more=rows.length===(detail?150:20),batches=1;
     const ids=new Set(rows.map(x=>x.id));
     async function advance(){
       const batch=(await call("read",{...req,offset})).rows;
       if(!current())return [];
       offset+=batch.length;more=batch.length===(detail?150:20);
       const fresh=batch.filter(x=>!ids.has(x.id));fresh.forEach(x=>ids.add(x.id));
       rows.push(...fresh);state.batches=++batches;return fresh
     }
     const restoreBatches=state.batches;
     while(more&&batches<restoreBatches&&current())await advance();
     if(!current())return;
     function loadButton(label,draw){
       if(!more)return;
       const b=btn(main,label,async()=>{
         b.disabled=true;b.textContent="加载中…";
         try{const fresh=await advance();if(current())draw(fresh);if(!more)b.remove()}
         finally{b.disabled=false;b.textContent=label}
       },"loadMore sub")
     }
     if(detail){
       const x=rows.find(z=>z.id===req.id);if(!x)throw Error("内容不存在或暂不可见");
       document.title=heading(x).slice(0,48)+" · 轻问";
       const menu=div(main,"qTabs");visual(btn(menu,"返回",()=>Light.back("ask")),"back");
       if(x.parent)nav(menu,"查看上文","post/"+x.parent);
       const focus=btn(menu,"专注阅读",()=>{
         state.focus=grid.classList.toggle("qFocus");
         focus.textContent=state.focus?"退出专注":"专注阅读"
       });
       if(state.focus){grid.classList.add("qFocus");focus.textContent="退出专注"}
       card(main,x,true);
       const heads=[...main.querySelectorAll(".md :is(h1,h2,h3)")];
       if(heads.length>1){
         const contents=el(main,"details","qCard");el(contents,"summary","","目录 · "+heads.length);
         for(const heading of heads)btn(contents,heading.textContent,()=>heading.scrollIntoView({behavior:"smooth"}),"qRank");
         menu.after(contents)
       }
       if(can&&!state.recorded&&!x.is_private&&Date.parse(x.born)<=Date.now()){state.recorded=true;call("mark",{id:x.id,action:"view"}).catch(()=>{})}
       if((x.is_private||Date.parse(x.born)>Date.now())&&!x.replies){restore();return}
       const controls=div(main,"qTabs replyTabs"),list=div(main,"replyList");
       const draw=()=>{
         list.replaceChildren();
         [...controls.children].forEach((b,i)=>b.classList.toggle("qOn",Boolean(i)===state.latest));
         const children=rows.filter(v=>v.parent===x.id);
         children.sort((a,b)=>Number(b.id===x.accepted)-Number(a.id===x.accepted)||(state.latest?b.id-a.id:b.likes-a.likes));
         for(const c of children){
          card(list,c,true,x);
          for(const reply of rows.filter(v=>v.parent===c.id)){const d=div(list,"nestedReply");card(d,reply,false,c)}
         }
         if(!children.length)div(list,"qCard emptyBox","还没有回复")
       };
       btn(controls,"热门回复",()=>{state.latest=false;draw()});btn(controls,"最新回复",()=>{state.latest=true;draw()});draw();
       loadButton("加载更多回复",draw);
     }else{
       if(path==="search"){
         const names=new Map();
         for(const x of rows)if(x.author && !x.ai && x.nick?.toLowerCase().includes(req.q.toLowerCase()))names.set(x.author,x.nick);
         if(user())for(const y of Object.values(ctx.people()))if([y.nick,y.handle].some(v=>v?.toLowerCase().includes(req.q.replace(/^#/,"").toLowerCase())))names.set(y.id,y.nick);
         if(names.size){
           const group=div(main,"qCard qResults");el(group,"h3","","相关用户");
           for(const [id,nick] of [...names].slice(0,8))visual(nav(group,nick,"user/"+id,"sub"),"user")
         }
       }
      if(path==="search"&&user()&&req.q){
       const find=div(main,"qCard qResults");el(find,"h3","","聊天与文件");

       const hits=await get(api.from("ch_posts").select("id,room,body,filename").eq("recalled",false).or("body.ilike."+JSON.stringify("*"+req.q+"*")+",filename.ilike."+JSON.stringify("*"+req.q+"*")).order("id",{ascending:false}).limit(8)).catch(()=>[]);
       if(!current())return;
       for(const r of rooms().filter(x=>title(x).includes(req.q)).slice(0,5))btn(find,title(r),()=>enter(r.id));
       for(const v of hits)btn(find,(v.filename||Light.shareLabel(v.body)).slice(0,28),()=>go(v.room,v.id),"qRank");
       if(find.children.length===1)find.remove()
      }
      if(mode==="save"&&user()){
        const group=el(main,"details","qCard"),stars=ctx.stars();el(group,"summary","","聊天收藏 · 本设备 "+stars.length+" 条");
        for(const star of stars)btn(group,star.label,()=>go(star.room,star.id),"qRank")
      }
       const strip=div(main,"qTabs feedHeading");
       el(strip,"h2","grow",path==="search"?"搜索结果":modes[mode]||"公开内容");
       visual(btn(strip,"刷新",()=>{state.batches=1;root.scrollTop=0;route()}),"refresh");
       function showEmpty(){
         const empty=div(main,"qCard emptyBox");visual(div(empty,"emptyPic"),"paper");
         el(empty,"h3","",path==="search"?"没有找到相关内容":"这里还没有内容");
         if(can)nav(empty,"去创作","write","qPrimary");
         else if(!user())btn(empty,"登录后参与",()=>loginNow(),"qOn")
       }
       if(!rows.length)showEmpty();
       const list=div(main,"feedList");
       function changed({key,item:x,box}){
         if(!current()||mode!=="save"||key!=="save"||key in x.mine)return;
         box.remove();ids.delete(x.id);
         const index=rows.indexOf(x);
         if(index>=0)rows.splice(index,1);
         offset=Math.max(0,offset-1);
         if(!rows.length&&!more)showEmpty();
       }
       function append(batch){for(const x of batch)card(list,x,false,null,changed)}
       append(rows);
       loadButton("加载更多",batch=>{append(batch);if(!rows.length&&!more)showEmpty()})
     }
     restore();
   }catch(e){
     if(!current())return;
     info?.remove();
     const box=div(main,"qCard emptyBox");
     div(box,"",e.message);btn(box,"重试",()=>route(true),"qOn");nav(box,"返回轻问","ask","sub")
   }
 }
 Light.route=route;window.addEventListener("hashchange",()=>route());
};
