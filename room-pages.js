// In-room tools have their own navigation. Short confirmations still use the chat dialog.
Light.roomPages = ctx => {
  const {el,div,btn,field,ask,promptBox,close,toast,icon,avatar,nick,date,
    roomTitle,botText,botId,isTransfer,user,rooms,mine,group,completed,roomAction,api,table,get,rpc,sync,
    showMembers,botPanel,leaveRoom,go,seen} = ctx;
  const pages = {
    settings:["会话设置","gear"], search:["查找记录","search"], members:["会话成员","users"],
    scheduled:["定时发送","clock"], alarms:["我的提醒","bell"], assistant:[name=>name.endsWith("助手")?name:name+"助手","face"]
  };
  const root=el(document.body,"section","roomPage");
  const allowed=(key,r)=>!isTransfer(r)||["settings","search","scheduled"].includes(key);
  root.hidden=true;
  root.setAttribute("aria-label","会话管理");
  let active, timer;
  // Per-visit search state stays in memory. Never put keywords or room data into URLs.
  const searches=new Map();
  const open=(key,r)=>{
    if(!r)return;
    close();
    const hash="#room/"+key+"/"+r.id;
    if(location.hash===hash)route(true);
    else location.hash=hash;
  };
  const chat=()=>{
    close();
    location.hash="chat";
    route();
  };
  const section=(p,heading)=>{
    const box=div(p,"rpCard");
    if(heading)el(box,"h2","rpSubhead",heading);
    return box;
  };
  function empty(p,k,t,hint=""){
    const box=div(p,"rpEmpty");
    div(box,"rpGlyph").innerHTML=icon(k);
    el(box,"h3","",t);
    if(typeof hint==="function")botText(div(box,"hint"),hint);
    else if(hint)div(box,"hint",hint);
  }
  function failure(p,fn){
    p.replaceChildren();
    empty(p,"undo","暂时无法加载","请检查网络后重试。");
    btn(p,"重新加载",fn,"sub rpRetry");
  }
  // Revalidate the visible page when membership changes, without disturbing a draft.
  function guard(){
    if(!active)return;
    const room=rooms().find(x=>x.id===active.id);
    if(!room||!mine(room.id)||active.owner!==room.owner_id)route(true);
  }
  async function route(keep=false){
    const [,key,id]=location.hash.split("/");
    const visible=location.hash.startsWith("#room/")&&user();
    if(!visible&&root.hidden)return;
    clearTimeout(timer);
    active=null;
    close();
    document.body.classList.toggle("roomReading",!!visible);
    const y=keep===true?root.scrollTop:0;
    root.replaceChildren();
    root.hidden=!visible;
    if(!visible){
      if(!location.hash||location.hash==="#chat"){
        document.title="轻聊";
        requestAnimationFrame(seen);
      }
      return;
    }
    const top=div(root,"rpTop"), bar=div(top,"rpBar");
    btn(bar,"返回聊天",async()=>{
      const from=location.hash;
      if(active)await ctx.resumeRoom(active.id);
      if(from===location.hash)chat();
    },"rpBack","back");
    const r=rooms().find(x=>x.id===id);
    if(!Object.hasOwn(pages,key)||!r||!mine(id)||!allowed(key,r)){
      document.title="会话不可用 · 轻聊";
      empty(root,"chat","无法打开此会话","请确认会话仍然存在，并且你有访问权限。");
      return;
    }
    active={id,owner:r.owner_id};
    ctx.linkRoomFace(avatar(bar,r),r);
    roomTitle(el(bar,"strong","cut"),r);
    const shell=div(root,"rpShell");
    const menu=div(shell,"rpMenu");
    menu.setAttribute("role","navigation");
    menu.setAttribute("aria-label","会话工具");
    let selected;
    for(const [k,[label,glyph]] of Object.entries(pages)){
      if(!allowed(k,r))continue;
      const a=el(menu,"a");
      if(k==="assistant")botText(el(a,"span","cut"),label);
      else a.textContent=label;
      a.insertAdjacentHTML("afterbegin",icon(glyph));
      a.href="#room/"+k+"/"+id;
      if(k===key){selected=a;a.setAttribute("aria-current","page")}
    }
    if(selected)menu.scrollLeft=selected.offsetLeft-(menu.clientWidth-selected.offsetWidth)/2;
    const main=div(shell,"rpMain");
    const h=el(main,"h1","rpTitle");
    if(key==="assistant")botText(h,pages[key][0]);
    else h.textContent=pages[key][0];
    document.title=h.textContent+" · 轻聊";
    h.tabIndex=-1;
    const work=div(main,"rpWork");
    if(!keep)h.focus({preventScroll:true});
    root.scrollTop=y;
    try{
      if(key==="settings")await settings(work,r);
      if(key==="search")search(section(work),r);
      if(key==="members")showMembers(r,false,section(work));
      if(key==="scheduled"||key==="alarms")await pending(section(work),r,key==="alarms");
      if(key==="assistant")await botPanel(r,section(work));
    }catch{
      if(work.isConnected)failure(work,()=>route());
    }
  }
  function line(p,k,label,fn,state,info){
    const a=btn(p,"",async()=>{
      if(a.disabled)return;
      a.disabled=true;
      try{await fn()}finally{a.disabled=false}
    },"rpRow",k);
    const text=div(a,"grow");
    el(text,"span","",label);
    if(info)el(text,"span","rpNote",info);
    if(typeof state==="boolean"){
      a.setAttribute("role","switch");
      a.setAttribute("aria-checked",String(state));
      el(a,"span","rpSwitch");
    }else{
      if(state)el(a,"span","rpValue cut",state);
      el(a,"span","rpNext").innerHTML=icon("back");
    }
    return a;
  }
  async function settings(p,r){
    const id=r.id, m=mine(id);
    const update=async(op,arg="")=>{
      await rpc(op,{r:id,arg});
      await sync();
      if(!mine(id))return leaveRoom(id);
      if(p.isConnected)route(true);
    };
    const toggle=async(op)=>{
      await roomAction(r,op);
      if(p.isConnected)route(true);
    };
    const info=section(p);
    const head=div(info,"rpInfo");
    ctx.linkRoomFace(avatar(head,r),r);
    const name=div(head,"grow");
    roomTitle(el(name,"h2"),r);
    div(name,"hint",isTransfer(r)?"发送给自己 · 多设备同步":r.kind==="dm"?"私聊":r.kind==="hall"?"公共大厅":group(id).length+" 位群成员"+(r.expires?" · "+date(r.expires)+" 解散":""));
    if(r.announcement)div(info,"rpAnnouncement",r.announcement);
    if(!isTransfer(r))line(info,"users","查看成员",()=>open("members",r),String(group(id).length));
    line(info,"search","查找聊天记录",()=>open("search",r));
    const prefs=section(p,"消息偏好");
    line(prefs,"pin","置顶会话",()=>toggle("pin"),!!m.pinned);
    if(!isTransfer(r))line(prefs,"bell","消息免打扰",()=>toggle("quiet"),!!m.quiet);
    line(prefs,"undo",completed(id)?"恢复到消息":"移至已完成",()=>toggle(completed(id)?"restore":"complete"),"",completed(id)?"已收纳到已完成列表。":"移入后，收到新消息也不会自动恢复。");
    if(r.kind!=="group")return;
    const owner=r.owner_id===user().id;
    let share;
    if(owner){
      const admin=section(p,"群管理");
      line(admin,"edit","群名称",()=>promptBox("群名称",r.title,v=>update("rename",v)),r.title);
      line(admin,"chat","群公告",()=>promptBox("群公告",r.announcement,v=>update("announce",v),true),r.announcement?"编辑":"未设置");
      share=section(p,"邀请成员");
      div(share,"hint","正在加载邀请链接…");
    }
    const end=section(p);
    const action=owner?"解散群聊":"退出群聊";
    btn(end,action,()=>ask(action,owner?"将删除此群的消息记录，无法恢复。":"退出后将无法访问群消息。",()=>update(owner?"disband":"leave"),owner?"解散":"退出",true),"danger full");
    if(!owner)return;
    try{
      const invite=await get(table("invites").select("code").eq("room",id).single());
      if(!share.isConnected)return;
      share.lastElementChild.remove();
      const url=new URL(location.pathname,location.origin);
      url.searchParams.set("join",invite.code);
      const box=field(share,"邀请链接仅分享给信任的人",url.href);
      box.readOnly=true;
      box.onclick=()=>box.select();
      const actions=div(share,"rpActions");
      btn(actions,"复制链接",async()=>{
        try{await navigator.clipboard.writeText(url.href);toast("已复制邀请链接")}
        catch{box.select();toast("已选中链接，请手动复制")}
      },"solid","copy");
      btn(actions,"重置邀请链接",()=>ask("重置邀请链接","旧链接将立即失效。",()=>update("reset")),"sub");
    }catch{if(share.isConnected)failure(share,()=>route(true))}
  }
  function search(p,r){
    const key=history.state?.roomSearchKey || crypto.randomUUID();
    if(!history.state?.roomSearchKey)history.replaceState({...history.state,roomSearchKey:key},"");
    const prior=searches.get(key);
    const saved=prior?.room===r.id?prior:{room:r.id,q:"",kind:"body",scroll:0};
    searches.set(key,saved);
    if(searches.size>24)searches.delete(searches.keys().next().value);
    const q=field(p,"在此会话中查找",saved.q,"search");
    q.placeholder="输入关键词";
    q.autocomplete="off";
    const tabs=div(p,"rpActions");
    const results=div(p,"rpResults");
    results.setAttribute("aria-live","polite");
    let kind=saved.kind,revision=0;
    function refresh(){
      clearTimeout(timer);
      const v=q.value.trim(), seq=++revision;
      if(q.value!==saved.q||kind!==saved.kind)saved.scroll=0;
      saved.q=q.value;saved.kind=kind;
      results.replaceChildren();
      if(!v)return empty(results,"search",kind==="body"?"搜索聊天消息":"搜索文件名","选择搜索结果可跳到原消息。");
      div(results,"hint","正在查找…");
      timer=setTimeout(async()=>{
        if(!p.isConnected)return;
        try{
          const rows=await get(table("posts").select("id,sender,sent,body,filename,guest_post")
            .eq("room",r.id).eq("recalled",false)
            .ilike(kind,"%"+v.replace(/[\\%_]/g,"\\$&")+"%")
            .order("id",{ascending:false}).limit(50));
          if(seq!==revision||!p.isConnected)return;
          results.replaceChildren();
          if(!rows.length)return empty(results,"search","没有找到匹配的记录","试试缩短关键词或切换搜索范围。");
          div(results,"hint",rows.length===50?"显示最近 50 条匹配记录":"找到 "+rows.length+" 条记录");
          for(const x of rows){
            const hit=btn(results,"",()=>{saved.scroll=root.scrollTop;return go(r.id,x.id)},"rpHit");
            const by=el(hit,"span","hint");
            if(x.sender===botId)botText(by,name=>name+" · "+date(x.sent));
            else by.textContent=(!x.sender&&x.guest_post?"游客":nick(x.sender))+" · "+date(x.sent);
            const text=Light.shareLabel(x[kind])||"", found=text.toLowerCase().indexOf(v.toLowerCase());
            const part=el(hit,"span","rpExcerpt");
            if(found<0){part.textContent=text;continue}
            part.append((found>44?"…":"")+text.slice(Math.max(0,found-44),found));
            el(part,"mark","",text.slice(found,found+v.length));
            part.append(text.slice(found+v.length,found+v.length+98)+(text.length>found+v.length+98?"…":""));
          }
          if(saved.scroll)root.scrollTop=saved.scroll;
        }catch{if(seq===revision&&p.isConnected)failure(results,refresh)}
      },280);
    }
    for(const [k,t] of [["body","消息"],["filename","文件"]]){
      const b=btn(tabs,t,()=>{
        kind=k;
        for(const item of tabs.children)item.setAttribute("aria-pressed",String(item===b));
        refresh();
      },"rpChip");
      b.setAttribute("aria-pressed",String(kind===k));
    }
    q.oninput=refresh;
    refresh();
    if(!matchMedia("(pointer:coarse)").matches)q.focus({preventScroll:true});
  }
  async function pending(p,r,alarms){
    const head=div(p,"rpActions");
    if(alarms)botText(div(head,"hint grow"),name=>"仅显示你创建的提醒。到时"+name+"会在本会话公开提醒，暂停时延后投递。");
    else div(head,"hint grow","仅显示你在此会话中等待发送的消息。时间按本机时区显示。");
    btn(head,"刷新",()=>route(true),"sub");
    const status=div(p,"hint","正在加载…");
    const readAlarms=cancel_id=>get(api.rpc("ch_my_alarms",{r:r.id,cancel_id}));
    const rows=alarms?await readAlarms(null):await get(table("due").select("id,due,body").eq("room",r.id).order("due"));
    if(!p.isConnected)return;
    status.remove();
    if(!rows.length)return empty(p,alarms?"bell":"clock",alarms?"暂无提醒":"没有待发送的消息",alarms?name=>"在聊天中告诉"+name+"需要提醒的时间和内容。":"在聊天输入框上方选择定时发送。");
    for(const x of rows){
      const row=div(p,"rpPending");
      const when=new Date(x.due).toLocaleString("zh-CN",alarms?{timeZone:"Asia/Shanghai"}:{});
      div(row,"rpWhen",when+(alarms?" 北京时间":""));
      div(row,"rpBody",x.body);
      const label=alarms?"取消提醒":"取消发送";
      btn(row,label,()=>ask(label,x.body,async()=>{
        if(alarms)await readAlarms(x.id);
        else await get(table("due").delete().eq("id",x.id).eq("room",r.id));
        if(p.isConnected)route(true);
      },"确认取消",true),"sub danger");
    }
  }
  window.addEventListener("hashchange",()=>route());
  return {open,route,guard,chat};
};
