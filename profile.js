// Public activity only ever comes from ask_api mode=author.
// Contact details use the current session's existing, access-controlled roster.
Light.home = ({ctx, nav, call, card, visual, goto, image, loginNow, route, current}) => {
  const {div,btn,el,user,toast,enter,rpc} = ctx;
  const sections = {all:"全部",question:"提问",answer:"回答",article:"文章",moment:"动态",comment:"评论",poll:"投票"};

  function tools(p){
    const row=div(p,"spaceLinks");
    for (const [name,hash,icon] of [
      ["我的创作","ask/mine","edit"],["草稿箱","drafts","paper"],["我的收藏","favorites","star"],
      ["关注的问题","ask/watch","bell"],["浏览历史","ask/view","clock"],["账号设置","settings","gear"]]){
      visual(nav(row,name,hash),icon);
    }
  }
  function face(p,who,source){
    const b=btn(p,"",async()=>{
      const src=source || await ctx.portrait(who.id);
      if(src && b.isConnected) image(src);
    },"homeFace");
    b.setAttribute("aria-label","查看头像");
    if(source)ctx.renderPortrait(b,source,"homePhoto",Array.from(who.nick)[0]);
    else ctx.av(b,who.id,who.nick);
    if(!source && !who.avatar_rev)b.disabled=true;
  }

  async function render(grid,{id,own,personal,section,req,data,formal,batches,remember,failed}){
    const rows=data.rows.filter(x=>x.author===id && Date.parse(x.born)<=Date.now());
    const person=ctx.people()[id], first=rows[0];
    const who=person || (first && {id,nick:first.nick,handle:first.handle,bio:first.bio});
    const hidden=ctx.blocked(id);
    if(!who)throw Error(failed?"暂时无法加载主页，请稍后重试。":"暂无可见的个人资料或公开内容。");
    const nick=who.nick||"未命名用户";
    document.title=(personal?"我的主页":nick+"的主页")+" · 轻聊";
    const hero=div(grid,"homeHero");
    const cover=div(hero,"homeCover");
    visual(btn(cover,"返回",()=>Light.back("ask"),"coverBack"),"back");
    if(!user()?.is_anonymous && first && !hidden){
      const share=btn(cover,"分享主页",async()=>{
        const url=location.origin+location.pathname+"#user/"+id;
        try{await navigator.clipboard.writeText(url);toast("主页链接已复制")}
        catch{const panel=ctx.pop("分享主页");const i=el(panel,"input");i.value=url;i.readOnly=true;i.select()}
      },"coverShare");
      visual(share,"share");
    }
    const body=div(hero,"homeBody");
    const photo=first?.avatar;
    face(body,{...who,nick},/^data:image\/(webp|png|jpeg);base64,/i.test(photo)?photo:null);
    const text=div(body,"homeText");
    const whoRow=div(text,"homeWho");
    el(whoRow,"h1","",nick);
    if(who.handle)ctx.copyHandle(whoRow,who);
    div(text,"homeBio",who.bio || (own?"还没有填写个性签名":"暂未填写个人简介"));
    const compactStats=div(text,"homeCompactStats");
    const acts=div(body,"homeActions");
    if(own){
      visual(nav(acts,"编辑资料","settings","homeEdit"),"edit");
      if(formal)visual(nav(acts,"发布","write","qPrimary"),"plus");
    }else if(!hidden){
      if(first && formal) {
        const follow=btn(acts,first.following?"已关注":"关注",async()=>{
          follow.disabled=true;
          try{await call("follow",{author:id});if(acts.isConnected)await route(true)}
          finally{follow.disabled=false}
        },first.following?"sub":"qPrimary");
        visual(follow,first.following?"check":"plus");
      }
      if(user() && (formal || person)){
        const send=btn(acts,"发消息",async()=>{
          send.disabled=true;send.lastChild.textContent="连接中…";
          try{await enter(rpc("dm",{target:id}))}
          finally{send.disabled=false;send.lastChild.textContent="发消息"}
        },"sub");
        visual(send,"chat");
      }
      if(!user() && first)btn(acts,"登录后关注",loginNow,"qPrimary");
    }
    const feed=div(grid,"homeFeed qFeed"),side=div(grid,"homeSide");
    if(own && !personal)nav(acts,"我的主页","me","sub");
    if(personal && formal){
      const mine=div(side,"qCard homePrivate");
      const top=div(mine,"homeAsideHead");
      el(top,"h3","","我的空间");div(top,"onlyMe","仅自己可见");
      tools(mine);
    }
    if(!own && person && user() && id!==ctx.botId){
      const contact=el(side,"details","qCard homeContact");
      contact.open=hidden||matchMedia("(min-width:761px)").matches;
      el(contact,"summary","","联系与管理");
      ctx.contactActions(div(contact,"contactGrid"),id);
    }
    if(hidden){
      div(feed,"qCard","已加入黑名单，不显示对方动态。");return
    }
    if(user()?.is_anonymous && own){
      const line=div(feed,"qCard emptyBox");
      el(line,"h3","","游客身份");div(line,"qInfo","游客可以聊天和浏览轻问，使用正式账号后可发布公开内容。");
      nav(line,"账号设置","settings","qOn");return
    }
    if(failed){
      const box=div(feed,"qCard");div(box,"qInfo","公开内容暂时无法加载。");
      btn(box,"重新加载",()=>route(true),"qOn");return
    }

    const summary=div(side,"qCard homeStats");
    const strip=div(feed,"homeSections");
    const filter=Object.hasOwn(sections,section)?section:"all";
    const base=personal?"me":"user/"+id;
    for(const [kind,label] of Object.entries(sections)){
      const a=nav(strip,label,base+(kind==="all"?"":"/"+kind),filter===kind?"active":"");
      if(kind===filter)a.setAttribute("aria-current","page");
    }
    const list=div(feed,"homeList");
    const tail=div(feed,"loadTail");
    let more=data.rows.length===20,offset=data.rows.length,pages=1;
    const ids=new Set(rows.map(x=>x.id));
    async function next(){
      const batch=(await call("read",{...req,offset})).rows;
      if(!current())return;
      pages++;offset+=batch.length;more=batch.length===20;
      for (const x of batch) if(!ids.has(x.id)&&x.author===id&&Date.parse(x.born)<=Date.now()){
        ids.add(x.id);rows.push(x);
      }
      remember(pages);
    }
    const filtered=()=>filter==="all"?rows:rows.filter(x=>x.kind===filter);
    function draw(){
      summary.replaceChildren();
      el(summary,"h3","",more?"已加载内容概览":"公开内容概览");
      const stat=div(summary,"homeMetrics");
      const totals=[];
      compactStats.replaceChildren();
      if(more)el(compactStats,"span","","已加载 "+rows.length+" 条公开内容");
      for(const [label,n] of [["发布",rows.length],["获赞",rows.reduce((a,x)=>a+x.likes,0)],["收到回复",rows.reduce((a,x)=>a+x.replies,0)]]){
        if(!more){
          const one=div(compactStats,"");
          const compact=el(one,"b","",n);el(one,"span","",label);
          if(label==="获赞")totals.push(compact);
        }
        const m=div(stat,""),value=el(m,"b","",n);div(m,"",label);
        if(label==="获赞")totals.push(value)
      }
      const tags=new Map();
      for(const x of rows)for(const t of new Set((x.tags||"").split(/[\s,#，]+/).filter(Boolean)))tags.set(t,(tags.get(t)||0)+1);
      summary.classList.toggle("hasTopics",tags.size>0);
      if(tags.size){
        el(summary,"h3","spaceRule","常聊话题");
        const line=div(summary,"qTags");
        for(const [t] of [...tags].sort((a,b)=>b[1]-a[1]).slice(0,8))nav(line,"# "+t,"search/"+encodeURIComponent(t))
      }
      const items=filtered();
      list.replaceChildren();tail.replaceChildren();
      function updateLikes({likeDelta}){
        if(likeDelta)for(const node of totals)node.textContent=Math.max(0,Number(node.textContent)+likeDelta);
      }
      for(const x of items)card(list,x,false,null,updateLikes);
      if(!items.length){
        const box=div(list,"qCard emptyBox");
        visual(div(box,"emptyPic"),"paper");
        el(box,"h3","",more?"当前页没有此类内容":filter==="all"?"还没有公开内容":"暂无"+sections[filter]);
        if(personal&&formal&&!more)nav(box,"去创作","write","qPrimary")
      }
      if(more){
        const b=btn(tail,"加载更多",async()=>{
          b.disabled=true;b.textContent="加载中…";
          try{await next();if(current())draw()}finally{b.disabled=false;b.textContent="加载更多"}
        },"sub")
      }
    }
    while(current() && more && (pages<batches || (!filtered().length && pages<3)))await next();
    if(!current())return;
    draw();
    const active=strip.querySelector(".active");
    strip.scrollLeft=Math.max(0,active.offsetLeft-strip.offsetLeft-strip.clientWidth/2+active.clientWidth/2);
  }
  return {render,tools};
};
