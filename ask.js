Light.ask=ctx=>{
 const {$,api,btn,div,el,pop,close,rich,toast,get,enter,rpc,login,toggle,user,rooms,title,tab,go}=ctx;
 const root=$("forum"),types={question:"提问",answer:"回答",article:"文章",moment:"动态",poll:"投票",comment:"评论"};
 const modes={recommend:"推荐",new:"最新",hot:"热榜",following:"关注",unanswered:"待回答",question:"问答",article:"文章",moment:"动态",poll:"投票",mine:"我的创作",save:"我的收藏",watch:"关注的问题",view:"浏览历史"};
 let version=0,unread=0,live,can=false;
 const dt=t=>new Date(t).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
 const call=async(op,data={})=>{
  const {data:v,error:e}=await api.rpc("ask_api",{p:{...data,op}});
  if(e)throw Error(({locked:"讨论已关闭",vote:"投票已截止或选项无效",rate:"发布过于频繁",blocked:"已屏蔽", "account required":"仅正式账号可参与"})[e.message]||"操作未完成，请刷新重试");return v;
 };
 const goto=h=>{if(location.hash==="#"+h)route();else location.hash=h};
 function chat(){close();location.hash="chat";root.hidden=true;document.body.classList.remove("reading")}
 function eligible(){
  if(can)return true;toast(user()?"游客只可浏览轻问，请使用正式账号登录":"请登录后参与");return false
 }
 const heading=x=>x.title||x.body.slice(0,46);
 function nav(p,t,h,c=""){return btn(p,t,()=>goto(h),c)}
 function post(id){goto("post/"+id)}
 const link=x=>location.href.split("#")[0].split("?")[0]+"#post/"+x.id;
 async function ai(action,text,id){
  const {data,error}=await api.functions.invoke("light-ask",{body:{action,text:text.slice(0,12000),id}});
  if(error||!data?.text)throw Error(error?.context?.status===429?"AI 次数已用完或已关闭":"小沐暂时无法回复，请稍后重试");
  return action==="回答"?data:data.text
 }
 function compose(kind,x,seed){
  if(!eligible())return;
  const d=pop(kind==="edit"?"修改内容":types[kind]);
  Light.write({...ctx,user:user(),d,kind,x,seed,ai,save:async data=>{
   const id=await call(kind==="edit"?"edit":"post",{...data,kind,id:x?.id});
   close();if(data.publish&&Date.parse(data.publish)>Date.now())goto("ask/mine");else post(x?.id||id)
  }})
 }
 Light.compose=async text=>{if(!user()||user().is_anonymous)return;can=(await call("read",{mode:"mine"})).formal;compose("article",null,text)};
 function publish(){
   if(!eligible())return;
   const d=pop("发布到轻问");
   for(const k of ["question","article","moment","poll"])btn(d,types[k],()=>compose(k),"sub");
   for(const key of Object.keys(localStorage).filter(k=>k.startsWith("askDraft:"+user().id+":"))){
     const [,uid,k,id]=key.split(":");const draft=JSON.parse(localStorage[key]);
     if(!draft.body&&!draft.title)continue;
     btn(d,"草稿 · "+(draft.title||draft.body).slice(0,38),async()=>{let x;if(+id)x=(await call("read",{id:+id})).rows.find(v=>v.id===+id);compose(k,x)})
   }
 }
 async function share(x){
  const p=pop("分享轻问");
  btn(p,"复制分享链接",async()=>{await navigator.clipboard.writeText(link(x));toast("链接已复制")},"solid");
  if(user())for(const r of rooms())btn(p,"发送到 "+title(r),async()=>{
    const d=pop("确认分享给 "+title(r));div(d,"",heading(x));
    btn(d,"发送",async()=>{await get(api.rpc("ch_send",{r:r.id,msg:"[轻问 #"+x.id+"] "+heading(x)+"\n"+link(x),token:crypto.randomUUID()}));close();toast("已发送")},"solid")
  })
 }
 function image(src){
   const d=pop("图片",true),im=el(d,"img");im.src=src;im.style.cssText="width:100%;height:75dvh;object-fit:contain;touch-action:none";let z=1;
   im.onwheel=e=>{e.preventDefault();const rect=im.parentNode.getBoundingClientRect();im.style.transformOrigin=(e.clientX-rect.left)+"px "+(e.clientY-rect.top)+"px";im.style.transform="scale("+(z=Math.max(1,Math.min(6,z*Math.exp(-e.deltaY*.002))))+")"};
   im.onclick=()=>{z=z===1?2:1;im.style.transform="scale("+z+")"}
 }
 async function assistant(x,action){
  const d=pop("✦ 小沐 · "+action),input=el(d,"textarea");input.placeholder="输入想追问的内容";input.hidden=action!=="追问";
  const out=div(d,"qCard");const run=async()=>{
    runBtn.disabled=true;out.textContent="小沐正在思考…";try{
      const more=action==="综合回答"?(await call("read",{id:x.id})).rows.filter(v=>v.kind==="answer").map(v=>v.body).join("\n"):"";
      const result=await ai(action,[input.value,x.title,x.body,more].join("\n"),x.id);const text=result.text||result;textProof=result.proof;out.replaceChildren();rich(out,text,true);
      if(action==="回答")btn(out,"发布为小沐回答",async()=>{await get(api.functions.invoke("light-ask",{body:{action:"发布",id:x.id,proof:textProof}}));close();post(x.id)},"solid")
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
    input.checked=x.mine.vote?.split(",").includes(String(i))||false;input.disabled=voted||end||!can;
    const percent=Math.round(100*(x.counts?.[i]||0)/Math.max(x.votes,1));
    div(row,"grow",String(t));div(row,"qInfo",percent+"%");row.style.background="linear-gradient(90deg,var(--sel) "+percent+"%,var(--chip) "+percent+"%)";
   });
   if(!voted&&!end&&can)btn(list,"提交投票",async()=>{const value=[...list.querySelectorAll(":checked")].map(n=>n.value).join(",");if(!value)return toast("请先选择");await call("mark",{action:"vote",id:x.id,value});route(true)},"qOn")
 }
 function card(p,x,detail=false,parent){
  const box=div(p,"qCard"),h=div(box,"qHead"),id=x.id,mine=x.author&&x.author===user()?.id;
  const by=x.ai?"✦ 小沐 · AI":x.nick||"已注销用户";
  const avatar=div(h,"qAva",by[0]);if(!x.ai&&/^data:image\/(webp|png|jpeg);base64,/i.test(x.avatar)){avatar.replaceChildren();ctx.renderPortrait(avatar,x.avatar,"qPortrait",by[0])}if(x.author&&!x.ai)nav(h,by,"user/"+x.author,"qAuthor");else div(h,"",by);
  div(h,"grow",types[x.kind]+(x.featured?" · 精选":"")+(parent?.accepted===id?" · ✓ 已采纳":"")+(x.locked?" · 已关闭":""));
  div(h,"", (Date.parse(x.born)>Date.now()?"待发布 ":"")+dt(x.born)+(x.edited?" 已编辑":""));
  if(x.title)nav(box,x.title,"post/"+id,"qTitle");
  if(detail)rich(box,x.body,x.ai);else {const b=div(box,"qSnippet",x.body.slice(0,250));b.onclick=()=>post(id)}
  if(x.photos?.length){const grid=div(box,"qPhotos");for(const path of x.photos){
    const img=el(grid,"img");img.loading="lazy";img.src=api.storage.from("light-ask").getPublicUrl(path).data.publicUrl;img.onclick=()=>image(img.src)
  }}
  if(x.kind==="poll")poll(box,x);
  if(x.tags){const tags=div(box,"qTags");for(const tag of x.tags.split(/[\s,#，]+/).filter(Boolean).slice(0,8))nav(tags,"# "+tag,"search/"+encodeURIComponent(tag))}
  const bar=div(box,"qTools");
  function mark(k,label){btn(bar,label,async()=>{if(!eligible())return;await call("mark",{id,action:k});route(true)},k in x.mine?"qOn":"")}
  mark("like","▲ "+x.likes);mark("down","▽");nav(bar,(x.kind==="question"?"回答 ":"评论 ")+x.replies,"post/"+id);
  mark("save",("save" in x.mine?"★ ":"☆ ")+(x.saves||"收藏"));
  btn(bar,"分享",()=>share(x));
  if(can&&detail&&!x.locked){
    if(x.kind==="question"){
      btn(bar,"写回答",()=>compose("answer",x),"qPrimary");mark("watch","关注问题");
      btn(bar,"临时讨论群",async()=>{const id=await call("discussion",{id:x.id});chat();await enter(id)},"qOn")
    }
    btn(bar,"回复",()=>compose("comment",x),"qOn");
    if(parent?.author===user()?.id&&x.kind==="answer")btn(bar,"采纳",async()=>{await call("accept",{id:parent.id,answer:id});route(true)});
    btn(bar,"✦ 小沐",()=>{
      const p=pop("小沐 · 阅读助手");
      for(const k of ["总结","追问","翻译","联网查证",...(x.kind==="question"?["回答","综合回答"]:[])])btn(p,k,()=>assistant(x,k),"sub")
    })
  }
  btn(bar,"···",()=>{
    const d=pop("内容操作");
    if(x.parent)btn(d,"查看上文",()=>{close();post(x.parent)});
    btn(d,"导出 Markdown",()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([(x.title?"# "+x.title+"\n\n":"")+x.body],{type:"text/markdown"}));a.download="轻问-"+id+".md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)});
    if(!can)return;
    if(mine){
      if(!x.ai){
       btn(d,"修改内容",()=>compose("edit",x));
       btn(d,"历史版本",async()=>{const hist=await call("history",{id});const z=pop("历史版本");if(!hist.length)div(z,"hint","暂无历史版本");for(const v of hist)btn(z,dt(v.at)+" · "+v.body.slice(0,30),()=>compose("edit",{...x,title:v.title},v.body))});
      }
      btn(d,"删除",()=>{const z=pop("删除内容");div(z,"","删除会同时移除下方回复，无法恢复。");btn(z,"确认删除",async()=>{await call("delete",{id});close();goto("ask")},"danger")},"danger")
    }else{
      const reason=el(d,"input");reason.placeholder="举报原因";btn(d,"提交举报",async()=>{if(!reason.value.trim())return;await call("mark",{id,action:"report",value:reason.value});close();toast("已提交")})
    }
  })
 }


 async function notices(p){
   if(!can)return div(p,"qCard","登录正式账号后可接收社区通知");
   const rows=await get(api.from("ask_notice").select().order("id",{ascending:false}).limit(80));
   const head=div(p,"qTabs");btn(head,"全部已读",async()=>{await call("readall");await badge();route(true)},"qOn");
   if(!rows.length)div(p,"qCard","暂无通知");
   for(const v of rows){const d=div(p,"qCard");nav(d,(v.seen?"":"● ")+v.info+" · "+dt(v.stamp),"post/"+v.entry,"qTitle")}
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
 async function route(keep=false){
   const rev=++version,hash=location.hash.slice(1)||"chat";
   const [path,arg]=hash.split("/");
   const pos=keep===true?root.scrollTop:0;
   if(!["ask","search","user","post","article","question","favorites","notifications"].includes(path)){
    root.hidden=true;document.body.classList.remove("reading");if(user()&&path==="contacts")tab("联系人");return
   }
   document.body.classList.add("reading");root.hidden=false;root.replaceChildren();close();
   const top=div(root,"qTop"),bar=div(top,"qBar");
   btn(bar,"← 轻聊",chat);nav(bar,"轻问","ask","qBrand");
   const form=el(bar,"form","qSearch"),search=el(form,"input");search.type="search";search.placeholder="搜索内容、话题或用户";
   if(path==="search")try{search.value=decodeURIComponent(arg||"")}catch{}
   form.onsubmit=e=>{e.preventDefault();goto("search/"+encodeURIComponent(search.value.trim()))};
   btn(bar,"外观",toggle,"qDesk");nav(bar,"通知","notifications","qDesk qNotice");
   let create;if(user()&&!user().is_anonymous){create=btn(bar,"＋ 发布",publish,"qPrimary");create.disabled=true}else btn(bar,user()?"游客":"登录",()=>{chat();if(!user())login("登录")},"qPrimary");
   const grid=div(root,"qGrid"),left=div(grid,"qNav"),main=div(grid,"qFeed"),side=div(grid,"qExtra");
   const mode=path==="favorites"?"save":path==="user"?"author":path==="ask"&&Object.hasOwn(modes,arg)?arg:"recommend";
   const detail=["post","article","question"].includes(path);
   const mobile=div(root,"qMobile");btn(mobile,"消息",chat);nav(mobile,"轻问","ask","qOn");nav(mobile,"通知","notifications","qNotice");nav(mobile,"我的","ask/mine");
   Light.badge();
   const info=div(main,"qCard","正在加载…");
   try{
    const req={mode,id:detail?Number(arg):undefined,author:path==="user"?arg:undefined,q:search.value};
    if(detail&&!Number.isSafeInteger(req.id))throw Error("链接无效");
    const data=await call("read",req);
    if(rev!==version)return;
    can=data.formal;if(create)create.disabled=!can;
    info.remove();
    for(const k of ["recommend","new","hot","following","unanswered","question","article","moment","poll","mine","save","watch","view"]){
      if(!can&&["following","mine","save","watch","view"].includes(k))continue;
      if(k==="question"||k==="mine")div(left,"qOver",k==="mine"?"个人空间":"内容分类");
      nav(left,modes[k],"ask/"+k,(hash==="ask"&&k==="recommend")||hash==="ask/"+k?"qOn":"")
    }
    if(can)nav(left,"通知中心","notifications");
    const active=left.querySelector(".qOn");
    if(active&&matchMedia("(max-width:760px)").matches)
      left.scrollLeft=active.getBoundingClientRect().left-left.getBoundingClientRect().left-(left.clientWidth-active.offsetWidth)/2;
    const topBox=div(side,"qCard");
    el(topBox,"h3","",can?"创作中心":"欢迎来到轻问");
    if(can){
      const actions=div(topBox,"qCreate");
      for(const k of ["question","article","moment","poll"])btn(actions,types[k],()=>compose(k),"qOn")
    }
    else div(topBox,"qInfo","浏览公开讨论与经验分享，登录正式账号后可以参与创作。");
    const hot=div(side,"qCard");el(hot,"h3","","热门讨论");
    call("read",{mode:"hot"}).then(r=>{
      if(!r.rows.length)div(hot,"qInfo","有新内容后，热门问题和话题会显示在这里。");
      r.rows.slice(0,6).forEach((x,i)=>{const b=nav(hot,heading(x),"post/"+x.id,"qRank");b.prepend(Object.assign(document.createElement("b"),{textContent:i+1}))});
      const tags=new Set(r.rows.flatMap(x=>x.tags.split(/[\s,#，]+/)).filter(Boolean));if(tags.size){const d=div(hot,"qTags");for(const t of [...tags].slice(0,10))nav(d,"# "+t,"search/"+encodeURIComponent(t))}
    }).catch(()=>{});
    if(path==="notifications"){await notices(main);return}
    let rows=data.rows;
    if(detail){
      const x=rows.find(z=>z.id===req.id);if(!x)throw Error("内容不存在或暂不可见");
      const menu=div(main,"qTabs");nav(menu,"← 轻问首页","ask");
      if(x.parent)nav(menu,"查看上文","post/"+x.parent);
      btn(menu,"专注阅读",()=>grid.classList.toggle("qFocus"));
      card(main,x,true);
      const heads=[...main.querySelectorAll(".md :is(h1,h2,h3)")];
      if(heads.length>1){
        const contents=el(main,"details","qCard");el(contents,"summary","","目录 · "+heads.length);
        for(const heading of heads)btn(contents,heading.textContent,()=>heading.scrollIntoView({behavior:"smooth"}),"qRank");
        menu.after(contents)
      }
      if(can)call("mark",{id:x.id,action:"view"}).catch(()=>{});
      const controls=div(main,"qTabs"),list=div(main,"");
      const draw=sort=>{
       list.replaceChildren();
       const children=rows.filter(v=>v.parent===x.id);
       children.sort((a,b)=>Number(b.id===x.accepted)-Number(a.id===x.accepted)||(sort?b.likes-a.likes:b.id-a.id));
       for(const c of children){
        card(list,c,true,x);
        for(const reply of rows.filter(v=>v.parent===c.id)){const d=div(list,"");d.style.marginLeft="22px";card(d,reply,false,c)}
       }
       if(!children.length)div(list,"qCard","还没有回复，来分享你的想法吧。")
      };
      btn(controls,"热门回复",()=>draw(true));btn(controls,"最新回复",()=>draw(false));draw(true);
      if(rows.length===150)btn(main,"加载更多回复",async()=>{rows.push(...(await call("read",{...req,offset:rows.length})).rows);draw(true)});
    }else{
      if(path==="user"&&rows.length){
        const x=rows[0],p=div(main,"qCard");
        el(p,"h2","",x.nick||"已注销用户");div(p,"qInfo","#"+x.handle+" · "+(x.bio||"暂无简介"));
        if(can&&arg!==user().id){
          const profileActions=div(p,"qTools");
          btn(profileActions,x.following?"已关注":"＋ 关注",async()=>{await call("follow",{author:arg});route(true)},"qOn");
          btn(profileActions,"发消息",async()=>{const id=await rpc("dm",{target:arg});chat();await enter(id)})
        }
      }
      if(path==="search"&&user()&&req.q){
       const find=div(main,"qCard qResults");el(find,"h3","","聊天与文件");
       for(const person of Object.values(ctx.people()).filter(y=>y.id!==user().id&&[y.nick,y.handle].some(v=>v?.includes(req.q))).slice(0,5))
         btn(find,"私聊 · "+person.nick,async()=>{const rid=await rpc("dm",{target:person.id});chat();await enter(rid)},"qRank");
       const hits=await get(api.from("ch_posts").select("id,room,body,filename").eq("recalled",false).or("body.ilike."+JSON.stringify("*"+req.q+"*")+",filename.ilike."+JSON.stringify("*"+req.q+"*")).order("id",{ascending:false}).limit(8)).catch(()=>[]);
       for(const r of rooms().filter(x=>title(x).includes(req.q)).slice(0,5))btn(find,title(r),async()=>{chat();await enter(r.id)});
       for(const v of hits)btn(find,(v.filename||v.body).slice(0,28),async()=>{chat();await go(v.room,v.id)},"qRank");
       if(find.children.length===1)div(find,"qInfo","暂无相关消息")
      }
      if(mode==="save"&&user()){
        const group=el(main,"details","qCard"),stars=ctx.stars();el(group,"summary","","聊天收藏 · 本设备 "+stars.length+" 条");
        for(const star of stars)btn(group,star.label,async()=>{chat();await go(star.room,star.id)},"qRank")
      }
      const strip=div(main,"qTabs");el(strip,"h2","grow",path==="search"?"搜索结果":modes[mode]||"公开内容");btn(strip,"刷新",()=>route());
      if(!rows.length){
        const empty=div(main,"qCard");el(empty,"h3","",path==="search"?"没有找到相关内容":"这里还没有内容");
        if(can)btn(empty,"发起一个问题",()=>compose("question"),"qPrimary");else {
          div(empty,"qInfo","使用正式账号登录后，可以发起提问、写文章、分享动态或创建投票。");
          if(!user())btn(empty,"注册并参与",()=>{chat();login("注册")},"qOn")
        }
      }
      const list=div(main,"");for(const x of rows)card(list,x);
      if(rows.length===20){const more=btn(main,"加载更多",async()=>{more.disabled=true;try{const batch=(await call("read",{...req,offset:rows.length})).rows;for(const x of batch)card(list,x);rows.push(...batch);if(batch.length<20)more.remove()}finally{more.disabled=false}},"qOn")}
    }
    root.scrollTop=pos;
   }catch(e){info.remove();div(main,"qCard",e.message);nav(main,"返回首页","ask")}
 }
 Light.route=route;window.addEventListener("hashchange",()=>route());
};
