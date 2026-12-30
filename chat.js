
      (() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    modal = $("modal"),
    app = $("app"),
    stream = $("stream"),
    draft = $("draft");
  const api=Light.api;
  const icons = {gear:"M9 3l.6-1h4.8l.6 2 2 .9 2-.7 2.4 4.1-1.6 1.5v4.4l1.6 1.5-2.4 4.1-2-.7-2 .9-.6 2H9.6L9 20l-2-.9-2 .7-2.4-4.1 1.6-1.5V9.8L2.6 8.3 5 4.2l2 .7 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",edit:"M4 16L16 4l4 4L8 20H4zM13 7l4 4",undo:"M9 4L3 10l6 6M3 10h12a5 5 0 0 1 0 10h-3",bell:"M4 17h16l-2-4V9a6 6 0 00-12 0v4zM10 20h4",
    download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    transfer: "M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7ZM7 14h10m-3-3 3 3-3 3",
    cross: "M5 5l14 14M19 5L5 19",
    plus: "M5 12h14M12 5v14",
    minus: "M5 12h14",
    fit: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M7 9h10v6H7z",
    rotate: "M4 9a9 9 0 1 1 1 9M4 3v6h6",
    copy: "M8 8h12v13H8zM4 16V3h11",
    reply: "M10 4L2 11l8 7v-4c6 0 9 2 12 6 0-8-4-12-12-12z",
    logo: "M3 5l18-2-6 18-4-7-8-2 18-9M11 14l10-11",
    send: "M3 3l18 9-18 9 3-9-3-9M6 12h15",
    search: "M17 17l5 5M19 10a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
    users:
      "M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4a4 4 0 0 1 0 7m1 3q5 0 4 7",
    more: "M5 12h.5M12 12h.5M19 12h.5",
    back: "M15 5l-7 7 7 7",
    chat: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M7 10h10M7 14h6",
    star: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
    moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
    clip: "M20 11L11 20a6 6 0 0 1-8-8l10-10a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3l9-9",
    face: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 10v1m8-1v1m-8 4q4 4 8 0",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
    code: "M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
    mic: "M9 6a3 3 0 1 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4M8 22h8",
    timer: "M6 2h12M6 22h12M7 2v5l10 10v5M17 2v5L7 17v5",
    pin: "M8 3h8l-1 7 4 5H5l4-5zM12 15v7",
  };
  function icon(k) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
      (k === "more" ? 3.5 : 1.8) +
      '"><path d="' +
      icons[k] +
      '"/></svg>'
    );
  }
  document
    .querySelectorAll("[data-i]")
    .forEach((e) => (e.innerHTML = icon(e.dataset.i)));
  document.querySelector(".mark").innerHTML = icon("logo");
  function el(p, tag, cls = "", txt = "") {
    let a = document.createElement(tag);
    a.className = cls;
    a.textContent = txt;
    p.append(a);
    return a;
  }
  const div = (p, c, t) => el(p, "div", c, t);
  let timer;
  function toast(t) {
    const a = $("toast");
    (modal.open ? modal : document.body).append(a);
    a.textContent = t;
    a.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (a.hidden = true), 3400);
  }
  const explain = (e) =>
    ({
      "Invalid login credentials": "账号或密码不正确",
      "Email not confirmed": "该账号尚未激活",
      "private unavailable":"当前无法与该用户私聊",
      "temporary only":"游客只能加入临时群",
      "unknown person":"无法添加，请核对完整编号或黑名单",
      "cannot send": "当前无法发言，请检查群权限",
      removed: "你已被移出此群",
      "query returned no rows": "邀请码无效或已过期",
      "Failed to fetch": "网络连接失败，请重试",
    })[e.message] ||
    e.message ||
    "操作失败";
  async function run(fn) {
    try {
      return await fn();
    } catch (e) {
      toast(explain(e));
    }
  }
  function btn(p, t, fn, c = "", i = "") {
    let a = el(p, "button", c, t);
    a.type = "button";
    if (i) a.insertAdjacentHTML("afterbegin", icon(i));
    a.onclick = () => run(fn);
    return a;
  }
  function tool(p, k, t, fn) {
    let a = btn(p, "", fn, "mini", k);
    a.title = t;
    a.setAttribute("aria-label", t);
    return a;
  }
  function close() {
    endView?.();
    document.body.append($("toast"));
    modal.close();
  }
  function pop(title, wide = false) {
    close();
    modal.dataset.explicitClose=String(["我的资料","绑定邮箱","更换邮箱"].includes(title));
    modal.className = wide ? "lightbox" : "";
    modal.replaceChildren();
    let h = div(modal, "flex head");
    el(h, "h2", "grow cut", title);
    btn(h, "×", close);
    let d = div(modal, "stack");
    modal.showModal();
    return d;
  }
  modal.oncancel = (e) => {
    e.preventDefault();
    if(modal.dataset.explicitClose!=="true")close();
  };
  modal.onclick = (e) => {
    if(modal.dataset.explicitClose==="true")return;
    const b = modal.getBoundingClientRect();
    if (
      e.target === modal &&
      (e.clientX < b.left ||
        e.clientX > b.right ||
        e.clientY < b.top ||
        e.clientY > b.bottom)
    )
      close();
  };
  function field(p, name, v = "", type = "text") {
    const l = el(p, "label", "", name),
      i = el(l, type === "area" ? "textarea" : "input");
    if (type !== "area") i.type = type;
    i.value = v;
    return i;
  }
  function ask(title, desc, fn, label = "确定", danger = false) {
    const p = pop(title);
    div(p, "", desc);
    btn(
      p,
      label,
      async () => {
        close();
        await fn();
      },
      danger ? "sub danger" : "solid",
    );
  }
  function promptBox(title, v, fn, area = false) {
    const p = pop(title),
      f = el(p, "form", "stack"),
      i = field(f, "", v, area ? "area" : "text");
    i.focus();
    i.select();
    el(f, "button", "solid", "确定");
    f.onsubmit = (e) => {
      e.preventDefault();
      run(async () => {
        await fn(i.value.trim());
        if (f.isConnected) close();
      });
    };
  }
  async function get(req) {
    const { data, error } = await req;
    if (error) throw error;
    return data;
  }
  const table = (n) => api.from("ch_" + n),
    rpc = (op, args = {}) => get(api.rpc("ch_action", { op, ...args }));
  let me,
    room,
    rooms = [],
    members = [],
    people = {},
    feed = {},
    posts = [],
    reacts = [],
    online = new Set(),
    live,
    channel,
    tab = "消息",
    mode = "消息",
    ready = false,
    version = 0,
    revision = 0,
    more = false,
    typingTimer,
    editing,
    reply,
    file,
    ttl,
    schedule,
    recording,
    busy = false;
  let personal={contacts:[],blocked:[],completed:[],speaker:false}, blockList=false;
  const completed=id=>personal.completed.includes(id);
  const blocked=id=>personal.blocked.includes(id);
  const social=(action="state",target_id=null,code="")=>get(api.rpc("ch_social",{action,target_id,code}));
  function canAnnounce(id){
    return id===hall?personal.speaker:rooms.find(r=>r.id===id)?.kind!=="dm"||!blocked(other(id));
  }
  async function relationship(action,id=null,code=""){
    const state=await social(action,id,code);
    close();
    await sync();
    if(action==="add"){blockList=false;sidebar();toast("已添加 "+nick(state.id))}
    if(action==="remove")toast("已移除联系人");
    if(action==="block"||action==="unblock"){
      toast(action==="block"?"已加入黑名单":"已解除拉黑");
      if(current()?.kind==="dm"&&other(room)===id){
        if(action==="block")await channel?.untrack();
        else if(channel?.state==="joined")await channel.track({active:true});
      }
    }
  }
  function addByHandle(){
    const p=pop("添加联系人"), form=el(p,"form","stack");
    const code=field(form,"完整个人编号（可带 #）");
    code.autocomplete="off"; code.placeholder="#xxxxxxxxxx";
    div(form,"muted","只添加到你的联系人。对方不会收到通知。");
    const submit=el(form,"button","solid","添加联系人");
    form.onsubmit=e=>{
      e.preventDefault();
      const value=code.value.trim().replace(/^#/,"").trim();
      if(!value)return toast("请填写完整个人编号");
      submit.disabled=true;
      run(()=>relationship("add",null,value)).finally(()=>submit.disabled=false);
    };
    code.focus();
  }
  async function roomAction(r,op){
    if((busy||recording)&&room===r.id)return toast("请先完成当前操作");
    if(op==="pin"||op==="quiet")await rpc(op,{r:r.id});
    else await social(op,r.id);
    close();
    await sync();
    if(op==="complete"||op==="restore"){
      toast(op==="complete"?"已移至已完成，新消息不会自动恢复":"已恢复到消息");
      if(room===r.id&&op==="complete")await hideCompleted();
    }
  }
  async function hideCompleted(){
    if(!room||!completed(room)||mode==="已完成"||busy||recording)return;
    const next=rooms.find(r=>!completed(r.id)&&mine(r.id)&&!feed[r.id]?.unread);
    const mobile=matchMedia("(max-width:760px)").matches;
    if(mobile)app.classList.remove("inside");
    if(next)return openRoom(next.id,false);
    app.classList.add("noRoom");
    if(channel){api.removeChannel(channel);channel=null}
    online.clear();
  }
  function roomMenu(r){
    const p=pop(title(r)),m=mine(r.id);
    btn(p,m.pinned?"取消置顶":"置顶会话",()=>roomAction(r,"pin"),"sub","pin");
    if(!isTransfer(r)){
      btn(p,m.quiet?"恢复未读提醒":"消息免打扰",()=>roomAction(r,"quiet"),"sub");
      btn(p,"标记已读",()=>roomAction(r,"read"),"sub");
    }
    btn(p,"会话设置",()=>settings(r),"sub");
    btn(p,completed(r.id)?"恢复到消息":"移至已完成",()=>roomAction(r,completed(r.id)?"restore":"complete"),"solid");
  }
  function bindRoomMenu(a,r){
    let timer,origin,suppress=false;
    const cancel=()=>clearTimeout(timer);
    const show=()=>{cancel();if(!modal.open){suppress=true;roomMenu(r)}};
    a.oncontextmenu=e=>{e.preventDefault();show()};
    a.onpointerdown=e=>{
      suppress=false;cancel();
      if(e.pointerType==="mouse")return;
      origin=[e.clientX,e.clientY];timer=setTimeout(show,520);
    };
    a.onpointermove=e=>{if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>10)cancel()};
    a.onpointercancel=a.onpointerup=a.onpointerleave=cancel;
    a.addEventListener("click",e=>{if(suppress){suppress=false;e.stopImmediatePropagation();e.preventDefault()}},true);
  }

  const botId = "00000000-0000-4000-8000-00000000b07a";
  const transferName = "文件传输助手";
  const isTransfer = r => r?.kind === "dm" && !!me && r.pair === "self:" + me.id;
  let creatingTransfer;
  function transferRoom() {
    if (!me || me.is_anonymous) throw Error("请先登录正式账号");
    const saved = rooms.find(isTransfer);
    if (saved) return saved.id;
    if (!creatingTransfer) creatingTransfer = rpc("self").finally(()=>{creatingTransfer=null});
    return creatingTransfer;
  }
  function transferFace(parent) {
    const face=el(parent,"span","av transferFace");
    face.innerHTML=icon("transfer");
    return face;
  }
  function transferEntry(parent, cls) {
    const a=btn(parent,"",()=>enter(transferRoom()),cls);
    transferFace(a);
    const info=el(a,"span","grow");
    el(info,"b","",transferName);
    el(info,"small","preview cut","给自己发送消息和文件");
  }
  // Update only dedicated labels. A live rename must leave message bodies and form fields alone.
  const botLabels = new WeakMap();
  function botText(node, label) {
    node.dataset.chatBotLabel = "";
    botLabels.set(node, label);
    node.textContent = label(LightBot.name);
    return node;
  }
  function botMatches(term) {
    return (LightBot.name + " 小沐 memos ai #" + (people[botId]?.handle || "")).toLowerCase().includes(term);
  }
  const hall = "00000000-0000-4000-8000-000000000001",
    nick = (id) => id === botId ? LightBot.name : people[id]?.nick || "已注销用户",
    current = () => rooms.find((x) => x.id === room),
    group = (id) => members.filter(m=>m.room===id && (id!==hall || m.person!==me.id || personal.speaker)),
    mine = id=>members.find(m=>m.room===id&&m.person===me.id),
    other = (id) => group(id).find((m) => m.person !== me.id)?.person,
    title = (r) => isTransfer(r) ? transferName : r.kind === "dm" ? nick(other(r.id)) : r.title;
  function roomTitle(node, r) {
    if (r.kind === "dm" && other(r.id) === botId) botText(node, name => name);
    else node.textContent = title(r);
  }
  const store = (key) => "ch:" + me.id + ":" + key,
    starred = () => JSON.parse(localStorage[store("stars")] || "[]");
  const date = (t) =>
      new Date(t).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    clock = (t) =>
      new Date(t).toDateString() === new Date().toDateString()
        ? date(t).slice(-5)
        : date(t).slice(0, 5);
  function av(p, id, name = nick(id), kind = "person") {
    let a = el(
      p,
      "span",
      "av " + (kind === "person" ? (online.has(id) ? "dot" : "") : "group"),
      Array.from(name)[0],
    );
    a.style.setProperty(
      "--h",
      kind === "hall"
        ? 218
        : [162, 202, 224, 255, 320, 15, 180][
            [...String(id)].reduce((s, t) => s + t.charCodeAt(), 0) % 7
          ],
    );
    if (kind !== "person")
      a.innerHTML = icon(kind === "hall" ? "chat" : "users");
    if(kind==="person")a.dataset.person=id;
    if (kind === "person" && id === botId) {
      LightBot.show(a);
    } else if (kind === "person" && people[id]?.avatar_rev) {
      const rev = people[id].avatar_rev;
      portrait(id).then((src) => {
        if (
          a.isConnected &&
          people[id]?.avatar_rev === rev &&
          !a.dataset.custom
        )
          showFace(a, src);
      });
    }
    return a;
  }
  function avatar(p, r) {
    if(isTransfer(r))return transferFace(p);
    return r.kind === "dm" ? av(p, other(r.id)) : av(p, r.id, r.title, r.kind);
  }
  function toggle() {
    document.body.classList.toggle("dark");
    localStorage.chTheme = document.body.classList.contains("dark")
      ? "dark"
      : "light";
  }
  document.body.classList.toggle("dark", localStorage.chTheme === "dark");
  const invite = () => new URLSearchParams(location.search).get("join");
  const login=Light.login({$,app,div,btn,el,field,invite,get,start,recovery,explain});
  async function start(user) {
    me = user;
    refreshLimit(true);
    await rpc("init", {
      arg: String(user.user_metadata?.nick || "").slice(0, 30),
    });
    guestSeen();
    let id = localStorage[store("room")],
      invited = false;
    if (invite())
      try {
        id = await rpc("join", { arg: invite() });
        invited = true;
        history.replaceState({}, "", location.pathname);
      } catch (e) {
        toast(explain(e));
      }
    await sync();
    $("welcome").hidden = true;
    app.hidden = false;
    nav();
    const initial=mine(id)&&!completed(id)?id:rooms.find(r=>!completed(r.id))?.id;
    if(initial)await openRoom(initial,invited);
    else {room=hall;app.classList.add("noRoom");sidebar()}
    Light.listen();
    Light.resume?.();
    roomPages.route();
    live = api.channel("updates:" + me.id);
    for (const name of ["posts", "members", "people", "rooms", "personal"])
      live.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ch_" + name },
        (e) => {
          if (
            name === "members" &&
            e.eventType === "UPDATE" &&
            e.new.person === me.id &&
            mine(e.new.room)?.seen === e.new.seen &&
            mine(e.new.room)?.muted === e.new.muted &&
            mine(e.new.room)?.quiet === e.new.quiet &&
            mine(e.new.room)?.pinned === e.new.pinned
          )
            return;
          if (
            name==="rooms" && e.new?.id===room && e.eventType==="UPDATE") botState(room).catch(()=>{});
          if (name === "posts" &&
            e.new.room === room &&
            e.eventType === "INSERT" &&
            e.new.sender !== me.id &&
            !completed(room) && !mine(room)?.quiet &&
            document.hidden
          )
            document.title = "[新消息] 轻聊";

          refresh(
            (name === "posts" && e.new.room === room) || e.eventType === "DELETE",
          );
        },
      );
    live.on("postgres_changes",{event:"*",schema:"public",table:"ch_ai_status"},e=>{if(e.new?.room===room)showProgress(e.new)});
 live.subscribe((s) => {
      ready = s === "SUBSCRIBED";
      header();
      if (ready) refresh(true);
    });
  }
  let botRevision,
    checkBotOnResume = false,
    applied = 0,
    refreshTimer,
    need = false;
  function refresh(load) {
    need = need || load;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(
      () =>
        run(async () => {
          const l = need;
          need = false;
          await sync();
          if (!mine(room)) return openRoom(hall, false);
          if(completed(room)&&mode!=="已完成"&&!busy&&!recording)return hideCompleted();
          if(app.classList.contains("noRoom"))return;
          if (l) await historyLoad();
          else paint();
        }),
      180,
    );
  }
  async function sync() {
    const v = ++version;
    const [rs, ms, ps, fs, prefs] = await Promise.all([
      get(table("rooms").select()),
      get(table("members").select()),
      get(table("people").select()),
      get(api.rpc("ch_feed")), social(),
    ]);
    if (v < applied) return;
    applied = v;
    const becameVisible=!personal.speaker&&prefs.speaker;
    personal=prefs;
    rooms = rs.filter(r=>!r.pair?.startsWith("self:") || (!me.is_anonymous && isTransfer(r)));
    for(const key of Object.keys(localStorage)){
      if(key.startsWith(store("draft"))&&!rs.some(r=>store("draft"+r.id)===key))localStorage.removeItem(key)
    }
    const oldStars=starred();const saved=oldStars.filter(x=>rs.some(r=>r.id===x.room));
    if(saved.length!==oldStars.length)localStorage[store("stars")]=JSON.stringify(saved);
    members = ms;
    const prior = people[me.id];
 for(const x of ps){const old=people[x.id]?.avatar_rev;if(old&&old!==x.avatar_rev)portraits.delete(old)}
    people = Object.fromEntries(ps.map((x) => [x.id, x]));
    // Realtime and visibility recovery both pass through sync, including after a missed event.
    const bot = people[botId];
    const nextRevision = JSON.stringify([bot?.nick, bot?.bio, bot?.avatar_rev]);
    const stale = !bot || bot.nick !== LightBot.name || (bot.bio || "") !== LightBot.bio ||
      Boolean(bot.avatar_rev) !== Boolean(LightBot.avatar);
    if ((botRevision !== undefined && botRevision !== nextRevision) || (checkBotOnResume && stale))
      LightBot.load(true).catch(()=>{});
    botRevision = nextRevision;
    checkBotOnResume = false;
    if (
      prior &&
      (prior.avatar_rev !== people[me.id]?.avatar_rev ||
        prior.nick !== people[me.id]?.nick)
    )
      nav();
    feed = Object.fromEntries(fs.map((x) => [x.rid, x]));
    const transfer=rooms.find(isTransfer);
    if(transfer && feed[transfer.id])feed[transfer.id].unread=0;
    roomPages.guard();
    if(becameVisible&&room===hall&&channel) {
      const old=channel;
      channel=null;
      api.removeChannel(old).then(()=>{if(room===hall&&!channel&&!app.classList.contains("noRoom"))subscribeRoom(hall)});
    }
    sidebar();
    header();
  }
  function railOpen(v){
 app.classList.toggle("railOpen",v);$("openRail").setAttribute("aria-expanded",String(v));
 if(v)$("rail").querySelector("button")?.focus()
}
$("openRail").onclick=()=>railOpen(true);
$("railShade").onclick=()=>railOpen(false);
$("rail").addEventListener("click",e=>{if(e.target.closest("button"))railOpen(false)},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&app.classList.contains("railOpen")){railOpen(false);$("openRail").focus()}});
const split=$("split"),railMobile=matchMedia("(max-width: 760px)");
let dragging=null;
function resizeList(w,persist=false){
 if(railMobile.matches)return;
 const max=Math.min(560,innerWidth-485);
 if(w)app.style.setProperty("--listWidth",Math.round(Math.max(250,Math.min(max,w)))+"px");
 else app.style.removeProperty("--listWidth");
 split.setAttribute("aria-valuemin",250);split.setAttribute("aria-valuemax",max);
 split.setAttribute("aria-valuenow",split.parentElement.offsetWidth||Math.min(max,Math.max(250,Math.round(innerWidth*.23))));
 if(persist){if(w)localStorage.chListWidth=split.parentElement.offsetWidth;else localStorage.removeItem("chListWidth")}
}
resizeList(Number(localStorage.chListWidth));
window.addEventListener("resize",()=>{if(!railMobile.matches)railOpen(false);if(dragging===null)resizeList(Number(localStorage.chListWidth))});
split.onpointerdown=e=>{if(e.button||!e.isPrimary)return;e.preventDefault();dragging=e.pointerId;split.setPointerCapture(e.pointerId);app.classList.add("resizing")};
split.onpointermove=e=>{if(e.pointerId===dragging)resizeList(e.clientX-split.parentElement.getBoundingClientRect().left)};
split.onlostpointercapture=()=>{dragging=null;app.classList.remove("resizing");resizeList(split.parentElement.offsetWidth,true)};
split.ondblclick=()=>resizeList(0,true);
split.onkeydown=e=>{if(["ArrowLeft","ArrowRight","Home"].includes(e.key)){e.preventDefault();resizeList(e.key==="Home"?0:split.parentElement.offsetWidth+(e.key==="ArrowLeft"?-16:16),true)}};
function nav() {
    const p = $("rail");
    p.replaceChildren();
    div(p, "mark").innerHTML = icon("logo");
    for (const [t, i] of [
      ["消息", "chat"],
      ["联系人", "users"],
      ["收藏", "star"],
    ])
      btn(
        p,
        t,
        () => {
          tab = t;blockList=false;
          mode = "消息";
          $("query").value = "";
          $("query").placeholder =
            tab === "联系人"
              ? "搜索昵称或个人编号"
              : tab === "收藏"
                ? "搜索收藏"
                : "搜索会话";
          nav();
          sidebar();
        },
        tab === t ? "on" : "",
        i,
      );
    const phone=$("phoneTabs");phone.replaceChildren();
    for(const t of ["消息","轻问","联系人","我的"]){
      btn(phone,t,()=>{if(t==="我的")return profile();if(t==="轻问"){location.hash="ask";return}
        tab=t;mode="消息";blockList=false;$("query").value="";nav();sidebar()
      },tab===t?"on":"")
    }
    btn(p,"轻问",()=>location.hash="ask","","search");
    if(!me.is_anonymous)btn(p,"通知",()=>location.hash="notifications","","bell").id="askBell";
    Light.badge?.();
    div(p, "grow");
    btn(p, "外观", toggle, "", "moon");
    btn(p,"设置",()=>{railOpen(false);location.hash="settings"},"","gear");
    let a = btn(p, "", profile);
    a.title = "我的主页";a.setAttribute("aria-label",a.title);
    av(a, me.id);
  }
  function sidebar() {
    const p = $("list"),
      tabs = $("tabs"),
      q = $("query").value.toLowerCase().trim();
    p.replaceChildren();
    tabs.replaceChildren();
    $("heading").textContent = tab;
    const unread = rooms.reduce(
      (s, r) => s + (completed(r.id)||mine(r.id)?.quiet ? 0 : Number(feed[r.id]?.unread || 0)),
      0,
    );
    const entry = $("rail").querySelector("button");
    if (entry) {
      entry.querySelector(".badge")?.remove();
      if (unread) el(entry, "span", "badge", unread > 99 ? "99+" : unread);
    }
    if (!location.hash.startsWith("#room/assistant/"))
      document.title = (unread ? "(" + unread + ") " : "") + "轻聊";
    if (tab === "消息") {
      for (const t of ["消息", "未读", "群聊", "私聊", "已完成"])
        btn(
          tabs,
          t,
          () => {
            mode = t;
            sidebar();
            return hideCompleted();
          },
          (mode===t?"on ":"")+(t==="已完成"&&rooms.some(r=>completed(r.id)&&feed[r.id]?.unread)?"hasDone":"") ,
        );
      const order = (r) =>
        Number(!!mine(r.id)?.pinned) * 1e14 +
        Date.parse(feed[r.id]?.latest || r.created);
      for (const r of [...rooms].sort((a, b) => order(b) - order(a))) {
        let m = mine(r.id),
          f = feed[r.id] || {},
          label = title(r);
        if (
          !m ||
          completed(r.id)!==(mode==="已完成") ||
          !label.toLowerCase().includes(q) ||
          (mode === "群聊" && r.kind === "dm") ||
          (mode === "私聊" && r.kind !== "dm") ||
          (mode === "未读" && !f.unread)
        )
          continue;
        const a = btn(
          p,
          "",
          () => openRoom(r.id),
          "item " + (room === r.id ? "active" : ""),
        );
        avatar(a, r);
        let body = div(a, "grow"),
          h = div(body, "flex");
        el(h, "b", "cut grow", (r.expires?"⏳ ":"")+(m.pinned ? "↑ " : "") + label);
        el(h, "small", "", clock(f.latest || r.created));
        let l = div(body, "flex preview");
        const saved =
          r.id !== room &&
          (localStorage[store("draft" + r.id)] ||
            pendingDrafts.get(r.id)?.file?.name);
        div(
          l,
          "grow cut",
          saved
            ? "[草稿] " + saved
            : (m.quiet ? "静音 · " : "") + (Light.shareLabel(f.preview) || (isTransfer(r)?"给自己发送消息和文件":"开始聊天")),
        );
        if (saved) l.firstElementChild.classList.add("draftFlag");
        if (f.unread)
          el(l, "span", "badge " + (m.quiet ? "grey" : ""), f.unread);
        bindRoomMenu(a,r);
      }
    } else if (tab === "联系人") {
      btn(tabs,"＋ 添加联系人",addByHandle,"on");
      btn(tabs,blockList?"返回联系人":"黑名单",()=>{blockList=!blockList;sidebar()});
      if(!me.is_anonymous&&!blockList&&(transferName+" 给自己发消息").includes(q))transferEntry(p,"item");
      const ids=blockList?personal.blocked:personal.contacts;
      for (const x of Object.values(people).filter(x=>ids.includes(x.id)).sort((a,b)=>a.nick.localeCompare(b.nick,"zh-CN")).filter(
        (x) =>
          x.id !== me.id && (nick(x.id) + "#" + x.handle).toLowerCase().includes(q),
      )) {
        const a = btn(p, "", () => person(x.id), "item");
        av(a, x.id);
        let d = div(a, "grow");
        div(d, "cut", nick(x.id));
        div(d, "preview cut", x.id===botId ? LightBot.bio || "AI 助手" : x.bio || "#" + x.handle);
      }
    } else {
      btn(tabs,"聊天收藏",()=>{},"on");btn(tabs,"轻问收藏",()=>location.hash="favorites");
      for (const x of starred().filter((x) =>
        x.label.toLowerCase().includes(q),
      )) {
        let a = div(p, "member");
        btn(a, x.label, () => jump(x.room, x.id), "cut grow");
        btn(a, "×", () => star(x));
      }
    }
    if (!p.childElementCount)
      div(
        p,
        "empty",
        tab === "收藏"
          ? "收藏的消息会保存在此设备"
          : tab === "联系人"
            ? q?"没有匹配的联系人":blockList?"黑名单为空":"通过完整个人编号或点击头像添加联系人"
            : "暂无匹配的会话",
      );
  }
  function linkPerson(face,peer) {
    if(!peer||peer===botId)return;
    face.setAttribute("role","button");
    face.setAttribute("aria-label","查看个人主页");
    face.tabIndex=0;
    face.style.cursor="pointer";
    face.onclick=()=>person(peer);
    face.onkeydown=e=>{
      if(e.key==="Enter"||e.key===" "){e.preventDefault();face.click()}
    };
  }
  function linkRoomFace(face,r){
    if(r.kind==="dm"&&!isTransfer(r))linkPerson(face,other(r.id));
  }
  function header() {
    const r = current();
    if (!r) return;
    const p = $("roomHead");
    p.replaceChildren();
    const face=avatar(p,r), transfer=isTransfer(r);
    $("users").hidden=aiBtn.hidden=mentionButton.hidden=transfer;
    linkRoomFace(face,r);
    const h = div(p, "grow");
    if(r.expires&&r.kind!=="dm")el(h,"small","qTemp","临时 · "+remaining(r.expires)+" 后解散");
    el(h, "h2", "cut", title(r)+(aiState?.running&&aiState.enabled&&!aiState.direct?"  ·  ✦ "+LightBot.name:""));
    div(
      h,
      "muted cut",
      !ready
        ? "正在连接实时服务…"
        : transfer ? "发送给自己 · 多设备同步" : r.kind === "dm"
          ? other(room)===botId?LightBot.bio || "AI 助手":online.has(other(room))
            ? "在线"
            : "私聊"
          : group(room).length +
            " 位成员 · " +
            online.size +
            " 人正在查看" +
            (r.expires ? " · " + date(r.expires) + " 解散" : ""),
    );
    draft.placeholder=transfer?"给自己发消息，或粘贴图片和文件":room===hall&&!personal.speaker?"首次发言后，大厅成员可看到你的名片":"输入消息，或粘贴图片和文件";
    $("notice").hidden = !r.announcement;
    $("notice").textContent = "群公告　" + r.announcement;
  }
  let aiState=null,progressTimer,progressAt=0;
 function refreshProgress(){
   const id=room;
   if(isTransfer(current()))return;
   if(id)table("ai_status").select().eq("room",id).maybeSingle().then(({data})=>{if(room===id&&data)showProgress(data)});
 }
 function showProgress(v){
 if(v&&isTransfer(current()))return;
 const stamp=Date.parse(v?.updated)||0;
 if(v && stamp<progressAt)return;
 progressAt=stamp;
 const node=$("aiProgress"), label=v?.label||"";
 const prefix=[LightBot.name,"小沐"].find(name=>label.startsWith(name+"正在"));
 clearTimeout(progressTimer);node.querySelector("span").textContent=prefix?label.slice(prefix.length):label;
 node.hidden=!v?.label||Date.now()-Date.parse(v.updated)>120000;
 if(!node.hidden) progressTimer=setTimeout(()=>node.hidden=true,120000)
 }
 async function botState(id){
 if(isTransfer(current()))return;
 const res=await api.rpc("ch_ai_config",{r:id});
 if(room!==id||res.error)return;
 aiState=res.data;if(!mentionBox.hidden)updateMention();
 aiBtn.style.background=aiState.enabled&&aiState.running?"#647bfb22":"";
 botButtonTitle();
 header()
 }
 const pendingDrafts = new Map();
  let navigation = 0, historyView = null;
  const inChat = () => /^(#(chat|contacts)?)?$/.test(location.hash);
  function revealChat() {
    if (document.body.classList.contains("roomReading")) roomPages.chat();
    else if (!inChat()) Light.chat();
  }
  window.addEventListener("hashchange", () => {
    ++navigation;
    if (!inChat() && historyView?.pending) {
      ++revision;
      historyView = { anchor: historyView.anchor };
    }
  });
  async function openRoom(id, enter = true, target = null) {
    if (busy || recording) return toast("请先完成当前操作");
    ++navigation;
    close();
    hideMention();railOpen(false);if (enter) app.classList.add("inside");
    app.classList.remove("noRoom");
    if (completed(id))mode="已完成";
    if (room === id && (channel || isTransfer(current()))) {
      sidebar();
      return target ? locate(target) : latest();
    }
    historyView = null;
    $("newer").hidden = true;
    if (room) {
      if (mine(room) && (file || reply || schedule || ttl))
        pendingDrafts.set(room, { file, reply, schedule, ttl });
      else pendingDrafts.delete(room);
    }
    if (channel) {api.removeChannel(channel);channel=null}
    room = id;
    showProgress(null);refreshProgress();
 aiState=null;botState(id).catch(()=>{});
    localStorage[store("room")] = id;
    posts = [];
    reacts = [];
    online.clear();
    clearCompose();
    draft.value = localStorage[store("draft" + room)] || "";
    if (pendingDrafts.has(room)) {
      ({ file, reply, schedule, ttl } = pendingDrafts.get(room));
      pendingDrafts.delete(room);
      if (schedule && Date.parse(schedule) <= Date.now()) {
        schedule = null;
        toast("原定时间已过，请重新设置");
      }
      extra();
    }
    if (draft.value)
      draft.style.height = Math.min(185, draft.scrollHeight) + "px";
    $("typing").textContent = "";
    header();
    sidebar();
    watchCards.disconnect();
    stream.replaceChildren();
    // The global post subscription handles device sync. Personal rooms don't broadcast presence.
    if(!isTransfer(current()))subscribeRoom(id);
    return target ? locate(target) : historyLoad(true);
  }
  function subscribeRoom(id){
    const ch = (channel = api.channel("chat:" + id, {
      config: { private: true, presence: { key: me.id } },
    }));
    ch.on("presence", { event: "sync" }, () => {
      if (id !== room) return;
      online = new Set(
        Object.keys(ch.presenceState()).filter((k) =>
          group(id).some((m) => m.person === k),
        ),
      );
      header();
      sidebar();
    })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (id !== room || !group(id).some((m) => m.person === payload?.id))
          return;
        $("typing").textContent = nick(payload.id) + " 正在输入…";
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => ($("typing").textContent = ""), 2400);
      })
      .subscribe((s) => {
        if (s === "SUBSCRIBED" && room === id && canAnnounce(id)) ch.track({ active: true });
      });
  }

  const near = () =>
    stream.scrollHeight - stream.scrollTop - stream.clientHeight < 100;
  function bottom() {
    stream.scrollTop = stream.scrollHeight;
    $("newer").hidden = !historyView;
    seen();
  }
  let marking = {};
  function seen() {
    if(isTransfer(current()))return;
    let m = mine(room),
      num = posts.at(-1)?.id;
    if (
      !num ||
      !m ||
      m.seen >= num ||
      document.hidden ||
      !inChat() || historyView ||
      !stream.clientWidth ||
      !near() ||
      marking[room] >= num
    )
      return;
    const r = room;
    marking[r] = num;
    rpc("seen", { r, num })
      .then(() => {
        m.seen = num;
        if (feed[r]) feed[r].unread = 0;
        sidebar();
      })
      .catch(() => {
        delete marking[r];
      });
  }
  stream.onscroll = () => {
    $("newer").hidden = !historyView && near();
    seen();
  };
  function latest() {
    return historyView ? historyLoad(true) : bottom();
  }
  $("newer").onclick = () => run(latest);
  async function historyLoad(force = false, older = false) {
    // A background refresh must not replace an in-flight jump or a return to latest.
    if (!force && historyView?.pending) return;
    if (!force || !historyView) return loadPosts(force, older);
    const view = historyView = {anchor:historyView.anchor, pending:true};
    try { await loadPosts(true, false); }
    finally { view.pending = false; }
  }
  async function loadPosts(force, older, target) {
    const id = room,
      v = ++revision,
      pageSize = historyView && !force ? 30 : 50,
      limit = target ? pageSize : Math.min(900, Math.max(pageSize, posts.length) + (older ? 50 : 0));
    let query = table("posts").select().eq("room", id);
    if (!force && historyView?.anchor) query = query.lte("id",historyView.anchor);
    const rows = await get(query.order("id", {ascending:false}).limit(limit));
    if (id !== room || v !== revision) return;
    if (target && rows[0]?.id !== target) throw Error("消息已失效或不可访问");
    const re = rows.length
      ? await get(
          table("reacts")
            .select()
            .in(
              "post",
              rows.map((x) => x.id),
            ),
        )
      : [];
    if (id !== room || v !== revision) return;
    const end = near(),
      h = stream.scrollHeight,
      y = stream.scrollTop;
    if (force) historyView = null;
    more = rows.length === limit && limit < 900;
    posts = rows.reverse();
    reacts = re;
    paint();
    if (older) stream.scrollTop = y + stream.scrollHeight - h;
    else if (!historyView && (end || force)) bottom();
    else stream.scrollTop = y;
  }
  const signed = new Map();
  async function url(x) {
    const entry = signed.get(x.attachment);
    if (entry && entry.until > Date.now()) return entry.link;
    const a = await get(
      api.storage.from("ch-files").createSignedUrl(x.attachment, 300),
    );
    signed.set(x.attachment, { link: a.signedUrl, until: Date.now() + 260000 });
    return a.signedUrl;
  }
  async function download(x) {
    const b = await get(api.storage.from("ch-files").download(x.attachment));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = x.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  const isPhoto = (x) => /^image\/(png|jpe?g|webp|gif|avif)$/i.test(x.mime);
  const sizeText = (n) =>
    n >= 1048576
      ? (n / 1048576).toFixed(1) + " MB"
      : Math.max(1, Math.round(n / 1024)) + " KB";
  let endView;
  async function viewer(x) {
    const photos = posts.filter(
      (m) =>
        m.attachment &&
        isPhoto(m) &&
        !m.recalled &&
        (!m.expires || Date.parse(m.expires) > Date.now()),
    );
    let index = photos.findIndex((m) => m.id === x.id);
    if (index < 0) return toast("图片已过期");
    const box = pop("图片预览", true),
      head = modal.querySelector(".head"),
      title = head.querySelector("h2");
    head.lastElementChild.remove();
    const meta = el(head, "span", "photoMeta");
    const original = tool(head, "download", "下载原图", () =>
      download(photos[index]),
    );
    tool(head, "cross", "关闭预览 (Esc)", close);
    const stage = div(box, "stage"),
      img = el(stage, "img"),
      status = div(stage, "loading", "加载中…");
    img.draggable = false;
    const bar = div(box, "photoBar"),
      pointers = new Map();
    let scale = 1,
      dx = 0,
      dy = 0,
      angle = 0,
      fit = 1,
      ok = false,
      seq = 0,
      lastTap = 0,
      moved = false;
    const prev = tool(box, "back", "上一张", () => load(index - 1)),
      next = tool(box, "back", "下一张", () => load(index + 1));
    prev.classList.add("prev");
    next.classList.add("next");
    tool(bar, "minus", "缩小", () => zoom(scale / 1.25));
    const pct = btn(bar, "100%", () => zoom(1), "pct");
    pct.title = "原始尺寸 (1)";
    tool(bar, "plus", "放大", () => zoom(scale * 1.25));
    div(bar, "sep");
    tool(bar, "fit", "适应窗口 (0)", reset);
    tool(bar, "rotate", "顺时针旋转 (R)", () => {
      angle = (angle + 90) % 360;
      reset();
    });
    function render() {
      if (!ok) return;
      const rotated = angle % 180,
        w = (rotated ? img.naturalHeight : img.naturalWidth) * scale,
        h = (rotated ? img.naturalWidth : img.naturalHeight) * scale;
      const limit = (v, n) => Math.max(-n, Math.min(n, v));
      dx = limit(
        dx,
        Math.max(0, (w - stage.clientWidth) / 2) +
          Math.min(w / 2, stage.clientWidth * 0.35),
      );
      dy = limit(
        dy,
        Math.max(0, (h - stage.clientHeight) / 2) +
          Math.min(h / 2, stage.clientHeight * 0.35),
      );
      img.style.transform =
        "translate(-50%,-50%) translate(" +
        dx +
        "px," +
        dy +
        "px) rotate(" +
        angle +
        "deg) scale(" +
        scale +
        ")";
      pct.textContent = Math.round(scale * 100) + "%";
    }
    function reset() {
      if (!ok) return;
      const rotated = angle % 180;
      fit = Math.min(
        1,
        (stage.clientWidth - 24) /
          (rotated ? img.naturalHeight : img.naturalWidth),
        (stage.clientHeight - 16) /
          (rotated ? img.naturalWidth : img.naturalHeight),
      );
      dx = dy = 0;
      scale = fit;
      render();
    }
    function zoom(s, x = 0, y = 0, tx = x, ty = y) {
      if (!ok) return;
      s = Math.min(12, Math.max(Math.min(fit, 0.1), s));
      dx = tx - ((x - dx) * s) / scale;
      dy = ty - ((y - dy) * s) / scale;
      scale = s;
      render();
    }
    async function load(i) {
      if (!photos[i]) return;
      const token = ++seq,
        m = photos[(index = i)];
      angle = 0;
      ok = false;
      img.hidden = true;
      status.hidden = false;
      status.textContent = "正在载入图片…";
      title.textContent = m.filename;
      img.alt = m.filename;
      meta.textContent = index + 1 + " / " + photos.length;
      prev.hidden = i === 0;
      next.hidden = i === photos.length - 1;
      try {
        const src = await url(m);
        if (token !== seq) return;
        img.src = src;
        await img.decode();
        if (token !== seq) return;
        status.hidden = true;
        img.hidden = false;
        ok = true;
        meta.textContent =
          img.naturalWidth +
          " × " +
          img.naturalHeight +
          "　" +
          sizeText(m.bytes) +
          "　" +
          (i + 1) +
          " / " +
          photos.length;
        reset();
      } catch {
        if (token === seq) status.textContent = "图片加载失败，请关闭后重试";
      }
    }
    function point(e) {
      const b = stage.getBoundingClientRect();
      return [
        e.clientX - b.left - b.width / 2,
        e.clientY - b.top - b.height / 2,
      ];
    }
    stage.onwheel = (e) => {
      e.preventDefault();
      zoom(
        scale *
          Math.exp(
            Math.max(
              -0.45,
              Math.min(0.45, -e.deltaY * (e.deltaMode ? 0.06 : 0.002)),
            ),
          ),
        ...point(e),
      );
    };
    function toggle(e) {
      if (Math.abs(scale - fit) < 0.001)
        zoom(Math.max(1, fit * 2), ...point(e));
      else reset();
    }
    stage.ondblclick = (e) => {
      toggle(e);
    };
    stage.onpointerdown = (e) => {
      if (e.button !== 0) return;
      if (e.target === stage && e.pointerType === "mouse") {
        close();
        return;
      }
      stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, point(e));
      moved = pointers.size > 1;
      stage.classList.add("drag");
    };
    function pair() {
      const [[a, b], [c, d]] = [...pointers.values()];
      return [(a + c) / 2, (b + d) / 2, Math.max(1, Math.hypot(a - c, b - d))];
    }
    stage.onpointermove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      const [x, y] = point(e),
        [ox, oy] = pointers.get(e.pointerId);
      if (pointers.size === 2) {
        const [a, b, d] = pair();
        pointers.set(e.pointerId, [x, y]);
        const [u, v, n] = pair();
        zoom((scale * n) / d, a, b, u, v);
      } else {
        dx += x - ox;
        dy += y - oy;
        pointers.set(e.pointerId, [x, y]);
        render();
      }
      if (Math.hypot(x - ox, y - oy) > 2) moved = true;
    };
    stage.onpointerup = stage.onpointercancel = (e) => {
      if (!pointers.delete(e.pointerId)) return;
      if (!pointers.size) {
        stage.classList.remove("drag");
        if (!moved && e.pointerType === "touch" && e.type === "pointerup") {
          if (Date.now() - lastTap < 320) {
            toggle(e);
            lastTap = 0;
          } else lastTap = Date.now();
        }
      }
    };
    modal.onkeydown = (e) => {
      const f = {
        ArrowLeft: () => load(index - 1),
        ArrowRight: () => load(index + 1),
        "+": () => zoom(scale * 1.25),
        "=": () => zoom(scale * 1.25),
        "-": () => zoom(scale / 1.25),
        0: reset,
        1: () => zoom(1),
        r: () => {
          angle = (angle + 90) % 360;
          reset();
        },
      }[e.key];
      if (f && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        f();
      }
    };
    const observer = new ResizeObserver(reset);
    observer.observe(stage);
    endView = () => {
      seq++;
      observer.disconnect();
      modal.onkeydown = null;
      endView = null;
      img.removeAttribute("src");
    };
    await load(index);
  }
  function fileView(p, x, existing) {
    if(existing?.dataset.source===x.attachment && existing.querySelector(".thumb")){
      p.append(existing);
      return;
    }
    const image = isPhoto(x),
      audio = x.mime?.startsWith("audio/");
    const frame = div(p, "attachment");
    const save = () => download(x);
    function card() {
      frame.replaceChildren();
      const b = btn(frame, "", save, "doc");
      b.title = "下载 " + x.filename;
      div(
        b,
        "type",
        x.filename.includes(".")
          ? x.filename.split(".").pop().toUpperCase().slice(0, 4)
          : "FILE",
      );
      const text = div(b, "grow");
      div(text, "cut", x.filename);
      div(text, "hint", sizeText(x.bytes));
      b.insertAdjacentHTML("beforeend", icon("download"));
    }
    if (!image && !audio) return card();
    const elmt = image ? btn(frame, "", () => viewer(x), "thumb") : frame;
    const pic = el(elmt, image ? "img" : "audio");
    if (image) {
      elmt.title = "点击查看大图";
      pic.alt = x.filename;
      frame.dataset.source=x.attachment;
      elmt.style.width="260px";
      elmt.style.aspectRatio="4 / 3";
      pic.style.height="100%";
      pic.loading = "lazy";
      pic.draggable = false;
      pic.onload = () => {
        const follow=pic.isConnected && near() && $("newer").hidden;
        const before=frame.getBoundingClientRect();
        const w = Math.min(
          360,
          pic.naturalWidth,
          (pic.naturalWidth * 310) / pic.naturalHeight,
        );
        elmt.style.width = w + "px";
        elmt.style.aspectRatio=pic.naturalWidth+" / "+pic.naturalHeight;
        if (follow) bottom();
        else if(pic.isConnected && before.bottom<=stream.getBoundingClientRect().top)
          stream.scrollTop+=frame.getBoundingClientRect().height-before.height;
      };
      tool(frame, "download", "下载原图", save).classList.add("quickSave");
    } else {
      pic.controls = true;
      pic.preload = "none";
      tool(frame, "download", "下载音频", save);
    }
    pic.onerror = card;
    url(x)
      .then((u) => (pic.src = u))
      .catch(card);
  }
  const rich=Light.editor({div,el,btn});
  function compactLabel(x){
    return String(label(x)||"").replace(/\*\*([^*]+)\*\*/g,"$1").replace(/\s+/g," ").trim()
  }
  function label(x) {
    return !x
      ? "原消息不可用"
      : x.recalled
        ? "消息已撤回"
        : Light.shareLabel(x.body) || x.filename;
  }
  // A shared chat message is a reference. Resolve text and photos with current access.
  const sharedPost=/^\[轻问 #([1-9]\d{0,14})\] [\s\S]*?\r?\n(https?:\/\/\S+?#post\/\1)\s*$/;
  const safeMessage=text=>String(text||"").replace(sharedPost,"[轻问 #$1] 轻问分享\n$2");
  Light.shareLabel=text=>/^\[轻问 #[1-9]\d*\] /.test(text||"")?"[轻问分享]":text;
  const cardCache=new Map();
  function articleInfo(id){
    const key=me.id+":"+id,old=cardCache.get(key);
    if(old)return old;
    const task=get(api.rpc("ask_api",{p:{op:"read",id}})).then(data=>{
      const v=data.rows.find(row=>Number(row.id)===id);
      if(!v||v.is_private||Date.parse(v.born)>Date.now())return null;
      const plain=(v.body||"").replace(/!?\[([^\]]*)\]\([^)]+\)/g,"$1").replace(/[#>*_~`|]/g,"").replace(/\s+/g," ").trim();
      return {title:v.title||plain.slice(0,48),summary:v.title?plain.slice(0,130):plain.slice(48,178),
        kind:({article:"文章",question:"提问",moment:"动态",poll:"投票",answer:"回答",comment:"评论"})[v.kind]||"分享",
        ai:v.ai||v.author===botId,author:v.nick||"轻问用户",cover:v.photos?.[0]};
    }).catch(()=>undefined).finally(()=>{if(cardCache.get(key)===task)cardCache.delete(key)});
    cardCache.set(key,task);
    return task;
  }
  const previews=new WeakMap();
  const watchCards=new IntersectionObserver(list=>{
    for(const item of list)if(item.isIntersecting){
      watchCards.unobserve(item.target);
      previews.get(item.target)?.();
      previews.delete(item.target);
    }
  },{rootMargin:"280px"});
  function shareCard(bubble,id){
    bubble.classList.add("sharedPost");
    const card=el(bubble,"a","postLink");
    card.href="#post/"+id;
    const top=div(card,"postSource","轻问");
    const type=el(top,"span","","分享");
    el(top,"span","postArrow","↗");
    const line=div(card,"postLine"),copy=div(line,"postCopy");
    const heading=el(copy,"strong","","轻问分享");
    const summary=div(copy,"postSummary","点击查看原文");
    const art=div(line,"postArt","问");
    previews.set(card,async()=>{
      const data=await articleInfo(id);
      if(!card.isConnected)return;
      if(!data){
        if(data===null){heading.textContent="内容已删除或不可见";summary.textContent="暂时无法查看这条分享";card.removeAttribute("href")}
        return;
      }
      if(data.ai)botText(type,name=>data.kind+" · "+name);
      else type.textContent=data.kind+" · "+data.author;
      heading.textContent=data.title;
      summary.textContent=data.summary||"查看完整"+data.kind;
      if(data.cover){
        const img=el(art,"img");
        img.alt="";img.onerror=()=>img.remove();
        Light.askPhoto(img,data.cover);
      }
    });
    watchCards.observe(card);
  }
  window.addEventListener("hashchange",()=>{
    if(me&&inChat()&&stream.querySelector(".postLink")){cardCache.clear();paint()}
  });
  const recentRecalls=new Map();
  function paint() {
    if (!room) return;
    const y = stream.scrollTop; watchCards.disconnect();
    const photos=new Map();
    for(const frame of stream.querySelectorAll(".attachment[data-source]"))
      photos.set(frame.closest(".msg").id,frame);
    stream.replaceChildren();
    if (more)
      btn(
        stream,
        "加载更早的消息",
        () => historyLoad(false, true),
        "full muted",
      );
    if (!posts.length) {
      const d = div(stream, "empty");
      if(isTransfer(current())){
        d.innerHTML=icon("transfer");
        div(d,"","在这里保存文字、图片和文件");
        btn(d,"选择文件",()=>clip.click(),"sub transferPick");
      }else{
        d.innerHTML = icon("chat");
        div(d, "", "还没有消息，打个招呼吧");
      }
    }
    let last = 0,
      previous;
    for (const x of posts) {
      if (x.expires && Date.parse(x.expires) <= Date.now()) continue;
      if (Date.parse(x.sent) - last > 300000)
        div(stream, "stamp", date(x.sent));
      const follow =
        previous &&
        !previous.recalled &&
        previous.sender === x.sender &&
        Date.parse(x.sent) - last < 90000 &&
        !x.edited &&
        !x.expires;
      previous = x;
      last = Date.parse(x.sent);
      if (x.recalled) {
        previous=null;
        const own=x.sender===me.id;
        const notice=div(stream,"stamp",own?"你撤回了一条消息":(!x.sender&&x.guest_post?"游客":nick(x.sender))+" 的消息已撤回");
        if(x.sender===botId)botText(notice,name=>name+" 的消息已撤回");
        const entry=own&&recentRecalls.get(x.id);
        if(entry&&entry.until>Date.now()){
          entry.button=btn(notice,"重新编辑",()=>{
            if(entry.until<=Date.now())return;
            if(draft.value||file)return toast("请先处理输入框里的草稿或附件");
            draft.value=entry.text;
            recentRecalls.delete(x.id);
            entry.button.remove();
            draft.focus();draft.oninput();
          },"recallEdit");
        }
        continue;
      }
      const self = x.sender === me.id,
        line = div(stream, "msg " + (self ? "me" : ""));
      line.id = "m" + x.id;
      if (follow) line.classList.add("follow");
      line.title = date(x.sent);
      const a = av(line, x.sender,!x.sender&&x.guest_post?"游客":nick(x.sender));if(x.sender){
      a.onclick = () => x.sender===botId?run(()=>botPanel(current())):person(x.sender);
      a.style.cursor = "pointer";
      a.title = self ? "我的主页" : nick(x.sender) + (x.sender===botId?" · 机器人设置":" · 查看主页");
      a.tabIndex = follow ? -1 : 0;
      a.setAttribute("role", "button");
      a.setAttribute("aria-label", a.title);
      a.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          a.click();
        }
      };
      }
      const c = div(line, "content");
      const author = div(c, "author cut");
      if (x.sender===botId) botText(el(author,"span","cut"),name=>"✦ "+name+" · AI");
      else if (!self) el(author, "span", "cut", !x.sender&&x.guest_post?"游客":nick(x.sender));
      el(
        author,
        "time",
        "",
        date(x.sent).slice(-5) +
          (x.edited ? " · 已编辑" : "") +
          (x.expires ? " · " + date(x.expires) + " 消失" : ""),
      );
      const bubble = div(c, x.attachment ? "bubble media" : "bubble");
      if (x.parent) {
        const q = posts.find((t) => t.id === x.parent);
        const quote=btn(
          bubble,
          (q ? (!q.sender&&q.guest_post?"游客":nick(q.sender)) + "：" : "") + compactLabel(q).slice(0, 50),
          () => jump(room, x.parent),
          "quote",
        );
        if(q?.sender===botId)botText(quote,name=>name+"："+compactLabel(q).slice(0,50));
      }
      if (x.attachment) fileView(bubble, x, photos.get(line.id));
      const shared=!x.attachment&&sharedPost.exec(x.body||"");
      if(shared)shareCard(bubble,Number(shared[1]));
      else if (x.body) rich(x.attachment ? div(bubble, "caption") : bubble, x.body,x.sender===botId);
      bubble.oncontextmenu = (e) => {
        if (!getSelection().toString()) {
          e.preventDefault();
          actions(x, e);
        }
      };
      const ops = div(c, "msgTools");
      tool(ops, "reply", "引用回复", () => {
        reply = x;
        schedule = null;
        extra();
        draft.focus();
      });
      const faceButton=tool(ops,"face","表情回应",()=>actions(x,faceButton,true));
      if (x.body)
        tool(ops, "copy", "复制文字", async () => {
          await navigator.clipboard.writeText(safeMessage(x.body));
          toast("已复制");
        });
      const moreButton=tool(ops,"more","消息操作",()=>actions(x,moreButton));moreButton.classList.add("more");
      const rs = reacts.filter((t) => t.post === x.id);
      if (rs.length) {
        const d = div(c, "");
        for (const emoji of new Set(rs.map((t) => t.emoji))) {
          const who = rs.filter((t) => t.emoji === emoji).map((t) => t.person);
          btn(
            d,
            emoji + " " + who.length,
            () => react(x, emoji),
            "react " + (who.includes(me.id) ? "on" : ""),
          ).title = who.map(nick).join("、");
        }
      }
      if (self && x === posts.at(-1) && !isTransfer(current())) {
        const read = group(room).filter(
          (m) => m.person !== me.id && m.seen >= x.id,
        );
        div(
          c,
          "state",
          read.length
            ? current()?.kind === "dm"
              ? "已读"
              : read.length + " 人已读"
            : "已发送",
        );
      }
    }
    stream.scrollTop = y;
  }
  function jump(r, id) {
    if (!mine(r)) return toast("会话已失效或不可访问");
    return openRoom(r, true, id);
  }
  async function locate(id) {
    // Enter history mode before showing the stream, including for cached hits.
    ++revision;
    const cached = posts.some(x => x.id === id);
    const view = historyView = {anchor:cached ? posts.at(-1).id : id, pending:true};
    $("newer").hidden = false;
    revealChat();
    try {
      if (!cached) await loadPosts(false, false, id);
    } catch (error) {
      if (view === historyView) throw error;
    } finally {
      view.pending = false;
    }
    if (view !== historyView || !inChat()) return;
    const line = $("m" + id);
    if (!line) return toast("消息已撤回或过期");
    line.scrollIntoView({ block: "center" });
    line.classList.add("highlight");
    setTimeout(() => line.classList.remove("highlight"), 1600);
  }
  function star(x) {
    let a = starred(),
      has = a.some((t) => t.id === x.id);
    localStorage[store("stars")] = JSON.stringify(
      has
        ? a.filter((t) => t.id !== x.id)
        : [
            {
              id: x.id,
              room: x.room,
              label: title(current()) + " · " + date(x.sent) + " · #" + x.id,
            },
            ...a,
          ],
    );
    close();
    sidebar();
    toast(has ? "已取消收藏" : "已收藏到当前浏览器");
  }
  async function react(x, emoji) {
    close();
    await rpc("react", { r: x.room, num: x.id, arg: emoji });
    refresh(true);
  }
  let dismissActions;
  async function saveTransferFile(x) {
    await refreshLimit(true);
    if (x.bytes > uploadLimit) return sizeWarning();
    toast("正在转存文件…");
    const blob=await get(api.storage.from("ch-files").download(x.attachment));
    if (!blob.size || blob.size > uploadLimit) return sizeWarning();
    const id=await transferRoom();
    const fileinfo=await uploadAttachment(id,blob,x.filename||"附件");
    await get(api.rpc("ch_send",{r:id,msg:x.body||"",fileinfo,token:crypto.randomUUID()}));
    toast("已转存到"+transferName);
    refresh(true);
  }
  function actions(x, anchor, reactionsOnly=false) {
    dismissActions?.();
    const p = div(document.body,"messageFlyout"),
      bar = div(p, "emojis");
    const d=div(p,"flyItems");
    if(x.sender===me.id&&x.body&&!x.expires&&current()?.kind==="hall"&&!me.is_anonymous)btn(d,"整理为轻问草稿",()=>{
      const d=pop("选择自己的大厅发言"),choices=[];
      div(d,"hint","仅显示当前已加载、未设消失时间的本人发言。整理后先进入草稿。");
      for(const item of posts.filter(m=>m.sender===me.id&&m.body&&!m.recalled&&!m.expires)){
        const label=el(d,"label","flex"),cb=el(label,"input");cb.type="checkbox";cb.style.width="auto";cb.checked=item.id===x.id;
        div(label,"cut grow",item.body.slice(0,75));choices.push([cb,item.body])
      }
      btn(d,"整理为文章",()=>{const list=choices.filter(([cb])=>cb.checked).map(([,text])=>text);if(!list.length)return toast("请先选取发言");close();return Light.compose(list.join("\n\n"))},"solid")
    },"sub");
    for (const e of ["👍", "❤️", "😂", "🎉", "👌", "👀", "🙏"])
      btn(bar, e, () => react(x, e));

    btn(d, "引用回复", () => {
      reply = x;
      schedule = null;
      extra();
      close();
      draft.focus();
    });
    btn(d, "复制", async () => {
      await navigator.clipboard.writeText(label(x));
      close();
      toast("已复制");
    });
    btn(
      d,
      starred().some((t) => t.id === x.id) ? "取消收藏" : "收藏到此设备",
      () => star(x),
    );
    if (x.attachment && !me.is_anonymous && !isTransfer(current()))
      btn(d,"转存到文件传输助手",()=>ask("转存到"+transferName,x.filename,()=>saveTransferFile(x),"转存"));
    if (x.body)
      btn(d, "转发文字", () => {
        const menu = pop("选择会话");
        function destination(name,id){
          btn(menu,name,()=>ask("转发到 "+name,safeMessage(x.body).slice(0,100),async()=>{
            const r=id || await transferRoom();
            await get(api.rpc("ch_send",{r,msg:safeMessage(x.body),token:crypto.randomUUID()}));
            toast("已转发");
            refresh(true);
          }),"sub",id?"":"transfer");
        }
        if(!me.is_anonymous)destination(transferName);
        for(const r of rooms)if(!isTransfer(r))destination(title(r),r.id);
      });
    if (x.sender === me.id)
      btn(d, "编辑", () =>
        promptBox(
          "编辑消息",
          x.body,
          async (arg) => {
            if (!arg) throw Error("内容不能为空");
            await rpc("edit", { r: x.room, num: x.id, arg });
            refresh(true);
          },
          true,
        ),
      );
    if (x.sender === me.id || current().owner_id === me.id)
      btn(
        d,
        "撤回",
        async () => {
          const text=x.sender===me.id&&!x.attachment&&!x.expires?x.body:null;
          const id=x.id;
          await rpc("recall", { r: x.room, num: id });
          if(text){
            const entry={text,until:Date.now()+120000};
            recentRecalls.set(id,entry);
            setTimeout(()=>{recentRecalls.delete(id);entry.button?.remove()},120000);
          }
          refresh(true);
        },
        "danger",
      );
  
    const glyphs={"引用回复":"reply","复制":"copy","收藏到此设备":"star","取消收藏":"star","转发文字":"send","转存到文件传输助手":"transfer","整理为轻问草稿":"clip","编辑":"edit","撤回":"undo"};
    for(const b of d.children)b.insertAdjacentHTML("afterbegin",icon(glyphs[b.textContent]));
    if(reactionsOnly)d.remove();
    p.setAttribute("aria-label",reactionsOnly?"表情回应":"消息操作");
    p.setAttribute("role","group");
    const trigger=anchor instanceof Element?anchor:null;
    const r=trigger?trigger.getBoundingClientRect():{left:anchor.clientX,right:anchor.clientX,top:anchor.clientY,bottom:anchor.clientY};
    const vv=window.visualViewport,L=vv?.offsetLeft||0,T=vv?.offsetTop||0;
    const W=vv?.width||innerWidth,H=vv?.height||innerHeight;
    p.style.maxHeight=(H-16)+"px";p.style.maxWidth=(W-16)+"px";
    const w=p.offsetWidth,h=p.offsetHeight;
    let left=r.right+6,top=r.top;
    if(left+w>L+W-8)left=r.left-w-6;
    if(left<L+8){left=r.right-w;top=r.bottom+6;if(top+h>T+H-8)top=r.top-h-6}
    p.style.left=Math.max(L+8,Math.min(left,L+W-w-8))+"px";
    p.style.top=Math.max(T+8,Math.min(top,T+H-h-8))+"px";
    const ctrl=new AbortController(),opts={capture:true,signal:ctrl.signal};
    const hide=()=>{ctrl.abort();p.remove();dismissActions=null};
    dismissActions=hide;
    p.addEventListener("click",e=>{if(e.target.closest("button"))hide()});
    document.addEventListener("pointerdown",e=>{if(!p.contains(e.target)&&!trigger?.contains(e.target))hide()},opts);
    document.addEventListener("focusin",e=>{if(!p.contains(e.target))hide()},opts);
    window.addEventListener("resize",hide,opts);
    stream.addEventListener("scroll",hide,opts);
    p.onkeydown=e=>{
      if(e.key==="Escape"){e.stopPropagation();hide();trigger?.focus({preventScroll:true});return}
      const step={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];
      if(step){e.preventDefault();const buttons=[...p.querySelectorAll("button")];buttons[(buttons.indexOf(document.activeElement)+step+buttons.length)%buttons.length].focus()}
    };
    p.tabIndex=-1;p.focus({preventScroll:true});
  }
  function clearCompose() { hideMention();
    draft.value = "";
    draft.style.height = "";
    reply = file = ttl = schedule = null;
    extra();
  }
  let previewURL;
  function extra() {
    if (previewURL) {
      URL.revokeObjectURL(previewURL);
      previewURL = null;
    }
    const p = $("extra");
    p.replaceChildren();
    for (const [t, fn, botReply] of [
      [
        reply ? "回复 " + nick(reply.sender) + " · " + compactLabel(reply) : "",
        () => (reply = null),
        reply?.sender===botId,
      ],
      [file?.name, () => (file = null)],
      [
        ttl
          ? "发送 " +
            (ttl === 60 ? "1 分钟" : ttl === 3600 ? "1 小时" : "24 小时") +
            " 后消失"
          : "",
        () => (ttl = null),
      ],
      [schedule ? "定时 " + date(schedule) : "", () => (schedule = null)],
    ]) {
      if (t) {
        const d = div(p, "flex");
        if (t === file?.name && file.type.startsWith("image/")) {
          previewURL = URL.createObjectURL(file);
          el(d, "img", "draftPic").src = previewURL;
        }
        const label=div(d, "grow cut", t);
        if(botReply)botText(label,name=>"回复 "+name+" · "+compactLabel(reply));
        btn(d, "×", () => {
          fn();
          extra();
        });
      }
    }
  }
  const MB = 1048576;
  let checkingFile = false, uploadLimit = 5 * MB, limitPending, limitReadAt = 0;
  function refreshLimit(force = false) {
    if (limitPending) return limitPending;
    if (!force && Date.now() - limitReadAt < 30000) return Promise.resolve();
    limitPending = get(api.rpc("ch_upload_limit").abortSignal(AbortSignal.timeout(6000)))
      .then(n => {
        if (!Number.isInteger(n) || n < MB || n > 50 * MB) return;
        uploadLimit = n;
        limitReadAt = Date.now();
        clip.title = "图片或文件 · 单个最大 " + n / MB + " MB";
        clip.setAttribute("aria-label", clip.title);
      }).catch(() => {}).finally(() => { limitPending = null; });
    return limitPending;
  }
  function sizeWarning() {
    toast("附件不能为空，单个最大 " + uploadLimit / MB + " MB");
  }
  async function attach(f) {
    if (!f || busy) return;
    const target = room;
    if (checkingFile) return toast("正在检查附件大小");
    checkingFile = true;
    try { await refreshLimit(f.size > uploadLimit); } finally { checkingFile = false; }
    if (busy || room !== target) return;
    if (f.size > uploadLimit || !f.size) return sizeWarning();
    if (file) return toast("一次发送一个附件，请先移除已有附件");
    file = f;
    schedule = null;
    extra();
  }
  const mentionBox=$("mentions");
let candidates=[],cursorIndex=0,mentionAt=-1,composing=false;
draft.setAttribute("aria-controls","mentions");draft.setAttribute("aria-autocomplete","list");
function hideMention(){mentionBox.hidden=true;mentionBox.replaceChildren();mentionAt=-1;candidates=[];draft.removeAttribute("aria-activedescendant")}
function chooseMention(i){
 const id=candidates[i];if(!id||mentionAt<0)return;
 const start=mentionAt,end=draft.selectionStart;
 hideMention();draft.focus({preventScroll:true});draft.setSelectionRange(start,end);insert("@"+nick(id)+" ")
}
function highlightMention(i){
 cursorIndex=(i+candidates.length)%candidates.length;
 const opts=mentionBox.querySelectorAll("button");
 opts.forEach((b,k)=>b.setAttribute("aria-selected",String(k===cursorIndex)));
 const item=opts[cursorIndex];if(!item)return;
 draft.setAttribute("aria-activedescendant",item.id);
 if(item.offsetTop<mentionBox.scrollTop)mentionBox.scrollTop=item.offsetTop;
 else if(item.offsetTop+item.offsetHeight>mentionBox.scrollTop+mentionBox.clientHeight)mentionBox.scrollTop=item.offsetTop+item.offsetHeight-mentionBox.clientHeight
}
function updateMention(){
 if(composing||!room||isTransfer(current())||draft.selectionStart!==draft.selectionEnd||document.activeElement!==draft)return hideMention();
 const left=draft.value.slice(0,draft.selectionStart),match=left.match(/[@＠]([^\s@＠]{0,30})$/u);
 if(!match||/[A-Za-z0-9._%+-]$/.test(left.slice(0,match.index)))return hideMention();
 const term=match[1].toLowerCase();
 mentionAt=match.index;
 const ids=group(room).map(m=>m.person).filter(id=>id!==me.id&&people[id]&&id!==botId);
 if(aiState?.enabled&&aiState.running)ids.unshift(botId);
 candidates=ids.filter(id=>id===botId?botMatches(term):(nick(id)+" #"+people[id]?.handle).toLowerCase().includes(term));
 mentionBox.replaceChildren();mentionBox.hidden=false;
 if(!candidates.length){div(mentionBox,"hint","没有匹配的成员");return}
 candidates.forEach((id,i)=>{
 const b=btn(mentionBox,"",()=>chooseMention(i));b.id="mention-"+i;b.tabIndex=-1;b.setAttribute("role","option");
 b.onmousedown=e=>e.preventDefault();av(b,id);div(b,"grow cut",nick(id));el(b,"small","",id===botId?"AI 助手":current()?.owner_id===id?"群主":"#"+people[id].handle)
 });mentionBox.scrollTop=0;highlightMention(0)
}
draft.addEventListener("compositionstart",()=>{composing=true});
draft.addEventListener("compositionend",()=>{composing=false;updateMention()});
draft.addEventListener("click",updateMention);
draft.addEventListener("blur",()=>setTimeout(()=>{if(document.activeElement!==draft&&!mentionBox.contains(document.activeElement))hideMention()},180));
draft.addEventListener("keyup",e=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key))updateMention()});
document.addEventListener("pointerdown",e=>{if(e.target!==draft&&!mentionBox.contains(e.target))hideMention()});
let typingAt = 0;
  draft.oninput = () => { updateMention();
    localStorage[store("draft" + room)] = draft.value;
    draft.style.height = "auto";
    draft.style.height = draft.scrollHeight + "px";
    if (canAnnounce(room)&&Date.now() - typingAt > 1600 && channel?.state === "joined") {
      typingAt = Date.now();
      channel.send({
        type: "broadcast",
        event: "typing",
        payload: { id: me.id },
      });
    }
  };
  draft.onkeydown = (e) => {
 if(composing||e.isComposing||e.keyCode===229)return;
 if(!mentionBox.hidden){
 if(e.key==="Escape"){e.preventDefault();hideMention();return}
 if(candidates.length&&["ArrowUp","ArrowDown","Tab","Enter"].includes(e.key)&&!e.shiftKey){
 e.preventDefault();if(e.key==="Tab"||e.key==="Enter")chooseMention(cursorIndex);else highlightMention(cursorIndex+(e.key==="ArrowUp"?-1:1));return}
 }
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.isComposing &&
      !matchMedia("(pointer:coarse)").matches
    ) {
      e.preventDefault();
      run(send);
    }
  };
  function insert(t) {
    draft.setRangeText(t, draft.selectionStart, draft.selectionEnd, "end");
    draft.oninput();
    draft.focus();
  }
  draft.onpaste = (e) => {
    if (e.clipboardData.files.length) {
      e.preventDefault();
      attach(e.clipboardData.files[0]);
      const text = e.clipboardData.getData("text/plain");
      if (text) insert(text);
    }
  };
  app.ondragover = (e) => e.preventDefault();
  app.ondrop = (e) => {
    e.preventDefault();
    attach(e.dataTransfer.files[0]);
  };
  $("file").onchange = (e) => {
    attach(e.target.files[0]);
    e.target.value = "";
  };
  async function uploadAttachment(id,blob,name) {
    const path=id+"/"+me.id+"/"+crypto.randomUUID();
    await get(api.storage.from("ch-files").upload(path,blob,{
      contentType:blob.type||"application/octet-stream"
    }));
    return {path,name:name.slice(-255)};
  }
  async function send() {
    const msg = draft.value;
    if (checkingFile) return toast("正在检查附件大小，请稍后发送");
    if (busy || recording || (!msg.trim() && !file)) return;
    if (schedule && Date.parse(schedule) <= Date.now())
      return toast("定时时间已过，请重新设置");
    if (current()?.kind==="dm"&&!isTransfer(current())&&blocked(other(room)))return toast("请先解除拉黑");
    if (mine(room)?.muted) return toast("你已被禁言");
    busy = true;
    draft.disabled = $("send").disabled = true;
    $("send").textContent = "发送中…";
    try {
      let fileinfo = null;
      if (file) {
        const selected = file, targetRoom = room;
        await refreshLimit(true);
        if (file !== selected || room !== targetRoom) return;
        if (!file.size || file.size > uploadLimit) return sizeWarning();
        fileinfo=await uploadAttachment(targetRoom,selected,selected.name);
      }
      await get(
        api.rpc("ch_send", {
          r: room,
          msg,
          token: crypto.randomUUID(),
          reply: reply?.id || null,
          fileinfo,
          ttl,
          at_time: schedule,
        }),
      );
      if (schedule) toast("已加入定时发送");
      localStorage.removeItem(store("draft" + room));
      clearCompose();
      refresh(false);
      await historyLoad(true);
    } catch (error) {
      if (file && (Number(error.statusCode) === 413 || /exceeded.*size|too large/i.test(error.message))) {
        await refreshLimit(true);
        return sizeWarning();
      }
      throw error;
    } finally {
      busy = false;
      draft.disabled = $("send").disabled = false;
      $("send").innerHTML = "发送 " + icon("send");
      draft.focus();
    }
  }
  $("send").onclick = () => run(send);

  async function enter(destination) {
    const token = ++navigation, from = location.hash;
    const dialog = modal.open && modal.firstElementChild;
    const current = () => token === navigation && from === location.hash &&
      (!dialog || (modal.open && modal.firstElementChild === dialog));
    let id;
    try {
      id = await destination;
      if (!current()) return false;
      await sync();
    } catch (error) {
      if (current()) throw error;
      return false;
    }
    if (!current()) return false;
    if (!mine(id)) throw Error("会话已失效或不可访问");
    if (busy || recording) return toast("请先完成当前操作");
    tab = "消息";
    $("query").value = "";
    mode = completed(id)?"已完成":"消息";
    nav();
    sidebar();
    // openRoom binds the header, recipient and draft before its first network wait.
    const opened = openRoom(id);
    if (room === id) revealChat();
    await opened;
    return room === id && inChat();
  }
  const portraits = new Map();
  function portrait(person) {
 if(person===botId)return Promise.resolve(LightBot.avatar);
 const rev=people[person]?.avatar_rev;
 if(!rev)return Promise.resolve("");
 if(!portraits.has(rev)){
 const request=(async()=>{
 for(const delay of [0,600,2200]){
 if(delay)await new Promise(done=>setTimeout(done,delay));
 if(people[person]?.avatar_rev!==rev)return "";
 try{
 const rows=await get(table("portraits").select("picture,rev").eq("person",person).eq("rev",rev).limit(1));
 const src=rows?.[0]?.picture;
 if(src && rows[0].rev===rev) return src;
 }catch{}
 }
 if(portraits.get(rev)===request)portraits.delete(rev);
 return ""
 })();
 portraits.set(rev,request)
 }
 return portraits.get(rev)
 }
  function showFace(a, src) {
    a.querySelector(".portrait")?.remove();
    if (src) renderPortrait(a, src, "portrait");
  }
  function renderPortrait(parent, src, cls, fallback = "") {
    const img = el(parent, "img", cls);
    img.alt = "";
    img.onerror = async () => {
      // Some static hosts disallow data: image URLs. Decode the same bytes locally.
      let bitmap;
      try {
        if (!/^data:image\/(webp|jpeg|png);base64,/i.test(src) || src.length > 65536)
          throw Error("Invalid avatar");
        const bytes = Uint8Array.from(atob(src.split(",")[1]), c => c.charCodeAt(0));
        bitmap = await createImageBitmap(new Blob([bytes], {type:src.slice(5,src.indexOf(";"))}));
        const canvas = document.createElement("canvas");
        canvas.className = cls;
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d").drawImage(bitmap, 0, 0);
        img.replaceWith(canvas);
      } catch {
        img.replaceWith(fallback);
      } finally {
        bitmap?.close();
      }
    };
    window.loadPortraitImage(img, src);
  }
  function copyHandle(p, x) {
    const b = btn(
      p,
      "#" + x.handle,
      async () => {
        await navigator.clipboard.writeText(x.handle);
        toast("已复制个人编号");
      },
      "handle",
      "copy",
    );
    b.title = "复制个人编号";
  }
  function person(id) {
    if (!id || !me) return;
    close();
    railOpen(false);
    location.hash=id===me.id ? "me" : "user/"+id;
  }
  function profile(){person(me.id)}
  function contactActions(p,id) {
    const x=people[id];
    if(!x || !me || me.id===id || id===botId)return;
    const dm=rooms.find(r=>r.kind==="dm"&&r.expires&&other(r.id)===id);
    if(dm)div(p,"qTemp",Date.parse(dm.expires)>Date.now()
      ?"临时私聊 · "+remaining(dm.expires)+" 后销毁，发言续期"
      :"临时私聊 · 已到期，等待清理");
    const change=async action=>{
      await relationship(action,id);
      if(location.hash.split("/")[1]===id) Light.route(true);
    };
    if(blocked(id)){
      btn(p,"解除拉黑",()=>change("unblock"),"sub");return;
    }
    const saved=personal.contacts.includes(id);
    btn(p,saved?"移除联系人":"添加联系人",()=>change(saved?"remove":"add"),"sub","users");
    if(current() && current().kind!=="dm" && group(room).some(m=>m.person===id)){
      btn(p,"在当前群聊中提及",()=>{
        Light.chat();
        app.classList.add("inside");
        insert("@"+x.nick+" ");
      },"sub");
    }
    if(!me.is_anonymous) btn(p,"发起临时私聊",async()=>{
      await enter(rpc("dm",{target:id,num:24}));
    },"sub","clock");
    btn(p,"加入黑名单",()=>ask("拉黑 "+x.nick+"？","将移出联系人，双方无法互发私聊消息。共同群聊不受影响。",()=>change("block"),"确认拉黑",true),"sub danger");
  }
  let guestRules;
  async function guestSeen(){
    try{guestRules=await get(api.rpc("ch_guest_seen",{}))}catch{}
  }
  function remaining(t){
    const m=Math.ceil((Date.parse(t)-Date.now())/60000);
    return m<=0?"等待清理":(m>=60?Math.floor(m/60)+" 小时 ":"")+m%60+" 分钟";
  }
  function editProfile(p) {
    const
      x = people[me.id],
      top = div(p, "identity"),
      pick = el(p, "input");
    pick.type = "file";
    pick.hidden = true;
    pick.accept = "image/jpeg,image/png,image/webp,image/avif,image/gif";
    const trigger = btn(top, "", () => pick.click(), "faceButton");
    trigger.title = "更换头像";
    trigger.setAttribute("aria-label", "更换头像");
    const face = av(trigger, me.id),
      info = div(top, "grow");
    div(
      info,
      "personName cut",
      me.is_anonymous ? "游客" : me.email.split("@")[0],
    );
    copyHandle(info, x);
    if(!me.is_anonymous){
      const bound=!me.email.endsWith("@users.chat.invalid");
      if(bound){
        div(p,"hint","已绑定邮箱 · "+me.email);
        api.rpc("ch_my_alias").then(({data})=>{if(data)info.querySelector(".personName").textContent=data});
      }
      btn(p,bound?"更换邮箱":"绑定邮箱",()=>{
        const box=pop(bound?"更换邮箱":"绑定邮箱");
        Light.mailForm({div,el,btn,field},box,true,false,u=>{me=u;close();Light.route();toast("邮箱已验证")});
      },"sub");
    }
    if(me.is_anonymous){
      const line=div(p,"hint","游客 · 临时身份，退出后无法找回");
      guestSeen().then(()=>{if(guestRules?.expires&&guestRules.enabled)line.textContent="游客 · 剩余 "+remaining(guestRules.expires)+"，发送消息续期。"});
      btn(p,"注册独立账号",()=>ask("退出并注册","新账号不会继承游客数据，退出后无法找回游客。",async()=>{
        history.replaceState(null,"",location.pathname);sessionStorage.lightSignup="1";await api.auth.signOut({scope:"local"});location.reload()
      },"退出并注册"),"sub");
    }
    const actions = div(info, "flex faceActions");
    btn(actions, "更换头像", () => pick.click(), "blue");
    let photo = null,
      seq = 0,
      crop = null;
    const reset = btn(
      actions,
      "恢复默认",
      () => {
        seq++;
        photo = "";
        face.dataset.custom = "1";
        showFace(face, "");
        reset.hidden = true;
        stopCrop();
      },
      "muted",
    );
    reset.hidden = !x.avatar_rev;
    const hint = div(p, "hint", "选择、拖入或粘贴图片 · 最大 10 MB");
    const editor = div(p, "cropEditor stack");
    editor.hidden = true;
    const fields = div(p, "stack"),
      name = field(fields, "昵称", x.nick),
      bio = field(fields, "个性签名", x.bio, "area");
    name.maxLength = 30;
    bio.maxLength = 100;
    bio.rows = 2;
    bio.placeholder = "写一句自己的介绍";
    const count = div(fields, "bioCount hint");
    bio.oninput = () => (count.textContent = bio.value.length + " / 100");
    bio.oninput();
    const buttons = div(fields, "flex");
    btn(buttons, "取消", () => Light.back("me"), "grow sub");
    const submit = btn(
      buttons,
      "保存资料",
      async () => {
        if (!name.value.trim()) {
          name.focus();
          return toast("昵称不能为空");
        }
        const nick = name.value.trim(),
          signature = bio.value.trim(),
          src = photo;
        fields.inert = top.inert = true;
        submit.textContent = "保存中…";
        try {
          const v = await get(
            api.rpc("ch_save_profile", {
              display_name: nick,
              signature,
              photo: src,
            }),
          );
          if (x.avatar_rev !== v) portraits.delete(x.avatar_rev);
          if(v&&src)portraits.delete(v);
          people[me.id] = { ...x, nick, bio: signature, avatar_rev: v };
          if (p.isConnected) photo = null;
          nav();
          sidebar();
          header();
          paint();
          if(v&&src){const confirmed=await portrait(me.id);toast(confirmed===src?"头像已同步，资料已保存":"资料已提交，头像暂时无法回读，请稍后刷新")}else toast("资料已保存");
          refresh(false);
          if(p.isConnected) Light.back("me");
        } finally {
          fields.inert = top.inert = false;
          submit.textContent = "保存资料";
        }
      },
      "grow solid",
    );
    btn(
      fields,
      "退出登录",
      () =>
        ask(
          "退出登录",
          me.is_anonymous
            ? "游客无法重新登录此账号，退出后将失去访问权限。"
            : "退出当前设备？",
          async () => {
            history.replaceState(null,"",location.pathname);
            await get(api.auth.signOut({ scope: "local" }));
            location.reload();
          },
          "退出登录",
          true,
        ),
      "danger",
    );
    function stopCrop() {
      crop = null;
      editor.replaceChildren();
      editor.hidden = true;
      fields.hidden = hint.hidden = top.hidden = false;
    }
    async function choose(f) {
      if (!f || top.inert) return;
      if (
        !/^image\/(jpeg|png|webp|avif|gif)$/i.test(f.type) ||
        f.size > 10485760
      )
        return toast("请选择 10 MB 以内的 JPG、PNG、WebP、AVIF 或 GIF 图片");
      const n = ++seq,
        src = URL.createObjectURL(f),
        img = new Image();
      try {
        img.src = src;
        await img.decode();
      } catch {
        return toast("无法读取这张图片，请换一张试试");
      } finally {
        URL.revokeObjectURL(src);
      }
      if (n !== seq || !p.isConnected) return;
      if (img.naturalWidth * img.naturalHeight > 60000000)
        return toast("图片分辨率过高，请先缩小图片");
      stopCrop();
      crop = img;
      editor.hidden = false;
      fields.hidden = hint.hidden = top.hidden = true;
      const frame = div(editor, "cropFrame"),
        cv = el(frame, "canvas");
      cv.width = cv.height = 512;
      const ctx = cv.getContext("2d");
      let scale = 1,
        dx = 0,
        dy = 0,
        rot = 0;
      const controls = div(editor, "flex"),
        slider = el(controls, "input");
      slider.type = "range";
      slider.min = "1";
      slider.max = "6";
      slider.step = "0.01";
      slider.value = "1";
      slider.setAttribute("aria-label", "头像缩放");
      const value = el(controls, "small");
      tool(controls, "rotate", "旋转头像", () => {
        rot = (rot + 1) % 4;
        dx = dy = 0;
        draw();
      });
      div(editor, "hint", "拖动定位，滚轮或双指缩放。圆圈内为头像显示范围。");
      function draw() {
        const k = (512 / Math.min(img.naturalWidth, img.naturalHeight)) * scale;
        const w = img.naturalWidth * k,
          h = img.naturalHeight * k;
        const clamp = (x, n) => Math.max(-n, Math.min(n, x));
        dx = clamp(dx, Math.max(0, ((rot % 2 ? h : w) - 512) / 2));
        dy = clamp(dy, Math.max(0, ((rot % 2 ? w : h) - 512) / 2));
        ctx.fillStyle = "#eef2fa";
        ctx.fillRect(0, 0, 512, 512);
        ctx.save();
        ctx.translate(256 + dx, 256 + dy);
        ctx.rotate((rot * Math.PI) / 2);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
        value.textContent = Math.round(scale * 100) + "%";
        slider.value = scale;
      }
      function zoom(z, x = 0, y = 0) {
        z = Math.min(6, Math.max(1, z));
        dx = x + ((dx - x) * z) / scale;
        dy = y + ((dy - y) * z) / scale;
        scale = z;
        draw();
      }
      slider.oninput = () => zoom(+slider.value);
      const pos = (e) => {
        const r = cv.getBoundingClientRect();
        return [
          ((e.clientX - r.left) * 512) / r.width - 256,
          ((e.clientY - r.top) * 512) / r.height - 256,
        ];
      };
      cv.onwheel = (e) => {
        e.preventDefault();
        zoom(scale * Math.exp(-e.deltaY * 0.002), ...pos(e));
      };
      const points = new Map(),
        distance = () => {
          const [a, b] = points.values();
          return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]));
        };
      cv.onpointerdown = (e) => {
        cv.setPointerCapture(e.pointerId);
        points.set(e.pointerId, pos(e));
      };
      cv.onpointermove = (e) => {
        const old = points.get(e.pointerId);
        if (!old) return;
        const cur = pos(e),
          d = points.size === 2 ? distance() : 0;
        points.set(e.pointerId, cur);
        if (d) zoom((scale * distance()) / d);
        else {
          dx += cur[0] - old[0];
          dy += cur[1] - old[1];
          draw();
        }
      };
      cv.onlostpointercapture = (e) => points.delete(e.pointerId);
      const row = div(editor, "flex");
      btn(row, "取消裁剪", stopCrop, "sub grow");
      btn(
        row,
        "使用此头像",
        () => {
          const small = document.createElement("canvas");
          small.width = small.height = 256;
          const out = small.getContext("2d");
          out.imageSmoothingQuality = "high";
          out.drawImage(cv, 0, 0, 256, 256);
          let data;
          for (const quality of [0.88, 0.75, 0.58, 0.4]) {
            data = small.toDataURL("image/webp", quality);
            if (data.length <= 65536) break;
          }
          if (!data.startsWith("data:image/webp") || data.length > 65536)
            return toast("当前浏览器无法压缩此图片，请换用新版 Chrome");
          photo = data;
          face.dataset.custom = "1";
          showFace(face, photo);
          reset.hidden = false;
          stopCrop();
          hint.textContent = "头像已预览，点击「保存资料」同步到所有设备。";
        },
        "solid grow",
      );
      draw();
    }
    pick.onchange = () => {
      run(() => choose(pick.files[0]));
      pick.value = "";
    };
    p.ondragover = (e) => e.preventDefault();
    p.ondrop = (e) => {
      e.preventDefault();
      run(() => choose(e.dataTransfer.files[0]));
    };
    p.onpaste = (e) => {
      if (e.clipboardData.files.length) {
        e.preventDefault();
        run(() => choose(e.clipboardData.files[0]));
      }
    };
    p.tabIndex = -1;
    p.focus({preventScroll:true});
  }
  function showMembers(r = current(), mention = false, page = null) {
    if(isTransfer(r))return;
    if(!mention&&!page)return roomPages.open("members",r);
    const p = page || pop("提及成员");
    if(page)el(p,"h2","rpSubhead","成员 · "+group(r.id).length);
    if(r.id===hall)div(p,"muted","仅列出在大厅发过言的成员。首次发言后你的名片将对大厅成员可见。");
    const q = field(p, "搜索成员");
    q.dataset.chatMembers = "";
    const list = div(p, "");
    function draw() {
      list.replaceChildren();
      const term=q.value.trim().toLowerCase();
      if(mention&&aiState?.running&&aiState.enabled&&botMatches(term)){
        const d=div(list,"member");
        av(d,botId);
        btn(d,LightBot.name+" · AI",()=>{close();insert("@"+LightBot.name+" ")},"grow cut");
      }
      for (const m of group(r.id)) {
        const id = m.person;
        if ((mention&&id===botId)||!nick(id).toLowerCase().includes(term)) continue;
        const d = div(list, "member");
        const memberFace=av(d,id);
        if(!mention)linkPerson(memberFace,id);
        btn(
          d,
          nick(id) + (r.owner_id === id ? " · 群主" : ""),
          () => {
            if (mention) {
              close();
              insert("@" + nick(id) + " ");
            } else person(id);
          },
          "grow cut",
        );
        if (r.owner_id === me.id && id !== me.id && !mention) {
          btn(d, m.muted ? "解除" : "禁言", async () => {
            await rpc("mute", { r: r.id, target: id });
            await sync();
            if(p.isConnected)draw();
          });
          btn(
            d,
            "移出",
            () =>
              ask(
                "移出成员",
                "移出后此账号不能再次加入本群。",
                async () => {
                  await rpc("kick", { r: r.id, target: id });
                  await sync();
                  if(p.isConnected)draw();
                },
                "移出",
                true,
              ),
            "danger",
          );
        }
      }
    }
    q.oninput = draw;
    draw();
  }
  function settings(r=current()){roomPages.open("settings",r)}
  function myAlarms(r){roomPages.open("alarms",r)}
  function due(r){roomPages.open("scheduled",r)}

async function botPanel(r,page){
 if(isTransfer(r))return;
 if(!page)return roomPages.open("assistant",r);
 const admin=false;
 const request=opts=>admin?call("assistant",{room:r.id,opts}):get(api.rpc("ch_ai_config",{r:r.id,opts}));
 const waiting=div(page,"hint","正在读取设置…");
 const cfg=await request(null),p=page,privatePair=r.kind==="dm"&&!cfg.direct;
 if(!page.isConnected)return;
 waiting.remove();
 const note=t=>{const a=document.createElement('div');a.className=admin?'muted':'hint';a.style.cssText='font-size:13px;line-height:1.65;overflow-wrap:anywhere';a.textContent=t;p.append(a);return a};
 const modes={mention:"仅 @ 或引用回复",keyword:"关键词、@ 或引用",smart:"智能判断是否参与",all:"自动回复每条消息"};
 botIdentity(div(p,"rpInfo"),name=>name+" · AI");
 botText(note(""),()=>(cfg.enabled?'已开启 · '+modes[cfg.mode]:'尚未开启')+'　'+(admin?r.title:title(r))).style.color='#739eff';
 if(!cfg.running)botText(note(""),name=>name+'已由后台全局暂停。');
 if(!admin&&cfg.enabled){
 const bar=document.createElement("div");bar.style.cssText="display:flex;gap:6px;flex-wrap:wrap";p.append(bar);
 for(const t of ['',...(cfg.tools?['/天气','/搜索','/翻译','/读文件','/画图','/识图']:[]),'/帮助']){
   const command=btn(bar,t,async()=>{
     if(!await enter(r.id))return;
     draft.setSelectionRange(0,0);
     insert("@"+LightBot.name+" "+(t?t+" ":""));
   },'sub');
   if(!t)botText(command,name=>"@"+name);
 }
 if(cfg.tools&&cfg.auto)botText(note(""),name=>"可以直接问天气、新闻，或描述想画的图片，"+name+"会按需要选择工具。");
 if(cfg.tools)note("图片和文件可随消息发送或引用，最大 8 MB。提醒会在当前会话公开发送。")
 }
 btn(p,"我的提醒",()=>myAlarms(r),"sub");
 if(!admin&&!cfg.direct)botText(btn(p,'',botChat,'sub'),name=>'单独和'+name+'聊天');
 if(privatePair)botText(note(""),name=>'双人私聊仅处理明确 @'+name+' 或引用它的消息，不读取历史。回复双方可见。');
 else note('触发后，消息及设定范围内的近期对话会交给 MemOS，启用记忆后会生成摘要。开启工具后，搜索词、附件和译文请求会交给对应服务。');
 if(!cfg.editable){note(r.kind==='hall'?'公共大厅由后台管理员配置。':'请联系群主调整机器人设置。');return}
 const controls={};
 function add(k,label,type='text',max=0){
 const l=document.createElement('label');l.textContent=label;l.style.cssText='display:flex;gap:6px;flex-direction:column;font-size:13px';
 const a=document.createElement(type==='select'?'select':type==='area'?'textarea':'input');
 a.style.cssText="max-width:100%;width:100%;padding:9px;border-radius:8px;color:inherit;background:var(--panel,rgba(128,128,128,.12));border:1px solid #838ca950";
 if(type==='select')for(const [id,v] of Object.entries(modes))a.add(new Option(v,id));
 else if(type!=='area')a.type=type;
 if(type==='checkbox'){l.style.cssText='display:flex;align-items:center;justify-content:space-between;cursor:pointer';a.style.cssText='width:18px;height:18px;accent-color:#527bfa';a.checked=!!cfg[k]}
 else a.value=cfg[k]??'';
 if(type==='number'){a.min=k==='history'?0:2;a.max=max}else if(max)a.maxLength=max;
 controls[k]=a;l.append(a);p.append(l);return a
 }
 const enabled=add('enabled','','checkbox');
 enabled.before(botText(document.createElement('span'),name=>'在本会话启用'+name));
 if(!privatePair){
 const mode=add('mode','回复方式','select'),kw=add('keywords','触发关键词 · 逗号分隔','text',300);
 mode.onchange=()=>kw.parentElement.style.display=['keyword','smart'].includes(mode.value)?'flex':'none';mode.onchange();
 add('history','上下文消息数 · 0 至 20','number',20)
 }
 add('cooldown','每人回复间隔 · 2 至 600 秒','number',600);
 add('tools','工具权限 · 天气、搜索、文件、图片、翻译','checkbox');
 if(!privatePair){const prompt=add('prompt','角色与回复风格','area',800);prompt.placeholder='例如，回答简短，给出具体步骤';add('reset','从现在起重新记忆','checkbox')}
 note('保存将取消此会话中尚未完成的 AI 回复。重置记忆不会删除聊天记录。');
 const saveBot=btn(p,'保存设置',async()=>{
 const opts={mode:'mention',history:0,prompt:'',keywords:''};
 for(const [k,a] of Object.entries(controls)){
 if(a.type==='number'&&(!a.value||!a.validity.valid))return toast('请检查数字范围');
 opts[k]=a.type==='checkbox'?a.checked:a.value}
 saveBot.disabled=true;
 try{await request(opts);botState(r.id).catch(()=>{});if(p.isConnected)roomPages.route(true);toast(LightBot.name+'设置已保存')}finally{saveBot.disabled=false}
 },admin?'primary':'solid')
}

function botChat(){return enter(rpc("dm",{target:botId}))}
  function botIdentity(p, label) {
    av(p,botId);
    const info=el(p,"span","grow");
    botText(el(info,"strong"),label);
    botText(el(info,"small","hint"),()=>LightBot.bio);
  }
  function newChat() {
    const p = pop("发起聊天");
    if(!me.is_anonymous)transferEntry(p,"sub transferCard");
    botIdentity(btn(p,"",botChat,"sub botCard"),name=>"和"+name+"聊天 · AI");
    btn(
      p,
      "新建群聊",
      () => {
        const d = pop("新建群聊"),
          name = field(d, "群名称");
        name.maxLength = 48;
        name.focus();
        const duration = el(d, "select");
        for (const [n, t] of [
          ...(!me.is_anonymous?[[0, "长期保留"]]:[]),
          [1, "1 小时后解散"],
          [24, "24 小时后解散"],
          [168, "7 天后解散"],
        ])
          el(duration, "option", "", t).value = n;
        duration.value=String(me.is_anonymous?guestRules?.group_hours||24:0);
        btn(
          d,
          "创建并邀请",
          async () => {
            if (!name.value.trim()) throw Error("请填写群名称");
            const opened = await enter(
              rpc("group", {
                arg: name.value.trim(),
                num: Number(duration.value),
              }),
            );
            if(opened)await settings();
          },
          "solid",
        );
      },
      "sub",
      "users",
    );
    btn(
      p,
      "通过邀请链接加入",
      () =>
        promptBox("粘贴邀请链接或邀请码", "", async (v) => {
          const arg = v.includes("?") ? new URL(v).searchParams.get("join") : v;
          await enter(rpc("join", { arg }));
        }),
      "sub",
      "clip",
    );
    btn(
      p,
      "发起私聊",
      () => {
        close();
        tab = "联系人";blockList=false;
        nav();
        $("query").value = "";
        sidebar();
        app.classList.remove("inside");
      },
      "sub",
      "chat",
    );
  }
  $("create").onclick = newChat;
  $("query").oninput = sidebar;
  $("settings").onclick = () => run(() => settings());
  $("users").onclick = () => showMembers();
  $("back").onclick = () => app.classList.remove("inside");
  const roomPages=Light.roomPages({
    el,div,btn,field,ask,promptBox,close,toast,icon,avatar,nick,date,roomTitle,botText,botId,isTransfer,
    user:()=>me,rooms:()=>rooms,mine,group,completed,roomAction,api,table,get,rpc,sync,
    showMembers,botPanel,go:jump,seen,linkRoomFace,
    resumeRoom:async id=>{
      if(!mine(id))return;
      if(room!==id)await openRoom(id);
      else app.classList.add("inside");
    },
    leaveRoom:async id=>{
      roomPages.chat();
      if(room===id&&!mine(room))await openRoom(hall,false);
    },
  });
  $("find").onclick=()=>roomPages.open("search",current());
  const tools = $("tools");
  const aiBtn=btn(tools,"✦ AI",()=>botPanel(current()),"mini");
  function botButtonTitle(){
    const name=LightBot.name;
    aiBtn.title=!aiState?name+" · 机器人设置与快捷指令":!aiState.running?name+"已暂停":aiState.enabled?name+"已启用 · 点击设置":"启用"+name;
  }
  botButtonTitle();
  aiBtn.style.cssText="color:#859cff;white-space:nowrap;font-size:13px;width:auto;flex-shrink:0";
  botText($("aiProgress").querySelector("b"),name=>"✦ "+name);
  window.addEventListener("lightbotchange",()=>{
    for(const node of document.querySelectorAll("[data-chat-bot-label]")){
      const label=botLabels.get(node);
      if(label)node.textContent=label(LightBot.name);
    }
    for(const face of document.querySelectorAll('.av[data-person="'+botId+'"]')){
      LightBot.show(face);
      if(face.parentElement.classList.contains("msg")){
        face.title=LightBot.name+" · 机器人设置";
        face.setAttribute("aria-label",face.title);
      }
    }
    botButtonTitle();
    if(me){
      const before=document.title;
      sidebar();
      header();
      if(!inChat())document.title=before;
      if(location.hash.startsWith("#room/assistant/")){
        const h=document.querySelector(".roomPage .rpTitle");
        if(h)document.title=h.textContent+" · 轻聊";
      }
      if(!mentionBox.hidden)updateMention();
      for(const q of document.querySelectorAll("[data-chat-members]"))q.oninput();
    }
  });
  tool(tools, "face", "表情", () => {
    const d = div(pop("表情"), "emojis");
    for (const emoji of Array.from(
      "😀😃😆😅😂🤣🥹😊😇🙂🙃😉😍😘😋😎🤓🥳🤔🫡😴😭😱😤😡🤯🥺👍👏🙏💪👌👀❤️🎉✨🔥🌹☕🍔🚀✅🐳🐱🐶",
    ).filter((t) => t !== "️"))
      btn(d, emoji, () => {
        close();
        insert(emoji);
      });
  });
  const mentionButton=btn(tools,"@",()=>showMembers(current(),true),"mini");
  mentionButton.title="提及成员";
  const clip = tool(tools, "clip", "图片或文件 · 单个最大 5 MB", () => {
    refreshLimit();
    $("file").click();
  });
  tool(tools, "code", "代码块", () => {
    const s = draft.selectionStart;
    insert(
      "\x60\x60\x60\n" +
        draft.value.slice(s, draft.selectionEnd) +
        "\n\x60\x60\x60",
    );
    draft.setSelectionRange(s + 4, s + 4);
  });
  const mic = tool(tools, "mic", "录音，再按一次结束", async () => {
    if (recording) {
      recording.stop();
      return;
    }
    if (file || busy) return toast("请先发送已有附件");
    if (!window.MediaRecorder || !navigator.mediaDevices)
      throw Error("此浏览器不支持录音");
    const input = await navigator.mediaDevices.getUserMedia({ audio: true });
    const frames = [];
    let rec;
    try {
      rec = recording = new MediaRecorder(input);
      rec.ondataavailable = (e) => frames.push(e.data);
      rec.onstop = () => {
        input.getTracks().forEach((t) => t.stop());
        recording = null;
        mic.textContent = "";
        mic.innerHTML = icon("mic");
        attach(
          new File(
            frames,
            ["语音." + (rec.mimeType.includes("mp4") ? "m4a" : "webm")],
            { type: rec.mimeType.split(";")[0] },
          ),
        );
      };
      rec.start();
      mic.textContent = "停止";
      setTimeout(() => {
        if (rec.state === "recording") rec.stop();
      }, 60000);
    } catch (e) {
      input.getTracks().forEach((t) => t.stop());
      recording = null;
      throw e;
    }
  });
  div(tools, "grow");
  tool(tools, "timer", "限时消息", () => {
    const d = pop("发送后自动消失");
    div(d, "hint", isTransfer(current())?"到时这条消息会从会话中消失。":"仅限制聊天中的可见时间，无法阻止接收方保存副本。");
    for (const [n, t] of [
      [60, "1 分钟"],
      [3600, "1 小时"],
      [86400, "24 小时"],
      [null, "不设限"],
    ])
      btn(
        d,
        t,
        () => {
          ttl = n;
          schedule = null;
          close();
          extra();
        },
        "sub",
      );
  });
  tool(tools, "clock", "定时发送", () => {
    const d = pop("定时发送"),
      i = field(d, "选择本地时间", "", "datetime-local");
    div(
      d,
      "hint",
      "仅支持纯文字。点击发送后，云端会在到点后的下一分钟内处理。",
    );
    btn(
      d,
      "设置时间",
      () => {
        if (file || reply) throw Error("请先移除附件或引用");
        if (!i.value || new Date(i.value) <= new Date())
          throw Error("请选择将来的时间");
        schedule = new Date(i.value).toISOString();
        ttl = null;
        close();
        extra();
      },
      "solid",
    );
    btn(d, "管理定时消息", () => due(current()), "sub");
  });
// Keep the last message above a mobile keyboard without losing a history reader's place.
(function bindChatViewport(root, list, input) {
  if (!root || !list || !input) return;
  const vv = window.visualViewport;
  let pinned = true, height = list.clientHeight, frame = 0;
  function remember() {
    if (height === list.clientHeight && height > 0)
      pinned = list.scrollHeight - list.scrollTop - height <= 56;
  }
  function fitList() {
    const next = list.clientHeight;
    if (!next || height === next) return;
    height = next;
    if (pinned) list.scrollTop = list.scrollHeight;
    remember();
  }
  function layout() {
    frame = 0;
    const mobile = matchMedia("(pointer:coarse), (max-width: 820px)").matches;
    const active = mobile && vv && Math.abs(vv.scale - 1) < 0.02 &&
      (document.activeElement === input || (root.style.height && vv.height < innerHeight - 80));
    root.style.height = active ? Math.round(vv.height) + "px" : "";
    root.style.position = active && vv.offsetTop > 0 ? "relative" : "";
    root.style.top = active && vv.offsetTop > 0 ? Math.round(vv.offsetTop) + "px" : "";
    fitList();
  }
  function scheduleLayout() {
    if (!frame) frame = requestAnimationFrame(layout);
  }
  list.addEventListener("scroll", remember, { passive:true });
  input.addEventListener("focus", () => { remember(); scheduleLayout(); });
  input.addEventListener("blur", scheduleLayout);
  window.addEventListener("resize", scheduleLayout);
  vv?.addEventListener("resize", scheduleLayout);
  vv?.addEventListener("scroll", scheduleLayout);
  if (window.ResizeObserver) new ResizeObserver(fitList).observe(list);
  scheduleLayout();
})(app, stream, draft);

  function recovery(){
    const p=$("login");p.replaceChildren();$("welcome").hidden=false;app.hidden=true;
    div(p,"hint","未能加载聊天数据，登录身份可能仍然有效。请检查网络后重试。");
    btn(p,"重新连接",()=>location.reload(),"primary");
    btn(p,"返回登录选择",()=>login("登录"),"sub");
    window.addEventListener("online",()=>{if(p.querySelector("button")&&app.hidden&&!p.querySelector("form"))location.reload()},{once:true});
  }
  $("query").addEventListener("keydown",e=>{
    if(e.key==="Enter"&&!e.isComposing&&e.target.value.trim())location.hash="search/"+encodeURIComponent(e.target.value.trim())
  });
  Light.ask({renderPortrait,av,portrait,copyHandle,editProfile,contactActions,blocked,icon,botId,seen,$,api,btn,div,el,pop,close,rich,toast,get,enter,rpc,sync,login,toggle,user:()=>me,rooms:()=>rooms,title,avatar,nav,sidebar,people:()=>people,stars:starred,tab:t=>{tab=t;nav();sidebar()},go:jump});
  LightBot.load().catch(()=>{});
  setInterval(()=>{if(!document.hidden&&current()?.expires&&current().kind!=="dm"&&room)header()},60000);
  api.auth.onAuthStateChange((event, s) => {
    if (me && (event === "SIGNED_OUT" || (s && s.user.id !== me.id)))
      location.reload();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !me) LightBot.load(true).catch(()=>{});
    if (!document.hidden && me) { nav();refreshProgress();
      checkBotOnResume = true;
      refreshLimit();
      if(!document.body.matches(".reading,.roomReading"))document.title = "轻聊";
      refresh(true);
      seen();
    }
  });
  window.addEventListener("online", () => {
    if (me){checkBotOnResume=true;nav();refresh(true)}
    else LightBot.load(true).catch(()=>{});
  });
  setInterval(() => {
    if (!room || document.hidden) return;
    if (
      posts.some((x) => x.expires && Date.parse(x.expires) <= Date.now()) ||
      (current()?.expires && Date.parse(current().expires) <= Date.now())
    )
      refresh(true);
  }, 5000);
  (async () => {
    try {
      const { session } = await get(api.auth.getSession());
      if (session) {const actual=await get(api.auth.getUser());await start(actual.user);}
      else {login(sessionStorage.lightSignup?"注册":"游客");delete sessionStorage.lightSignup;}
      Light.route();
    } catch (e) {
      if([401,403,404].includes(e.status)&&/user_not_found|session_not_found|bad_jwt|user_banned/.test(e.code||"")){
        await api.auth.signOut({scope:"local"}).catch(()=>{});login("登录");toast("原登录身份已失效，请重新登录");
      }else recovery();
    }
  })();
})();

    
