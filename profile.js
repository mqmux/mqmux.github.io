// Public activity only ever comes from ask_api mode=author.
// Contact details use the current session's existing, access-controlled roster.
Light.home = ({ctx, nav, call, card, visual, goto, image, loginNow, route, current}) => {
  const {div,btn,el,user,toast,enter,rpc} = ctx;
  const sections = {all:"全部",question:"提问",answer:"回答",article:"文章",moment:"动态",comment:"评论",poll:"投票"};

  const themes={default:"晴空",lake:"晴湾",sunset:"晚霞",forest:"松野",aurora:"极光",bloom:"花间"};
  const blankDecor=()=>({theme:"default",cover:"",motto:"",tags:[]});
  const customized=d=>d.theme!=="default"||!!(d.cover||d.motto||d.tags.length);
  function cleanDecor(value){
    const d=value||{};
    return {
      theme:Object.hasOwn(themes,d.theme)?d.theme:"default",
      cover:typeof d.cover==="string"&&d.cover.length<=220000&&/^data:image\/(webp|jpeg);base64,/.test(d.cover)?d.cover:"",
      motto:typeof d.motto==="string"?d.motto.trim():"",
      tags:Array.isArray(d.tags)?d.tags.filter(t=>typeof t==="string"&&t.trim()).slice(0,5):[]
    };
  }

  // Each illustration uses only local geometry. Keep the main motif in the mobile crop.
  function landscape(theme){
    if(theme==="default")return "";
    const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join("");
    const birds=`<path d="M476 98q8-2 13 4 5-8 13-7m-57 21q5-1 9 4 4-7 10-6m48-36q4-1 8 3 3-6 10-6" fill="none" stroke="#264f67" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>`;
    const clouds=`<path fill="#fff" opacity=".55" d="M120 92q28-7 76-8 18-23 55-14 33-35 75 4 30-4 47 12l65 6zm680 25q35-10 65-10 20-20 34-16 29-31 72 0 31-6 44 13l86 13z"/>`;
    const water=(tone,x)=>`<path fill="${tone}" d="M0 199h1200v89H0z"/><g fill="#fff9e2">${repeat(45,i=>`<rect x="${x+(i*47%100)-65}" y="${201+i*7%86}" width="${10+i*19%68}" height="${1+i%3}" rx="1" opacity=".${7-i%6}"/>`)}</g>`;
    let art="";
    if(theme==="lake"){
      art=clouds+birds+`<circle cx="773" cy="98" r="55" fill="#fffbcd" opacity=".82"/>
        <path fill="#75c6c3" d="M0 127l171-42 68 34 88 14 70 45 116-21 43 10 70-23 70 21 54-8 62 9 118-45 32 6 162-71 76 35v128H0Z"/>
        <path fill="#3c9ba3" d="M0 90l106 14 76 46 66-8 94 27 30-3 160 34h170l88-28 69-3 97-48 40 2 94-41 110 13v130H0Z"/>`+
        water("#46b7bf",786)+`
        <path fill="#197b85" d="M0 130q209 26 350 78l120 10H0zm1200-14q-100 0-257 63l-135 24h392z"/>
        <path fill="#115768" d="M0 196l292 44 126 8 69 40H0zm1200-23-108 9-159 50-72 4 339 14z"/>
        <g stroke="#e3ffff" opacity=".72" stroke-width="2"><path d="M380 229h90m36-5h40m52 22h139m-80 14h39m110-2h86m119 6h145m-696-8h58"/></g>
        <path fill="#16657c" opacity=".4" d="M565 230h118l-47 7-43-3z"/>
        <path fill="#fffef1" d="M631 122v91l-58-5zm5 22 32 63-32 5z"/>
        <path fill="#e16c43" d="M565 217h115l-17 11h-85zm66-93v13l-21-6z"/>`;
    }else if(theme==="sunset"){
      art=`<circle cx="690" cy="145" r="98" fill="#ffd799" opacity=".44"/><circle cx="690" cy="145" r="69" fill="#fff5cc"/>
        <path fill="#ee927b" opacity=".82" d="M0 128l80-20 180 25 206 61 105-28 165 27 183-60 113 9 168-52v130H0z"/>
        <g fill="#bf6370">${repeat(44,i=>`<rect x="${i*28}" y="${202-(i>17&&i<29?12:39)-i*19%29}" width="${23+i%9}" height="77"/>`)}</g>`+
        water("#f28a77",690)+birds+`
        <path fill="#98465e" d="M0 151l108 21 79-6 113 19 28 18 118 22H0zm1200-33-150 33-80 46-109 28h339z"/>
        <g stroke="#75374d" fill="none"><path stroke-width="9" d="M0 174H1200M413 218V90m431 128V90"/>
        <path stroke-width="4" d="M-22 159Q216 201 413 97Q631 220 844 97Q1002 189 1222 158"/>
        <path stroke-width="2" d="${repeat(21,i=>`M${413+(i+1)*431/22} ${97+246*(i+1)/22*(1-(i+1)/22)}V174`)}"/></g>
        <path fill="#592f47" d="M0 168l283 40 104 50 148 30H0zm1200-5-192 24-123 73-101 28h416z"/>`;
    }else if(theme==="forest"){
      const grove=(n,x,y,s,color)=>`<g fill="${color}">${repeat(n,i=>`<path transform="translate(${x+i*25} ${y+(i*17%21)}) scale(${s*(.53+i*23%29/44)})" d="M0-112l-16 34h7l-15 32h9l-19 33H-3V0h6v-13h31L15-46h9L9-78h7z"/>`)}</g>`;
      art=`<circle cx="701" cy="103" r="67" fill="#fff9c0" opacity=".65"/>
        <path fill="#94bca2" d="M0 112l170-22 49 32 97-71 62 55 51-15 92 60 109-49 73 50 76-21 107-77 62 49 29-6 44 21L1200 43V288H0Z"/>
        <path fill="#6b9b84" d="M0 112l109-12 161 31 91-14 106 34 79-2 52 28 65-8 75 12 88-35 99-4 122-39 153 31v154H0Z"/>
        <path fill="#dfedce" opacity=".57" d="M0 177q340-22 610-4t590-15v62H0Z"/>`+
        birds+grove(50,0,238,.64,"#548e76")+`
        <path fill="#357462" d="M0 102q275 99 495 113t705-94v167H0Z"/>
        <path fill="#c0ddaf" d="M693 208q-141 10-64 20t-15 25l-61 35h197q31-28-60-47t3-33Z"/>`+
        grove(22,0,271,1.25,"#236050")+grove(20,753,275,1.13,"#205747")+
        grove(17,0,292,2.03,"#134439")+grove(14,879,292,2.22,"#134439")+
        `<path fill="#123e37" d="M0 205l352 40 189 43H0zm1200 0L966 235l-186 53h420z"/>`;
    }else if(theme==="aurora"){
      art=`<g fill="#fff">${repeat(96,i=>`<circle cx="${i*283%1200}" cy="${i*i*29%193}" r="${.7+i%4*.34}" opacity=".${4+i%6}"/>`)}</g>
        <path fill="#f6f0fb" d="M765 50a34 34 0 1 0 37 44 31 31 0 0 1-37-44z"/>
        <g fill="none" stroke-linecap="round">${repeat(30,i=>`<path stroke="${i<16?"#89ffec":"#b0a5ff"}" opacity="${.055-i*.0017}" stroke-width="10" d="M-25 ${90-i*4}Q154 ${20-i*3} 337 ${98-i*4}T658 ${90-i*5}Q835 ${5-i*7} 941 ${91-i*3}T1220 ${66-i*4}"/>`)}</g>
        <path fill="#4864a1" d="M0 190l170-87 118 67 110-55 41 15 105 63 41-33 54 25 88-58 46 37 41-12 78 37 124-97 184 90v106H0Z"/>
        <path fill="#bdd1f1" d="M323 153l75-38 41 15 58 36-95-35-13 15-4-12zm358 4 46-30 46 37-42-19-14 12 4-12z"/>
        <path fill="#273e76" d="M0 114l187 49 43-17 182 63 85-26 114 44 160-30 60-26 42 8 35-14 50 2 106-53 136 65v109H0Z"/>
        <path fill="#142653" d="M0 143l326 85 238 30 182-12 203-46 251-70v158H0Z"/>`;
    }else if(theme==="bloom"){
      const flower=(x,y,s,petal)=>`<g transform="translate(${x} ${y}) scale(${s})"><g fill="${petal}">${repeat(5,i=>`<path transform="rotate(${i*72})" d="M0 0C-54-26-24-69 0-48C31-71 50-23 0 0Z"/>`)}</g><circle r="10" fill="#f2a278"/><g fill="#ffecac">${repeat(9,i=>`<circle transform="rotate(${i*40})" cy="-14" r="3"/>`)}</g></g>`;
      art=`<path fill="#ffefcf" opacity=".5" d="M0 129Q224 0 501 144T1200 68v220H0Z"/>
        <path fill="#ffb3b5" opacity=".8" d="M0 197q163-70 437-6t763-60v157H0Z"/>
        <path fill="#c279ab" opacity=".82" d="M0 101q257 53 572 147t628-79v119H0Z"/>
        <g fill="none" stroke="#a5517b" stroke-linecap="round"><path d="M1200 31Q1009 81 844 157T566 241M0 43Q242 94 444 249" stroke-width="9"/><path d="M663 218q82-40 161-173M1000 96q-59 31-85 135M312 155q-66-52-184-27" stroke-width="4"/></g>`+
        [[740,153,.69],[625,224,.53],[799,102,1],[879,138,.57],[1003,74,1.45],[932,211,1.05],[314,140,1.12],[411,221,.83],[224,98,.84],[140,136,.76],[1080,68,.84]].map(([x,y,s],i)=>flower(x,y,s,i%2?"#ffecf1":"#fff9ee")).join("")+
        `<g fill="#fff" opacity=".65">${repeat(25,i=>`<ellipse transform="translate(${i*313%1200} ${29+i*i*73%242}) rotate(${i*47%170})" rx="9" ry="4"/>`)}</g>`;
    }
    return `<svg viewBox="0 0 1200 288" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art}</svg>`;
  }

  function present(hero,cover,text){
    const art=div(cover,"homeArtwork"), motto=div(text,"homeMotto"), tags=div(text,"homeBadges");
    art.setAttribute("aria-hidden","true");
    text.querySelector(".homeWho").after(motto);
    let oldTheme,oldCover;
    return d=>{
      if(oldTheme!==d.theme || oldCover!==d.cover){
        hero.dataset.theme=art.dataset.scene=d.theme;
        art.innerHTML=landscape(d.theme);
        if(d.cover){
          const img=el(art,"img");
          img.alt="";
          img.onerror=()=>img.remove();
          window.loadPortraitImage(img,d.cover,220000);
        }
        oldTheme=d.theme;oldCover=d.cover;
      }
      motto.textContent=d.motto;
      tags.replaceChildren();
      for(const t of d.tags)el(tags,"span","",t);
    };
  }

  async function compressCover(file){
    if(!/^image\/(png|jpeg|webp|gif|avif|bmp)$/i.test(file.type))throw Error("请选择 JPG、PNG 或 WebP 等图片");
    const image=new Image(),src=URL.createObjectURL(file);
    try{
      image.src=src;
      await image.decode();
      const canvas=document.createElement("canvas"),w=canvas.width=1280,h=canvas.height=360;
      const ctx=canvas.getContext("2d");
      const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);
      const sw=w/scale,sh=h/scale;
      ctx.fillStyle="#fff";
      ctx.fillRect(0,0,w,h);
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(image,(image.naturalWidth-sw)/2,(image.naturalHeight-sh)/2,sw,sh,0,0,w,h);
      for(const format of ["webp","jpeg"]){
        for(const quality of [.9,.78,.65,.48,.32]){
          const url=canvas.toDataURL("image/"+format,quality);
          if(!url.startsWith("data:image/"+format+";base64,"))break;
          if(url.length<=220000)return url;
        }
      }
    }catch{
      throw Error("图片无法读取，请换一张再试");
    }finally{
      URL.revokeObjectURL(src);
    }
    throw Error("图片压缩后仍然过大，请换一张再试");
  }

  function decorate(who,photo,initial,update){
    const panel=ctx.pop("装修主页"),dialog=panel.closest("dialog");
    dialog.classList.add("homeStudio");
    const alive=()=>panel.isConnected&&dialog.open&&current()&&user()?.id===who.id;
    const left=div(panel,"studioLeft"),hero=div(left,"homeMini"),
      cover=div(hero,"homeCover"),summary=div(hero,"miniInfo"),
      avatar=div(summary,"miniFace"),text=div(summary,"homeText"),
      head=div(text,"homeWho");
    if(photo)ctx.renderPortrait(avatar,photo,"homePhoto",Array.from(who.nick)[0]);
    else ctx.av(avatar,who.id,who.nick);
    el(head,"strong","",who.nick);
    if(who.handle)el(head,"small","","#"+who.handle);
    if(who.bio)div(text,"homeBio",who.bio);
    const preview=present(hero,cover,text);
    const photoRow=div(left,"studioUpload"),file=el(photoRow,"input");
    file.type="file";file.hidden=true;file.accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif";
    const choose=visual(btn(photoRow,"上传封面",()=>file.click(),"sub"),"plus");
    const remove=btn(photoRow,"移除封面",()=>{draft.cover="";refresh()});
    const hint=div(left,"studioHint");
    const right=div(panel,"studioFields");
    const title=el(right,"h3","","封面主题");
    const options=div(right,"studioThemes");
    let draft={...initial};
    for(const [key,label] of Object.entries(themes)){
      const b=btn(options,"",()=>{draft.theme=key;refresh()});
      const art=div(b,"homeArtwork");
      art.dataset.scene=key;
      art.innerHTML=landscape(key);
      el(b,"span","",label);
      visual(div(b,"studioCheck"),"check");
    }
    function field(label,placeholder,max){
      const l=el(right,"label"),line=div(l,"studioLabel");
      el(line,"b","",label);
      const meter=el(line,"small"),input=el(l,"input");
      input.placeholder=placeholder;input.maxLength=max;input.autocomplete="off";
      input.setAttribute("aria-label",label);
      input.oninput=refresh;
      return {input,meter};
    }
    const phrase=field("个性短句","写一句最近的心情",120),
      tags=field("个性标签","用逗号分隔，每个最多 12 字",160);
    const foot=div(panel,"studioFoot"),note=div(foot,"studioNote");
    note.setAttribute("role","status");
    const reset=visual(btn(foot,"恢复默认",()=>load(blankDecor())),"refresh");
    const submit=btn(foot,"保存装修",save,"solid");
    const busy=state=>{choose.disabled=remove.disabled=submit.disabled=reset.disabled=state};
    file.onchange=async()=>{
      const selected=file.files[0];
      if(!selected)return;
      file.value="";busy(true);choose.textContent="处理中…";
      try{
        const result=await compressCover(selected);
        if(alive()){draft.cover=result;refresh()}
      }catch(e){
        if(alive())toast(e.message);
      }finally{
        busy(false);choose.textContent="上传封面";visual(choose,"plus");
      }
    };
    function load(d){
      draft={...d};
      phrase.input.value=d.motto;
      tags.input.value=d.tags.join("，");
      refresh();
    }
    function refresh(){
      const len=t=>Array.from(t).length;
      draft.motto=phrase.input.value.trim();
      draft.tags=[...new Set(tags.input.value.split(/[，,、]/).map(t=>t.trim()).filter(Boolean))];
      phrase.meter.textContent=len(draft.motto)+" / 60";
      tags.meter.textContent=draft.tags.length+" / 5";
      const problem=len(draft.motto)>60?"短句最多 60 字":draft.tags.length>5?"最多添加 5 个标签":
        draft.tags.some(t=>len(t)>12)?"每个标签最多 12 字":"";
      note.textContent=problem||(customized(draft)?"装修内容将公开":"使用默认外观");
      note.classList.toggle("danger",!!problem);
      title.textContent=draft.cover?"主题配色":"封面主题";
      remove.hidden=!draft.cover;
      hint.textContent=draft.cover?"已使用自选封面，切换主题可更改配色。":"建议使用 1280 × 360 横图，图片将居中裁剪。";
      for(const b of options.children)b.setAttribute("aria-pressed",String(b.firstElementChild.dataset.scene===draft.theme));
      preview({...draft,tags:draft.tags.slice(0,5)});
      return !problem;
    }
    async function save(){
      if(submit.disabled||!alive()||!refresh())return;
      const controls=dialog.querySelectorAll("input,button");
      controls.forEach(b=>b.disabled=true);
      dialog.dataset.explicitClose="true";
      submit.textContent="保存中…";
      try{
        const result=await call("home_save",{decor:draft});
        if(!result||!Object.hasOwn(themes,result.theme))throw Error();
        if(!alive())return;
        update(cleanDecor(result));
        ctx.close();toast("主页装修已保存");
      }catch{
        if(alive()){
          note.classList.add("danger");
          note.textContent="保存失败，请重试";
        }
      }finally{
        controls.forEach(b=>b.disabled=false);
        if(panel.isConnected)dialog.dataset.explicitClose="false";
        submit.textContent="保存装修";
      }
    }
    load(initial);
  }

  function tools(p){
    const row=div(p,"spaceLinks");
    for (const [name,hash,icon] of [
      ["我的创作","ask/mine","edit"],["私密内容","ask/private","lock"],["草稿箱","drafts","paper"],["我的收藏","favorites","star"],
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
    const published=x=>x.author===id && !x.is_private && Date.parse(x.born)<=Date.now();
    const rows=data.rows.filter(published);
    const person=ctx.people()[id], first=rows[0];
    const hidden=ctx.blocked(id);
    const home=!hidden && data.home?.id===id?data.home:null;
    const who=home?{...person,...home}:person || (first && {id,nick:first.nick,handle:first.handle,bio:first.bio});
    if(!who)throw Error(failed?"暂时无法加载主页，请稍后重试。":"暂无可见的个人资料或公开内容。");
    const nick=who.nick||"未命名用户";
    document.title=(personal?"我的主页":nick+"的主页")+" · 轻聊";
    const hero=div(grid,"homeHero");
    const cover=div(hero,"homeCover");
    visual(btn(cover,"返回",()=>Light.back("ask"),"coverBack"),"back");
    const toolsRow=div(cover,"coverTools");
    const listed=home?.listed??!!first;
    let share;
    function shareButton(visible){
      if(!visible){share?.remove();share=null;return}
      if(share||user()?.is_anonymous||hidden)return;
      share=btn(toolsRow,"分享主页",async()=>{
        const url=location.origin+location.pathname+"#user/"+id;
        try{await navigator.clipboard.writeText(url);toast("主页链接已复制")}
        catch{const panel=ctx.pop("分享主页");const i=el(panel,"input");i.value=url;i.readOnly=true;i.select()}
      },"coverShare");
      visual(share,"share");
      toolsRow.prepend(share);
    }
    shareButton(listed);
    const body=div(hero,"homeBody");
    const src=home?home.avatar:first?.avatar;
    const photo=/^data:image\/(webp|png|jpeg);base64,/i.test(src)?src:null;
    face(body,{...who,nick},photo);
    const text=div(body,"homeText");
    const whoRow=div(text,"homeWho");
    el(whoRow,"h1","",nick);
    if(who.handle)ctx.copyHandle(whoRow,who);
    div(text,"homeBio",who.bio || (own?"还没有填写个性签名":"暂未填写个人简介"));
    let decor=cleanDecor(home?.decor);
    const show=present(hero,cover,text);
    show(decor);
    if(own&&formal&&!user()?.is_anonymous){
      visual(btn(toolsRow,"装修主页",()=>decorate({...who,nick},photo,decor,value=>{
        decor=value;
        show(value);
        shareButton(rows.length>0||customized(value));
      }),"coverDecor"),"edit");
    }
    const compactStats=div(text,"homeCompactStats");
    const acts=div(body,"homeActions");
    if(own){
      visual(nav(acts,"编辑资料","settings","homeEdit"),"edit");
      if(formal)visual(nav(acts,"发布","write","qPrimary"),"plus");
    }else if(!hidden){
      if(listed && formal) {
        const following=home?.following??first?.following;
        const follow=btn(acts,following?"已关注":"关注",async()=>{
          follow.disabled=true;
          try{await call("follow",{author:id});if(acts.isConnected)await route(true)}
          finally{follow.disabled=false}
        },following?"sub":"qPrimary");
        visual(follow,following?"check":"plus");
      }
      if(user() && (formal || person)){
        const send=btn(acts,"发消息",async()=>{
          send.disabled=true;send.lastChild.textContent="连接中…";
          try{await enter(rpc("dm",{target:id}))}
          finally{send.disabled=false;send.lastChild.textContent="发消息"}
        },"sub");
        visual(send,"chat");
      }
      if(!user() && listed)btn(acts,"登录后关注",loginNow,"qPrimary");
    }
    const feed=div(grid,"homeFeed qFeed"),side=div(grid,"homeSide");
    if(own && !personal)nav(acts,"我的主页","me","sub");
    if(own && personal && formal){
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
      for (const x of batch) if(!ids.has(x.id)&&published(x)){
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
