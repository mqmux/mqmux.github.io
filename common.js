"use strict";
window.loadPortraitImage = function(img, src, max=65536) {
  try {
    const match = /^data:image\/(webp|png|jpeg);base64,/i.exec(src);
    if (!match || src.length > max) throw Error("Invalid portrait");
    const bytes = Uint8Array.from(atob(src.slice(match[0].length)), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], {type:"image/"+match[1]}));
    const release = () => {
      URL.revokeObjectURL(url);
      img.removeEventListener("load", release);
      img.removeEventListener("error", release);
    };
    img.addEventListener("load", release);
    img.addEventListener("error", release);
    img.src = url;
  } catch {
    img.dispatchEvent(new Event("error"));
  }
};
const lightBase="https://ozxwicvztlodsyddhcdz.supabase.co";
const lightPublishable="sb_publishable_HNLTvNRxSsJpXBzPMErdjA_z7LqGisS";
window.LightBot=(()=>{
  let pending,loaded=false,version=0;
  const bot={
    name:"小沐",bio:"MemOS · AI 助手，发送 /帮助 查看用法",avatar:"",
    apply(data){
      if(!data||typeof data!=="object")return;
      const changes=["name","bio","avatar"].filter(k=>typeof data[k]==="string"&&
        (k!=="name"||data[k].trim())&&bot[k]!==data[k]);
      if(!changes.length)return;
      ++version;
      for(const key of changes)bot[key]=data[key];
      window.dispatchEvent(new Event("lightbotchange"));
    },
    show(node,avatar=bot.avatar){
      node.textContent="✦";
      if(!avatar)return;
      const img=document.createElement("img");
      img.alt="";img.style.cssText="display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit";
      img.onerror=()=>{if(img.parentNode===node)node.textContent="✦"};
      node.replaceChildren(img);
      window.loadPortraitImage(img,avatar);
    },
    load(force=false){
      if(!force&&pending)return pending;
      if(!force&&loaded)return Promise.resolve(bot);
      const request=++version;
      const task=(async()=>{
        try{
          let data;
          if(window.Light?.api){
            const result=await Light.api.rpc("ch_bot_profile");
            if(result.error)return bot;
            data=result.data;
          }else{
            const res=await fetch(lightBase+"/rest/v1/rpc/ch_bot_profile",{
              method:"POST",headers:{apikey:lightPublishable,"Content-Type":"application/json"},body:"{}"
            });
            if(!res.ok)return bot;
            data=await res.json();
          }
          if(request===version&&typeof data?.name==="string"){
            loaded=true;
            bot.apply(data);
          }
        }catch{/* Keep the current identity if the public profile is unavailable. */}
        return bot;
      })();
      pending=task;
      task.finally(()=>{if(pending===task)pending=null});
      return task;
    }
  };
  return bot;
})();
if (window.supabase) window.Light=(()=>{
  const api = supabase.createClient(
    lightBase,
    lightPublishable,
    { auth: { storageKey: "light-chat-v1" } },
  );
function mailForm({div,el,btn,field},p,bind,reset,done){
 const f=el(p,"form","stack");
 const email=field(f,"邮箱地址","","email");
 email.autocomplete="email";email.placeholder="输入真实邮箱";
 const password=bind?field(f,"当前密码","","password"):null;
 if(password)password.autocomplete="current-password";
 const send=btn(f,"发送验证码",sendCode,"sub");
 const code=field(f,"邮箱验证码");
 code.autocomplete="one-time-code";code.inputMode="numeric";code.maxLength=8;code.placeholder="8 位数字";
 const next=reset?field(f,"新密码","","password"):null;
 if(next){next.autocomplete="new-password";next.placeholder="至少 8 位"}
 const hint=div(f,"hint",bind?"请使用自己能收信的邮箱。绑定后仍可用原账号登录。":"仅限已绑定的邮箱。");
 const submit=el(f,"button","solid",bind?"确认绑定":reset?"重置密码并登录":"登录");
 let sent="",busy=false,verified=false;
 const addr=()=>email.value.trim().toLowerCase();
 function report(e){
   hint.textContent=e.code==="over_email_send_rate_limit"?"项目发信额度暂时用完，请稍后重试":e.status===429?(/(\d+) seconds?/i.test(e.message)?"请等 "+e.message.match(/(\d+) seconds?/i)[1]+" 秒后重试":"请求受到限制，请稍后再试"):e.code==="otp_expired"?"验证码错误或已过期":e.code==="invalid_credentials"?"当前密码错误":e.code==="weak_password"?"密码强度不足，请重新设置":e.local||"操作失败，请核对邮箱和验证码后重试";
 }
 function invalid(local){throw {local}}
 async function sendCode(){
   if(busy||send.disabled)return;
   busy=true;send.disabled=true;submit.disabled=true;
   try{
    const target=addr();
    if(!target||!email.checkValidity()||target.endsWith(".invalid"))invalid("请填写有效邮箱");
    hint.textContent="正在发送…";
    if(bind){
     if(!password.value)invalid("请填写当前密码");
     const {data:{user},error}=await api.auth.getUser();if(error)throw error;
     const {error:bad}=await api.auth.signInWithPassword({email:user.email,password:password.value});
     if(bad)throw bad;
     password.value="";
    }
    const {error}=bind?await api.auth.updateUser({email:target}):reset?await api.auth.resetPasswordForEmail(target):await api.auth.signInWithOtp({email:target,options:{shouldCreateUser:false}});
    if(error)throw error;
    sent=target;hint.textContent="请查收验证码，也可以检查垃圾邮件。";code.focus();
    let seconds=30;send.textContent="30 秒后重发";
    const timer=setInterval(()=>{if(!send.isConnected||!--seconds){clearInterval(timer);send.disabled=false;send.textContent="重新发送"}else send.textContent=seconds+" 秒后重发"},1000);
   }catch(e){report(e);send.disabled=false}finally{busy=false;submit.disabled=false}
 }
 f.onsubmit=async e=>{
  e.preventDefault();if(busy)return;busy=true;submit.disabled=true;
  try{
   if(!sent||sent!==addr())invalid("请先向当前邮箱发送验证码");
   if(reset&&(next.value.length<8||new TextEncoder().encode(next.value).length>72))invalid("新密码至少 8 位，最多 72 字节");
   if(!verified){
    if(!/^\d{8}$/.test(code.value.trim()))invalid("请输入 8 位验证码");
    const {data,error}=await api.auth.verifyOtp({email:sent,token:code.value.trim(),type:bind?"email_change":reset?"recovery":"email"});
    if(error)throw error;
    if(!data.user||data.user.email?.toLowerCase()!==sent)invalid("邮箱验证尚未完成");
    verified=data.user;
    email.disabled=code.disabled=true;send.hidden=true;
   }
   if(reset){const {error}=await api.auth.updateUser({password:next.value});if(error)throw error}
   await done(verified);
  }catch(e){report(e)}finally{busy=false;submit.disabled=false}
 };
}


return {api,mailForm,login({$,app,div,btn,el,field,invite,get,start,recovery,explain}){
  function login(type = "游客") {
    const p = $("login");
    p.replaceChildren();
    $("welcome").hidden = false;
    app.hidden = true;
    div(
      p,
      "hint",
      invite()
        ? "你收到了一份群聊邀请，登录后即可加入。"
        : "与好友分享消息、文件和此刻的想法。",
    );
    const row = div(p, "flex");
    for (const t of ["游客", "登录", "注册"])
      btn(row, t, () => login(t), "grow " + (type === t ? "on" : ""));
    if(type==="验证码登录"||type==="找回密码"){
      el(p,"h3","",type);
      mailForm({div,el,btn,field},p,false,type==="找回密码",async u=>{try{await start(u)}catch{recovery()}});
      btn(p,"返回账号登录",()=>login("登录"),"sub");
      return;
    }
    const f = el(p, "form", "stack"),
      guest = type === "游客";
    const name = type !== "登录" ? field(f, "昵称") : null;
    if (name) {
      name.maxLength = 30;
      name.required = true;
    }
    const signup = type === "注册";
    const account = guest ? null : field(f, "账号"),
      pass = guest ? null : field(f, "密码", "", "password"),
      confirm = signup ? field(f, "确认密码", "", "password") : null;
    if (name) name.autocomplete = "nickname";
    if (account) {
      account.autocomplete = "username";
      account.autocapitalize = "none";
      account.spellcheck = false;
      account.placeholder = "3–24 位字母、数字或下划线";
      pass.autocomplete = signup ? "new-password" : "current-password";
      if (signup) {
        pass.placeholder = "至少 8 位";
        confirm.autocomplete = "new-password";
      }
    }
    f.noValidate = true;
    const err = div(f, "err");
    err.hidden = true;
    err.setAttribute("role", "alert");
    const go = el(
      f,
      "button",
      "solid",
      guest ? "进入聊天室" : signup ? "注册并进入" : "登录",
    );
    div(
      p,
      "hint",
      guest
        ? "游客只在当前浏览器有效，默认连续 24 小时未发言将注销，仅可参与临时私聊和临时群。"
        : "可在「我的资料」绑定邮箱，用于验证码登录和找回密码。",
    );
    if(!guest){
      const links=div(p,"flex");
      btn(links,"验证码登录",()=>login("验证码登录"),"grow sub");
      btn(links,"忘记密码",()=>login("找回密码"),"grow sub");
    }
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (go.disabled) return;
      const normal = go.textContent;
      go.disabled = true;
      go.textContent = "正在连接…";
      err.hidden = true;
      row.querySelectorAll("button").forEach((b) => (b.disabled = true));
      let created = false;
      try {
        const nick = name?.value.trim(),
          username = account?.value.trim().toLowerCase();
        if (name && !nick) throw Error("请填写昵称");
        if (!guest && !/^[a-z0-9_]{3,24}$/.test(username))
          throw Error("账号请用 3–24 位英文字母、数字或下划线");
        if (!guest && !pass.value) throw Error("请填写密码");
        if (signup) {
          if (
            pass.value.length < 8 ||
            new TextEncoder().encode(pass.value).length > 72
          )
            throw Error("密码至少 8 位，最长 72 字节");
          if (pass.value !== confirm.value) throw Error("两次输入的密码不一致");
          const { error } = await api.functions.invoke("ch-register", {
            body: { username, password: pass.value, nick },
          });
          if (error) {
            const status = error.context?.status;
            throw Error(
              {
                409: "账号已被注册，请更换账号或直接登录",
                429: "注册过于频繁，请稍后再试",
                422: "注册未通过，请尝试其他账号或密码",
              }[status] || "注册服务暂不可用，请稍后重试",
            );
          }
          created = true;
        }
        const data = await get(
          guest
            ? api.auth.signInAnonymously({ options: { data: { nick } } })
            : (async()=>{
               const {data,error}=await api.functions.invoke("ch-alias-login",{body:{username,password:pass.value}});
               if(error)return api.auth.signInWithPassword({email:username+"@users.chat.invalid",password:pass.value});
               return api.auth.setSession(data);
              })(),
        );
        if (pass) pass.value = "";
        if (confirm) confirm.value = "";
        try{await start(data.user)}catch{recovery()}
      } catch (e) {
        err.hidden = false;
        err.textContent = created
          ? "账号已创建，请切换到登录后重试"
          : explain(e);
      } finally {
        go.disabled = false;
        go.textContent = normal;
        row.querySelectorAll("button").forEach((b) => (b.disabled = false));
      }
    };
  }
return login;}};
})();
// The same access check applies to drafts, community images and chat card previews.
if (window.Light) Light.askPhoto=(()=>{
  const active=new Map();
  async function display(img) {
    const state=active.get(img);
    if(!state||state.started||!img.isConnected)return;
    state.started=true;
    observer?.unobserve(img);
    try{
      const {data,error}=await Light.api.storage.from("light-ask").download(state.path);
      if(error||!(data instanceof Blob))throw Error("photo");
      if(active.get(img)!==state||!img.isConnected)return;
      state.url=URL.createObjectURL(data);
      img.src=state.url;
    }catch{
      if(active.get(img)===state){
        img.alt="配图不可用";
        img.dispatchEvent(new Event("error"));
      }
    }
  }
  const observer=window.IntersectionObserver?new IntersectionObserver(items=>{
    for(const item of items)if(item.isIntersecting)display(item.target);
  },{rootMargin:"450px"}):null;
  function release(img){
    const prev=active.get(img);
    if(prev?.url)URL.revokeObjectURL(prev.url);
    observer?.unobserve(img);active.delete(img);
  }
  const cleanup=new MutationObserver(records=>{
    if(!records.some(r=>r.removedNodes.length))return;
    for(const img of active.keys())if(!img.isConnected)release(img);
    if(!active.size)cleanup.disconnect();
  });
  return (img,path)=>{
    release(img);
    active.set(img,{path});
    cleanup.observe(document.documentElement,{childList:true,subtree:true});
    if(observer)observer.observe(img);else queueMicrotask(()=>display(img));
  };
})();


// The static host accepts scripts and styles but no image files.
(() => {
  const skyline = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1200 204\" preserveAspectRatio=\"xMidYMid slice\">\n<defs>\n <linearGradient id=\"sky\" x2=\".1\" y2=\"1\"><stop stop-color=\"#83bbf6\"/><stop offset=\".67\" stop-color=\"#c9e6ff\"/><stop offset=\"1\" stop-color=\"#ffeed7\"/></linearGradient>\n <linearGradient id=\"water\" x2=\".2\" y2=\"1\"><stop stop-color=\"#abdcf4\"/><stop offset=\"1\" stop-color=\"#60acdf\"/></linearGradient>\n <linearGradient id=\"light\"><stop stop-color=\"white\" stop-opacity=\"0\"/><stop offset=\".5\" stop-color=\"#fff9db\"/><stop offset=\"1\" stop-color=\"white\" stop-opacity=\"0\"/></linearGradient>\n <g id=\"pine\"><path d=\"M0 0l-3 11h1l-4 8h2l-5 10H9L4 19h2l-4-8h1z\"/></g>\n <g id=\"grove\"><use href=\"#pine\" x=\"2\" y=\"16\"/><use href=\"#pine\" x=\"13\" y=\"13\"/><use href=\"#pine\" x=\"35\" y=\"7\"/><use href=\"#pine\" x=\"54\"/><use href=\"#pine\" x=\"44\" y=\"11\"/><use href=\"#pine\" x=\"26\" y=\"15\"/><use href=\"#pine\" x=\"68\" y=\"12\"/><use href=\"#pine\" x=\"60\" y=\"4\"/></g>\n</defs>\n<path fill=\"url(#sky)\" d=\"M0 0h1200v204H0z\"/>\n<circle cx=\"864\" cy=\"100\" r=\"61\" fill=\"#fffcea\" opacity=\".16\"/><circle cx=\"864\" cy=\"100\" r=\"43\" fill=\"#fffcea\" opacity=\".25\"/><circle cx=\"864\" cy=\"100\" r=\"33\" fill=\"#fff9e4\"/>\n<g fill=\"#fff\" opacity=\".55\"><path d=\"M0 76q38-4 70-17 30-10 43 6 26-5 33 3l81 8zm289 14q20-4 27-10 17-7 23 2 11-4 22 5l47 3zM1000 43l73-9q24-15 43-7 41-25 84-13v26z\"/><path d=\"M565 63l61-6q32-13 45 0 39-1 63 6zM751 114l57-4q13-9 29 0l32 4z\"/></g>\n<path fill=\"#97c3e7\" d=\"M0 87l91 27 70-14 30 5 44 17 64-13 35-1 24-8 39 15 39-7 44-28 20 3 39 21 20 2 43 23 44-10 54 9 40-8 33 4 31 10 74-9 44-19 19-1 50-26 20 6 22 20 56-35 71 28v84H0z\"/>\n<path fill=\"#76afd9\" d=\"M0 61l75 20 21 17 81 15 101 32 74-17 64-5 23-8 83 18 67-2 90 19h217l51-32 48-8 40-19 21 4 37-18 24-2 52-27 91 16v106H0z\"/>\n<path fill=\"#5498c7\" d=\"M0 82l84 33 103 6 81 28 46-1 100-14 63 3 105 15 46 5 52 10 162-11 81-7 68-18 69-4 62-37 78-26v116H0z\"/>\n<path fill=\"url(#water)\" d=\"M0 154h1200v50H0z\"/>\n<ellipse cx=\"851\" cy=\"157\" rx=\"179\" ry=\"3\" fill=\"url(#light)\"/>\n<path d=\"M795 161h119m-127 4h78m-45 3h79m-60 6h45m-60 1h8m-34 9h62m-47 6h77m-185-16h51m-62 2h19m-139 13h101\" fill=\"none\" stroke=\"#e5f7ff\" opacity=\".85\" stroke-width=\"1.4\" stroke-linecap=\"round\"/>\n<path fill=\"#377fb1\" d=\"M0 103l54 11 51 15 101 13 99 19 91-3 32-8 32-1 29 4 46 7 120 9-280 5L0 187zM1200 93l-58 8-89 34-58 11-42 12-53 7 226 3 74-16z\"/>\n<g fill=\"#377fb1\"><use href=\"#grove\" transform=\"translate(1017 130) scale(.42)\"/><use href=\"#grove\" transform=\"translate(1055 111) scale(.6)\"/><use href=\"#grove\" transform=\"translate(405 136) scale(.5)\"/></g>\n<path fill=\"#226192\" d=\"M0 112l68 8 67 18 136 31 81 5 127 7 86 17 57 6H0zm1200 13l-83 12-53 17-39 20-77 19-66 11h318z\"/>\n<g fill=\"#226192\"><use href=\"#grove\" transform=\"translate(58 95) scale(1.1)\"/><use href=\"#grove\" transform=\"translate(145 126) scale(.7)\"/><use href=\"#grove\" transform=\"translate(1100 94) scale(1.35)\"/><use href=\"#grove\" transform=\"translate(1050 137) scale(.65)\"/></g>\n<path fill=\"#164877\" d=\"M0 149l84 15 81 29 109 11H0zm1200 1l-110 34-72 20h182z\"/>\n<g fill=\"#164877\"><use href=\"#grove\" transform=\"translate(-20 74) scale(2.55)\"/><use href=\"#grove\" transform=\"translate(1100 95) scale(2.65)\"/></g>\n<path d=\"M485 162C514 109 615 85 669 105s-17 47-21 18 85-63 131-69\" fill=\"none\" stroke=\"white\" stroke-width=\"2\" stroke-dasharray=\"5 7\" stroke-linecap=\"round\"/>\n<g transform=\"translate(770 38) rotate(-12)\"><path d=\"M0 1h64L30 20z\" fill=\"white\"/><path d=\"M18 12l46-11-41 24z\" fill=\"#618de1\"/><path d=\"M18 12l46-11L23 18v7z\" fill=\"#356ac9\"/><path d=\"M23 18L64 1 40 33z\" fill=\"#f3fcff\"/></g>\n<path d=\"M901 51q6-2 10 4 0-6 7-8m11 18q4-2 7 2 1-5 5-6M245 92q5-2 9 3 2-5 8-5\" fill=\"none\" stroke=\"#447eb3\" stroke-linecap=\"round\" stroke-width=\"1.6\"/>\n</svg>\n";
  const src = URL.createObjectURL(new Blob([skyline], {type: 'image/svg+xml'}));
  document.documentElement.style.setProperty('--skyline', 'url("' + src + '")');
})();
