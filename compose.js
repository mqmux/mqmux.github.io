// Publishing routes. A draft belongs to a single (account, kind, parent) tuple.
Light.composer = ctx => {
  const {div, el, btn, nav, goto, call, toast, user, eligible, types, heading, takeSeed} = ctx;
  const choices = {
    question: ["提问", "描述困惑，邀请回答", "M9 9a3 3 0 1 1 4.2 2.75C12 12.35 12 13 12 14m0 3h.01M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9Z"],
    article: ["写文章", "记录经验与见解", "M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M9 15l1-4L18 3a2 2 0 0 1 3 3l-8 8-4 1Z"],
    moment: ["发动态", "分享此刻的心情", "M13 2 4 14h7l-1 8 10-13h-8l1-7Z"],
    poll: ["发起投票", "征集大家的选择", "M4 20V9h4v11M10 20V4h4v16M16 20v-7h4v7M2 20h20"]
  };
  const labels = {answer:"写回答", comment:"写评论", edit:"编辑内容"};
  const name = kind => choices[kind]?.[0] || labels[kind];
  const pathFor = (kind,id) => "write/" + kind + (id ? "/" + id : "");
  const draftsState = {uploads:new Map(), refresh:null, changed:null};
  const owns = uid => user()?.id===uid && !user().is_anonymous;
  window.addEventListener("storage",event=>{
    if(event.storageArea===localStorage)draftsState.changed?.(event);
  });
  window.addEventListener("hashchange",()=>{draftsState.refresh=draftsState.changed=null});

  function draftText(item){
    const options = Array.isArray(item.choices) ? item.choices.filter(Boolean).join("\n") : item.options;
    return [item.title,item.body,item.tags,options && (item.multi?"多选":"单选")+"\n"+options,
      item.deadline && "投票截止 "+item.deadline,item.publish && "定时发布 "+item.publish,
      Array.isArray(item.photos) && item.photos.join("\n")].filter(Boolean).join("\n\n");
  }
  function copyDraft(parent,uid,getItem){
    btn(parent,"复制全文",async()=>{
      if(!owns(uid))return;
      const text=draftText(getItem());
      try{await navigator.clipboard.writeText(text);toast("已复制草稿全文")}
      catch{
        const box=parent.querySelector("textarea") || el(parent,"textarea","cwExtract");
        box.readOnly=true;box.value=text;box.focus();box.select();toast("请手动复制选中的草稿");
      }
    },"cwLink");
  }
  function showText(parent,uid,item){
    const text=el(parent,"textarea","cwExtract");
    text.setAttribute("aria-label","本机草稿全文");text.readOnly=true;
    text.value=draftText(item);
    copyDraft(parent,uid,()=>item);
  }

  function entries(uid) {
    const prefix = "askDraft:" + uid + ":";
    const rows = [];
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      const [kind, id] = key.slice(prefix.length).split(":");
      if (!Object.hasOwn(choices,kind) && !Object.hasOwn(labels,kind)) continue;
      if (!/^\d+$/.test(id) || Boolean(+id) !== Object.hasOwn(labels,kind)) continue;
      const raw = localStorage.getItem(key);
      let item;
      try { item = JSON.parse(raw); } catch { continue; }
      if (!item || !(item.title || item.body || item.tags || item.options || item.photos?.length)) continue;
      rows.push({key, raw, item, kind, id:+id});
    }
    return rows.sort((a,b) => (b.item.updated || 0) - (a.item.updated || 0));
  }

  function draftList(main, uid, all) {
    const section = div(main,"cwDrafts");
    const draw = () => {
      if(!section.isConnected || !owns(uid))return;
      section.replaceChildren();
      let items;
      try { items = entries(uid); }
      catch { div(section,"qInfo","无法读取本地草稿，请检查浏览器的存储权限。"); return; }
      const head = div(section,"cwLine");
      el(head,"h2","grow", (all ? "全部草稿" : "最近草稿") + " · " + items.length);
      if (!all && items.length > 3) nav(head,"查看全部","drafts","cwLink");
      div(section,"qInfo","仅保存在当前浏览器，同类型新内容共用一份草稿。未发布的图片最多保留 7 天。");
      if (!items.length) return div(section,"cwEmpty","暂无草稿，开始写作后会自动保存。");
      for (const {key,raw,item,kind,id} of all ? items : items.slice(0,3)) {
        const line = div(section,"cwDraft");
        const link = nav(line,"",pathFor(kind,id),"cwResume");
        const title = String(item.title || item.body || item.tags || item.options || "图片草稿").trim();
        el(link,"strong","",title.slice(0,90) || "未命名");
        const time = item.updated && new Date(item.updated).toLocaleString("zh-CN",{
          month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"
        });
        el(link,"span","qInfo",[types[kind] || labels[kind],item.is_private===true?"仅自己可见":"",time,item.photos?.length ? item.photos.length+" 张图片" : ""].filter(Boolean).join(" · "));
        const full=div(section,"cwFull");full.hidden=true;
        const toggle=btn(line,"查看全文",()=>{
          if(!owns(uid))return;
          if(localStorage.getItem(key)!==raw){draw();return toast("草稿已更新，请重新查看")}
          if(!full.children.length)showText(full,uid,item);
          full.hidden=!full.hidden;
          toggle.textContent=full.hidden?"查看全文":"收起全文";
          toggle.setAttribute("aria-expanded",String(!full.hidden));
        },"cwLink");
        toggle.setAttribute("aria-expanded","false");
        const remove = btn(line,"删除",()=>{
          remove.hidden = true;
          const confirm = div(line,"cwLine");
          btn(confirm,"取消",()=>{confirm.remove();remove.hidden=false;});
          btn(confirm,"确认删除",()=>{
            if(!owns(uid))return;
            if(localStorage.getItem(key)===raw) localStorage.removeItem(key);
            else toast("草稿已在其他页面更新，请确认后再删除");
            draw();
          },"cwDanger");
        },"cwQuiet");
        remove.setAttribute("aria-label","删除草稿 "+title.slice(0,24));
      }
    };
    draftsState.refresh=draw;
    draw();
  }

  async function render(main,path,kind,extra,{localOnly=false}={}) {
    draftsState.refresh=draftsState.changed=null;
    const account = user();
    const page = div(main,"cwPage");
    if (!account || account.is_anonymous || (path!=="drafts" && !localOnly && !eligible())) {
      div(page,"cwEmpty","使用正式账号登录后即可写作和管理个人草稿。");
      nav(page,"返回轻问","ask","cwLink");
      return;
    }
    const drafts = path === "drafts";
    const top = div(page,"cwLine cwTop");
    if (drafts || !kind) {
      el(top,"h1","grow",drafts||localOnly?"草稿箱":"发布到轻问");
      if(localOnly){
        div(page,"cwNotice","暂时无法确认发布权限。可查看、复制本账号在当前浏览器保存的草稿。");
        btn(top,"重试",()=>goto(location.hash.slice(1)),"cwLink");
      }else if (drafts) nav(top,"新建内容","write","qPrimary");
      else {
        nav(top,"草稿箱","drafts","cwLink");
        const cards = div(page,"cwChoices");
        for (const [key,[text,desc,d]] of Object.entries(choices)) {
          const a = nav(cards,"",pathFor(key),"cwChoice cw"+key);
          const slot = div(a,"cwIcon");
          const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
          svg.setAttribute("viewBox","0 0 24 24");
          svg.setAttribute("aria-hidden","true");
          const line = document.createElementNS(svg.namespaceURI,"path");
          line.setAttribute("d",d);svg.append(line);slot.append(svg);
          el(a,"strong","",text);
          el(a,"span","qInfo",desc);
        }
      }
      draftList(page,account.id,drafts||localOnly);
      return;
    }
    const target = Object.hasOwn(labels,kind);
    const id = Number(extra || 0);
    if ((!Object.hasOwn(choices,kind) && !target) || (target ? !Number.isSafeInteger(id) || id < 1 : extra)) {
      throw Error("写作链接无效");
    }
    nav(top,"‹ "+(target?"原文":"发布"),target?"post/"+id:"write","cwQuiet");
    el(top,"h1","grow",name(kind));
    nav(top,"草稿箱","drafts","cwLink");
    function recover(message){
      if(!page.isConnected || !owns(account.id))return;
      let stored;
      try{stored=entries(account.id).find(v=>v.kind===kind && v.id===id)}
      catch{throw Error("无法读取本机草稿，请检查浏览器存储权限")}
      if(!stored)throw Error(message);
      const box=div(page,"cwContext cwRecovery");
      div(box,"qInfo",message+"。以下是本机保存的草稿全文，仅供查看和复制。");
      showText(box,account.id,stored.item);
      btn(box,"重试",()=>goto(location.hash.slice(1)),"cwQuiet");
    }
    if(localOnly)return recover("暂时无法确认发布权限");
    let x;
    if (target) {
      const pending = div(page,"qInfo","正在读取原文…");
      try {
        x = (await call("read",{id,...(kind==="edit"?{mode:"mine"}:{})})).rows.find(v=>v.id===id);
      } catch {return recover("暂时无法读取原文")}
      finally { pending.remove(); }
      if(!page.isConnected || !owns(account.id)) return;
      if(!x || kind==="edit" && (x.author!==account.id || x.ai)) return recover("内容不存在或不可编辑");
      if(kind!=="edit"){
        if(x.is_private || x.locked || Date.parse(x.born)>Date.now() || (kind==="answer" && x.kind!=="question")) return recover("该内容暂不接受回复");
        const context = div(page,"cwContext");
        el(context,"span","qInfo",kind==="answer"?"回答问题":"回复 "+(x.nick||"原文"));
        el(context,"strong","",heading(x));
      }
    }
    const d = div(page,"cwPaper qWriter");
    const seed = takeSeed?.(kind,id);
    Light.write({...ctx, user:account, kind, x, d, seed,draftsState,copyDraft,owns,
      save: async data => {
        if (!owns(account.id) || !eligible()) throw Error("登录状态已变更，请重新打开草稿");
        const result = await call(kind==="edit" ? "edit" : "post", {...data,kind,id:x?.id});
        if(!page.isConnected || user()?.id !== account.id) return;
        const scheduled = Date.parse(data.publish || x?.born) > Date.now();
        toast(scheduled ? "已保存定时发布" : kind==="edit" ? "修改已保存" : "发布成功");
        goto(scheduled ? "ask/mine" : "post/"+(x?.id || result));
      }
    });
  }
  return { render };
};
