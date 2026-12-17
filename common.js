"use strict";
window.loadPortraitImage = function(img, src) {
  try {
    const match = /^data:image\/(webp|png|jpeg);base64,/i.exec(src);
    if (!match || src.length > 65536) throw Error("Invalid portrait");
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
if (window.supabase) window.Light=(()=>{
  const api = supabase.createClient(
    "https://ozxwicvztlodsyddhcdz.supabase.co",
    "sb_publishable_HNLTvNRxSsJpXBzPMErdjA_z7LqGisS",
    { auth: { storageKey: "light-chat-v1" } },
  );
return {api,login({$,app,div,btn,el,field,invite,get,start,recovery,explain}){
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
        : "账号不区分大小写，无需邮箱。请妥善保存密码，暂不支持自助找回。",
    );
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
            : api.auth.signInWithPassword({
                email: username + "@users.chat.invalid",
                password: pass.value,
              }),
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