
      const $ = (id) => document.getElementById(id),
        view = $("view"),
        modal = $("modal"),
        tabs = {
          ask_list:"轻问社区",temporary:"临时会话",
          stats: "数据概览",
          messages: "聊天记录",
          files: "聊天附件",
          people: "用户管理",
          rooms: "会话管理",
          due: "定时消息",
          audit: "操作日志",
          ai: "AI 机器人",system:"系统设置",
        };
      const paths = [
        "M4 20V9m8 11V3m8 17v-7",
        "M3 4h18v14H9l-6 4zM7 9h10M7 13h6",
        "M2 5h8l2 3h10v12H2z",
        "M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 21q0-7 6-7t6 7M16 5q6 4 0 7m1 3q5 0 5 6",
        "M2 4h14v12H9l-4 3v-3H2zM19 9h3v12l-4-2h-5",
        "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
        "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3",
        "M12 2v4M5 6h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V8q0-2 2-2M8 11v2m8-2v2m-6 3h4",
      ];
      const icon = (d) =>
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="' +
        d +
        '"/></svg>';
      document
        .querySelectorAll(".logo")
        .forEach(
          (x) => (x.innerHTML = icon("M3 3l18 8-18 10 3-9-3-9M6 12l15-1")),
        );
      let key = "",
        tab = "stats",
        data,
        page = 0,
        params = {},
        ticket = 0,
        working = false,
        toastTimer,
        people = {},
        rooms = {},
        selected = new Map(),
        revision = 0;
      function el(p, t, x = "", c = "") {
        const n = document.createElement(t);
        n.className = c;
        n.textContent = x;
        p.append(n);
        return n;
      }
      const div = (p, t = "", c = "") => el(p, "div", t, c),
        row = (p) => div(p, "", "row"),
        small = (p, x, c = "") => el(p, "small", x, c);
      function toast(t) {
        const a = $("toast");
        (modal.open ? modal : document.body).append(a);
        a.textContent = t;
        a.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => (a.hidden = true), 3500);
      }
      async function run(fn) {
        try {
          await fn();
        } catch (e) {
          toast(e.message);
        }
      }
      function btn(p, t, fn, c = "") {
        const b = el(p, "button", t, c);
        b.type = "button";
        b.onclick = () => run(fn);
        return b;
      }
      function close() {
        revision++;
        document.body.append($("toast"));
        modal.close();
        modal.replaceChildren();
      }
      function pop(t) {
        close();
        const h = row(modal);
        el(h, "h2", t, "grow");
        btn(h, "×", close);
        const d = div(modal, "", "stack");
        d.style.marginTop = "16px";
        modal.showModal();
        return d;
      }
      modal.oncancel = (e) => {
        e.preventDefault();
        if (!working) close();
      };
      function logout() {
        remembered = false;
        key = "";
        ticket++;
        close();
        data = null;
        people = {};
        rooms = {};
        selected.clear();
        view.replaceChildren();
        for (const k of ["room", "person", "category"]) $(k).replaceChildren();
        $("q").value = $("key").value = "";
        $("app").hidden = true;
        $("gate").hidden = false;
        $("progress").hidden = true;
        $("key").focus();
      }
      $("exit").onclick = signOut;
      async function call(op, body = {}) {
        const sentKey = key;
        const r = await fetch(
          "https://ozxwicvztlodsyddhcdz.supabase.co/functions/v1/chat-admin",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-chat-admin": key,
            },
            body: JSON.stringify({ ...body, op }),
            cache: "no-store",
            signal: AbortSignal.timeout(30000),
          },
        );
        const v = await r.json();
        if (!r.ok) {
          if (r.status === 401 && key === sentKey) {
            if (saved() === sentKey) forgetLocal();
            logout();
          }
          throw Error(
            {
              invalid: "管理密钥不正确或登录已失效",
              same_key:"请使用不同的新密钥",
              format:"请检查新密钥格式",
              invalid_request: body.opts?.bot_profile && "请检查机器人名称、头像和简介",
              range: "日期范围请控制在 366 天内",
              owner: "请先移交该用户管理的群聊",
              changed: "数据已发生变化，请刷新后再操作",
              missing: "附件已失效",
              selection: "请选择 1 至 1000 条记录",
            }[v.error] || "操作失败，请刷新后核对数据",
          );
        }
        return v;
      }
      const iso = (d) => new Date(d + 28800000).toISOString().slice(0, 10),
        today = () => iso(Date.now()),
        time = (x) =>
          x
            ? new Date(Date.parse(x) + 28800000)
                .toISOString()
                .slice(0, 16)
                .replace("T", " ")
            : "—",
        bytes = (n) =>
          n >= 1048576
            ? (n / 1048576).toFixed(2) + " MB"
            : n >= 1024
              ? (n / 1024).toFixed(1) + " KB"
              : n + " B",
        nick = (id) => id === botId ? LightBot.name : people[id]?.nick || "已注销",
        title = (id) => rooms[id]?.title || "已移除",
        days = () =>
          1 + (Date.parse(params.end) - Date.parse(params.start)) / 86400000;
      const labels = {
        erase: "删除消息",
        detach: "删除附件",
        profile: "修改资料",
        delete_user: "删除账号",
        reset_avatar: "清除头像",
        mute: "禁言",
        unmute: "解除禁言",
        edit_room: "修改会话",
        transfer: "移交群主",
        rotate: "重置邀请",
        kick: "移出群聊",
        unban: "解除移出限制",
        dissolve: "解散群聊",
        cancel: "取消定时消息",
      };
      function period(n) {
        $("start").value = iso(Date.now() - (n - 1) * 86400000);
        $("end").value = today();
      }
      function options(s, pairs, v) {
        s.replaceChildren();
        for (const [k, t] of pairs) el(s, "option", t).value = k;
        s.value = v || "";
        if (s.selectedIndex < 0) s.selectedIndex = 0;
      }
      function setup(t, filters = {}) {
        tab = t;
        inventory =
          t === "files" &&
          !filters.byPost &&
          !filters.person &&
          !filters.room &&
          !filters.category;
        $("fileTabs").hidden = t !== "files";
        $("bucketFilters").hidden = !inventory;
        avatarMode = inventory && filters.scope === "avatars";
        $("avatarMode").classList.toggle("on", avatarMode);
        $("bucketMode").classList.toggle("on", inventory && !avatarMode);
        $("bucketKind").value = "";
        $("bucketKind").hidden = $("bucketStatus").hidden = avatarMode;
        $("bucketQ").placeholder = avatarMode
          ? "搜索昵称或用户编号"
          : "搜索文件、路径或用户";
        $("messageMode").classList.toggle("on", !inventory);
        $("bucketStatus").value = "";
        $("bucketQ").value = "";
        page = 0;
        selected.clear();
        $("q").value = "";
        $("heading").textContent = tabs[t];
        const list = !inventory && ["messages", "files"].includes(t),
          r = ["stats", "people", "rooms"].includes(t);
        $("range").hidden = !(r || list);
        $("filters").hidden = ["ask_list","temporary","system"].includes(t)||inventory || t === "audit" || t === "ai";
        $("category").hidden = !list;
        $("q").hidden = !list && !["people", "rooms"].includes(t);
        $("q").placeholder =
          t === "people"
            ? "昵称、编号或账号"
            : t === "rooms"
              ? "会话名称"
              : "消息正文或文件名";
        $("person").hidden = t === "people";
        $("room").hidden = t === "rooms";
        options(
          $("category"),
          [
            ["", "全部类型"],
            ["image", "图片"],
            ["voice", "音频"],
            ["doc", "普通文件"],
            ...(t === "files"
              ? []
              : [
                  ["text", "纯文字"],
                  ["file", "含附件"],
                  ["recall", "已撤回"],
                  ["edit", "已编辑"],
                ]),
          ],
          filters.category,
        );
        for (const b of $("nav").children)
          b.classList.toggle("on", b.dataset.id === t);
        return load({
          ...filters,
          start: filters.start || $("start").value,
          end: filters.end || $("end").value,
        });
      }
      function navigate(t, filters = {}) {
        window.scrollTo(0, 0);
        close();
        return setup(t, filters);
      }
      Object.entries(tabs).forEach(([k, t], i) => {
        let b = btn($("nav"), t, () => navigate(k));
        b.dataset.id = k;
        b.insertAdjacentHTML("afterbegin", icon(k==="system"?"M4 6h16M4 12h16M4 18h16M9 3v6M15 9v6M8 15v6":paths[Object.keys(tabs).indexOf(k)-2]||paths[k==="temporary"?5:1]));
      });
      function fields() {
        if (inventory)
          return {
            scope: avatarMode ? "avatars" : "files",
            kind: $("bucketKind").value,
            status: $("bucketStatus").value,
            q: $("bucketQ").value.trim(),
          };
        const v = {};
        for (const id of ["room", "person", "category", "q", "start", "end"])
          if (!$(id).hidden) v[id] = $(id).value.trim();
        return v;
      }
      function query() {
        page = 0;
        selected.clear();
        return load(fields());
      }
      for (const b of document.querySelectorAll("[data-days]"))
        b.onclick = () => {
          period(+b.dataset.days);
          run(query);
        };
      $("apply").onclick = () => run(query);
      $("refresh").onclick = () => run(query);
      $("clear").onclick = () => {
        period(7);
        run(() => setup(tab, { byPost: tab === "files" && !inventory }));
      };
      $("q").onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) run(query);
      };
      for (const k of ["person", "room", "category"])
        $(k).onchange = () => run(query);
      async function load(f, aiPack) {
        const v = ++ticket;
        view.replaceChildren();
        $("progress").hidden = false;
        params = { ...f, page };
        try {
          if (
            !$("range").hidden &&
            (!f.start || !f.end || f.start > f.end || days() > 366)
          )
            throw Error("请选取有效日期，最多 366 天");
          if(tab==="system"){
            const pack=await call("devices");
            if(v===ticket){$("stamp").textContent="管理中心 · 北京时间";systemSettings(pack)}
            return;
          }
          const [d, items, life] = await Promise.all([
            call(
              "stats",
              ["ask_list","temporary"].includes(tab)||inventory || tab === "audit" || tab === "ai" || tab === "due"
                ? {}
                : params,
            ),
            inventory
              ? call("inventory", params)
              : ["messages", "files", "audit", "due", "ai","ask_list","temporary"].includes(tab)
                ? (tab === "ai" && aiPack) || call(tab, params)
                : null,
            tab==="people"?call("guest_info"):null,
          ]);
          if (v !== ticket) return;
          data = d;data.life=life;
          people = Object.fromEntries(d.people.map((x) => [x.id, x]));
          const bot = people[botId];
          if (bot) LightBot.apply({ name: bot.nick, bio: bot.bio });
          rooms = Object.fromEntries(d.rooms.map((x) => [x.id, x]));
          options(
            $("room"),
            [["", "全部会话"], ...d.rooms.map((x) => [x.id, x.title])],
            f.room,
          );
          options(
            $("person"),
            [
              ["", "全部用户"],
              ...d.people.map((x) => [x.id, x.nick + " · #" + x.handle]),
            ],
            f.person,
          );
          $("stamp").textContent =
            (inventory || tab === "due" || tab === "ai" || tab === "audit"
              ? "全部日期"
              : f.start + " 至 " + f.end) +
            " · 北京时间 · 更新于 " +
            time(new Date().toISOString()).slice(-5);
          for (const b of document.querySelectorAll("[data-days]"))
            b.classList.toggle(
              "on",
              f.end === today() && +b.dataset.days === days(),
            );
          if(tab==="ask_list")forumAdmin(items);
          else if(tab==="temporary")temporaryAdmin(items);
          else if (inventory && avatarMode) avatarList(items);
          else if (inventory) storageList(items);
          else if (tab === "stats") dashboard();
          else if (tab === "people" || tab === "rooms") directory();
          else if (tab === "ai") aiCenter(items);
          else listing(items);
        } catch (e) {
          if (v === ticket) div(view, e.message, "empty");
          throw e;
        } finally {
          if (v === ticket) $("progress").hidden = true;
        }
      }
      period(7);

      const loginSlot = "lightchat.admin.session.v1";
      let remembered = false;
      function saved() {
        try {
          return localStorage.getItem(loginSlot) || "";
        } catch {
          return "";
        }
      }
      function forgetLocal() {
        try {
          localStorage.removeItem(loginSlot);
        } catch {}
      }
      function signOut() {
        const old = key;
        if (old.startsWith("lc_session_"))
          call("forget").catch(() =>
            toast("本机已退出，网络异常，未能确认远端注销"),
          );
        forgetLocal();
        logout();
      }
      window.addEventListener("storage", (e) => {
        if (remembered && (e.key === loginSlot || !e.key) && saved() !== key)
          logout();
      });
      async function signIn(restore = false) {
        const b = $("login").querySelector("button");
        if (b.disabled) return;
        const input = restore ? saved() : $("key").value.trim();
        if (!input) return;
        b.disabled = true;
        $("key").disabled = true;
        $("error").hidden = true;
        key = input;
        b.textContent = "正在验证…";
        try {
          remembered = restore;
          if(!restore){
            const keep=$("remember").checked;
            const {session}=await call("remember",{temporary:!keep});
            if(!session||key!==input)throw Error("登录失败");
            key=session;
            if(keep){
              try{localStorage.setItem(loginSlot,session);remembered=true}
              catch{toast("已登录，但未能记住此设备")}
            }
          }
          await setup("stats");
          if(!key)return;
          if (!remembered) forgetLocal();
          $("key").value = "";
          $("app").hidden = false;
          $("gate").hidden = true;
          $("exit").title = remembered
            ? "退出并清除此浏览器的登录凭证"
            : "退出管理";
          touch();
        } catch (err) {
          key = "";
          $("error").textContent = err.message;
          $("error").hidden = false;
        } finally {
          b.disabled = false;
          $("key").disabled = false;
          b.textContent = "进入管理中心";
        }
      }
      $("login").onsubmit = (e) => {
        e.preventDefault();
        return signIn();
      };
      window.addEventListener("pageshow", () => {
        if (!key && saved()) signIn(true);
      });
      let inventory = false,
        avatarMode = false;
      const fileKinds = {
        image: "图片",
        video: "视频",
        audio: "音频",
        other: "文档及其他",
      };
      $("avatarMode").onclick = () =>
        run(() => navigate("files", { scope: "avatars" }));
      $("bucketKind").onchange = () => run(query);
      function avatarList(pack) {
        const header = el(view, "article", "", "stack");
        const h = row(header);
        el(h, "h2", "用户头像 · " + pack.total, "grow");
        el(h, "span", "独立存储 · 只读", "pill");
        small(
          header,
          "头像图片共 " +
            bytes(pack.bytes) +
            "，不计入聊天文件。批量清理和自动清理都不会删除头像。",
        );
        if (!pack.rows.length) return div(view, "暂无匹配的头像", "empty");
        const grid = div(view, "", "avatarGrid");
        for (const item of pack.rows) {
          const a = el(grid, "article"),
            line = row(a);
          const face = btn(
            line,
            "",
            () => {
              const p = pop(item.nick + " · 头像");
              const img = el(p, "img");
              window.loadPortraitImage(img, item.picture);
              img.alt = item.nick;
              small(p, "用户编号 #" + item.handle + " · " + bytes(item.bytes));
            },
            "face",
          );
          face.setAttribute("aria-label", "预览 " + item.nick + " 的头像");
          const info = div(line, "", "grow");
          el(info, "strong", item.nick, "cut");
          small(info, "#" + item.handle);
          const f = row(a),
            state = small(f, item.synced ? "检查中" : "版本不匹配", "grow");
          small(f, bytes(item.bytes));
          const img = el(face, "img");
          img.onload = () => {
            if (item.synced) {
              state.textContent = "已同步";
              state.className = "green grow";
            }
          };
          img.onerror = () => {
            state.textContent = "图片读取失败";
            state.className = "red grow";
          };
          img.alt = item.nick;
          window.loadPortraitImage(img, item.picture);
        }
        if (pack.total > 24) {
          const r = row(view);
          btn(r, "上一页", () => {
            page--;
            return load(params);
          }).disabled = !page;
          small(r, page + 1 + " / " + Math.ceil(pack.total / 24));
          btn(r, "下一页", () => {
            page++;
            return load(params);
          }).disabled = (page + 1) * 24 >= pack.total;
        }
      }

      const statuses = {
        linked: "使用中",
        new: "上传保护中",
        waiting: "回收中",
        ready: "待回收",retry:"回收失败 · 待重试",
      };
      $("uploadLimit").onclick = () => run(async () => {
        const config = await call("upload_limit");
        const p = pop("聊天附件上传限制");
        small(p, "适用于所有群聊和私聊的图片、文件及语音。已有文件和用户头像不受影响。");
        const label = el(p, "label", "单个附件上限（MB）");
        const field = el(p, "input");
        field.type = "number";
        field.inputMode = "numeric";
        field.id = label.htmlFor = "limitMB";
        field.min = 1;
        field.max = 50;
        field.step = 1;
        field.value = config.mb;
        small(p, "默认 5 MB，可设置为 1–50 的整数。保存后对上传保护中生效。");
        const bar = row(p);
        btn(bar, "填入默认值", () => { field.value = 5; });
        const save = btn(bar, "保存", async () => {
          const mb = field.valueAsNumber;
          if (!Number.isInteger(mb) || mb < 1 || mb > 50) return toast("请输入 1 至 50 的整数");
          save.disabled = true;
          try {
            const result = await call("upload_limit", { mb });
            if (result.mb !== mb) throw Error("设置未生效，请刷新后重试");
            if (p.isConnected) close();
            toast("单个附件上限已设为 " + mb + " MB");
          } finally { save.disabled = false; }
        }, "on");
      });
      $("bucketMode").onclick = () => run(() => navigate("files"));
      $("messageMode").onclick = () =>
        run(() => navigate("files", { byPost: true }));
      $("bucketStatus").onchange = () => run(query);
      $("searchBucket").onclick = () => run(query);
      $("bucketQ").onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) run(query);
      };
      function systemSettings(pack){
        const devices=pack.devices;
        if(!Array.isArray(devices))throw Error("请刷新后重试");
        const header=row(view);
        const intro=div(header,"","grow");
        el(intro,"h2","管理密钥");
        small(intro,pack.changed?"上次修改 "+time(pack.changed):"当前使用初始管理密钥");
        function exitHere(){
          if(saved()===key)forgetLocal();
          logout();
        }
        btn(header,"修改密钥",()=>{
          const p=pop("修改管理密钥");
          small(p,"使用 12–128 位英文、数字或符号，不含空格。保存后所有设备都需重新登录。");
          const fields=["新密钥","再次输入新密钥"].map((t)=>{
            const field=input(p,t,"",128);
            field.type="password";field.autocomplete="new-password";
            return field;
          });
          const save=btn(row(p),"保存并退出",async()=>{
            const [next,confirm]=fields.map(f=>f.value);

            if(!/^[!-~]{12,128}$/.test(next)||next.startsWith("lc_session_"))return toast("请按要求设置新密钥，不能以 lc_session_ 开头");

            if(next!==confirm)return toast("两次输入的新密钥不一致");
            save.disabled=true;
            try{
              await call("rotate",{next,confirmed:true});
              exitHere();toast("密钥已更新，请重新登录");
            }finally{save.disabled=false}
          },"on");
          fields[0].focus();
        },"on");
        const bar=row(view);
        el(bar,"h2","登录设备 · "+devices.length,"grow");
        function revoke(d){
          const p=pop(d?"注销此设备":"注销所有设备");
          div(p,d?"该浏览器下次请求时将需要重新登录。":"包括当前浏览器在内的所有管理凭证将失效。请先确认你记得管理密钥。");
          const b=btn(row(p),"确认注销",async()=>{
            b.disabled=true;
            try{
              await call(d?"revoke":"all",{device:d?.id,confirmed:true});
              if(!d||d.current){exitHere();toast("已注销");return}
              close();await query();toast("设备已注销");
            }finally{b.disabled=false}
          },"danger");
        }
        btn(bar,"注销所有设备",()=>revoke(null),"danger");
        small(view,"按浏览器登录凭证列出，同一设备可能有多条记录。时间为北京时间。");
        for(const d of devices){
          const agent=d.agent||"";
          const os=/Android/.test(agent)?"Android":/iPhone|iPad/.test(agent)?"iOS":/Windows/.test(agent)?"Windows":/Macintosh/.test(agent)?"macOS":/Linux/.test(agent)?"Linux":"未知系统";
          const browser=/Edg/.test(agent)?"Edge":/Firefox|FxiOS/.test(agent)?"Firefox":/Chrome|CriOS/.test(agent)?"Chrome":/Safari/.test(agent)?"Safari":"浏览器";
          const card=el(view,"article");card.style.cssText="padding:16px;overflow-wrap:anywhere;display:grid;gap:6px";
          const line=row(card);
          el(line,"strong",agent?os+" · "+browser:"旧版登录","grow");
          if(d.current)el(line,"span","当前设备","pill");
          if(d.temporary)el(line,"span","临时登录","pill");
          btn(line,"注销",()=>revoke(d));
          small(card,d.site||"未知站点");
          small(card,"登录 "+time(d.login)+" · 最近访问 "+time(d.seen));
        }
      }


      function storageList(pack) {
        if (!pack.rows) throw Error("暂时无法读取存储，请刷新重试");
        const g=pack.gc,history=pack.history||[];
        const cards=div(view,"","cards");
        const summary=[
          ["正常使用",pack.count-pack.unused,bytes(pack.bytes-pack.free)],
          ["未引用",pack.unused,bytes(pack.free)+" · 含保护期"],
        ];
        if(g)summary.push(["今日已回收",pack.today+" 个","北京时间"],["累计释放",bytes(g.space),g.total+" 个文件"]);
        for(const [label,value,detail] of summary){
          const item=el(cards,"article");
          small(item,label);el(item,"strong",value);small(item,detail);
        }
        if(g){
          const controls=row(view);
          const late=!g.checked||Date.now()-Date.parse(g.checked)>3900000;
          const last=history.find(x=>!x.n&&x.info!=="ok");
          const state=!g.enabled?"自动回收已暂停":late?"等待定时检查":last&&/HTTP|超时|仍存在|错误|未收到/.test(last.info)?"上次回收异常 · 自动重试":"自动回收已开启";
          small(controls,state+(g.checked?" · 最近检查 "+time(g.checked):"")+(g.enabled&&!late?" · 下次检查 "+time(new Date((Math.floor(Date.now()/3600000)+1)*3600000).toISOString()):""),"grow");
          const scan=btn(controls,"立即扫描",async()=>{
            scan.disabled=true;
            try{
              const result=await call("inventory",{gc:"scan"});
              if(!result.gc)throw Error("扫描未完成");
              toast("扫描完成，符合条件的文件将在后台回收");
              await query();
            }finally{scan.disabled=!g.enabled}
          });
          scan.disabled=!g.enabled;
          btn(controls,"清理记录",()=>{
            const p=pop("清理记录");
            small(p,"最近 30 天内的 30 条记录 · 按存储实际移除结果统计");
            if(!history.length)div(p,"暂无记录");
            for(const x of history){
              const r=row(p);small(r,time(x.at),"grow");
              div(r,x.info.replace(/ok/g,"已回收")+(x.n?" · "+x.n+" 个 · "+bytes(x.b):""));
            }
          });
          btn(controls,"清理设置",()=>{
            const p=pop("自动回收");
            const active=el(p,"select");options(active,[["on","开启自动回收"],["off","暂停自动回收"]],g.enabled?"on":"off");
            small(p,"未发出的上传文件保护期");
            const age=el(p,"select");options(age,[["30","30 分钟"],["60","1 小时"],["180","3 小时"],["1440","24 小时"]],String(g.minutes));
            small(p,"撤回、删除消息及销毁会话后，无其他消息引用的附件可直接回收。保护期只适用于未关联消息的上传。回收后无法恢复，不涉及头像。");
            btn(row(p),"保存",async()=>{
              const result=await call("inventory",{gc:"settings",enabled:active.value==="on",minutes:Number(age.value)});
              if(!result.gc)throw Error("保存失败");
              close();await query();toast("回收设置已更新");
            },"on");
          });
          small(view,"每小时整点扫描，整点后 3 分钟核验结果。撤回或删除后优先回收。未发出的上传保护 "+g.minutes+" 分钟，用户头像不参与清理。");
        }else small(view,"自动回收状态暂不可用");
        const h = row(view),
          chosen = new Map(),
          boxes = [];
        const move = (n) => {
          page += n;
          return load(params);
        };
        small(
          h,
          pack.total +
            " 个 · 第 " +
            (page + 1) +
            " / " +
            Math.max(1, Math.ceil(pack.total / 50)) +
            " 页",
          "grow",
        );
        btn(h, "上一页", () => move(-1)).disabled = !page;
        btn(h, "下一页", () => move(1)).disabled =
          (page + 1) * 50 >= pack.total;
        if (!pack.rows.length) return div(view, "没有匹配的文件", "empty");
        const actions = row(view);
        const all = btn(actions, "选中本页可清理文件", () => {
          const every = boxes.every((b) => b.checked);
          boxes.forEach((b) => {
            b.checked = !every;
            b.onchange();
          });
        });
        const clear = btn(
          actions,
          "清理选中",
          () => {
            const items = [...chosen.values()];
            if (!items.length) return;
            const p = pop("永久清理未引用文件");
            el(
              p,
              "p",
              "已选择 " +
                items.length +
                " 个文件，共 " +
                bytes(items.reduce((a, x) => a + x.bytes, 0)) +
                "。删除后无法恢复，未发送草稿或外部链接也可能失效。",
            );
            const groups = {};
            for (const x of items) {
              const type = fileKinds[x.kind] || "其他";
              groups[type] = (groups[type] || 0) + 1;
            }
            div(
              p,
              Object.entries(groups)
                .map(([k, v]) => k + " " + v + " 个")
                .join(" · "),
            );
            small(p, "此次只清理聊天文件，不会删除用户头像。");
            const details = el(p, "details");
            el(details, "summary", "查看待清理路径");
            items.forEach((x) => el(details, "p", x.path));
            const field = input(p, "输入「删除」确认");
            const line = row(p);
            btn(line, "取消", close);
            const yes = btn(
              line,
              "永久删除",
              async () => {
                if (field.value !== "删除") throw Error("请输入「删除」");
                if (working) return;
                working = true;
                modal
                  .querySelectorAll("button")
                  .forEach((b) => (b.disabled = true));
                try {
                  const res = await call("purge", {
                    ids: items.map((x) => x.id),
                    confirmed: "yes",
                  });
                  close();
                  toast("已清理 " + res.count + " 个文件");
                  await query();
                } finally {
                  working = false;
                  modal
                    .querySelectorAll("button")
                    .forEach((b) => (b.disabled = false));
                }
              },
              "danger",
            );
          },
          "danger",
        );
        function update() {
          clear.disabled = !chosen.size;
          clear.textContent = "清理选中 (" + chosen.size + ")";
          all.disabled = !boxes.length;
          all.textContent =
            chosen.size && chosen.size === boxes.length
              ? "取消全选"
              : "选中本页可清理文件";
        }
        const name = (x) => x.filename || x.path.split("/").pop();
        const preview = async (x) => {
          const p = pop("文件详情"),
            v = revision;
          el(
            p,
            "p",
            name(x) +
              "\n" +
              statuses[x.status] +
              " · " +
              bytes(x.bytes) +
              " · " +
              (x.mime || "未知格式") +
              "\n上传 " +
              time(x.created),
          );
          el(p, "p", x.path, "muted");
          if (x.post_key)
            small(p, "关联消息 #" + x.post_key + " · 请从「按消息查看」管理");
          const { url } = await call("object", { id: x.id });
          if (v !== revision) return;
          if (/^image\/(jpeg|png|webp|gif|avif)$/i.test(x.mime))
            el(p, "img").src = url;
          if (/^(audio|video)\//.test(x.mime)) {
            const m = el(p, x.mime.split("/")[0]);
            m.style.maxWidth = "100%";
            m.controls = true;
            m.src = url;
          }
          const a = el(p, "a", "打开原文件 · 链接有效期 90 秒", "accent");
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        };
        const add = table([
          "操作",
          "文件与类型",
          "占用空间",
          "引用状态",
          "上传时间",
          "所属会话",
          "发送者",
        ]);
        for (const x of pack.rows) {
          add([
            (td) => {
              if (["retry", "ready"].includes(x.status) && Date.now()-Date.parse(x.created)>600000) {
                const b = el(td, "input");
                b.type = "checkbox";
                b.setAttribute("aria-label", "选择文件 " + name(x));
                boxes.push(b);
                b.onchange = () => {
                  if (b.checked) chosen.set(x.id, x);
                  else chosen.delete(x.id);
                  update();
                };
              }
              btn(td, "查看", () => preview(x));
            },
            (td) => {
              div(td, name(x), "cut").title = x.path;
              small(
                td,
                (fileKinds[x.kind] || "其他") + " · " + (x.mime || "未知类型"),
              );
            },
            bytes(x.bytes),
            (td) => {
              const minutes=Math.ceil((Date.parse(x.created)+(g?.minutes||30)*60000-Date.now())/60000);
              const hint=g?.enabled?(x.status==="new"?" · 保护期剩 "+Math.max(0,minutes)+" 分钟":x.status==="ready"?" · 下次扫描":""):"";
              el(td,"span",statuses[x.status]+hint,"pill");
              if (x.post_key) small(td, "#" + x.post_key);
            },
            time(x.created),
            (td) => {
              div(td, title(x.rid), "cut");
              small(td, x.rid.slice(0, 8));
            },
            (td) => {
              div(td, nick(x.uid), "cut");
              small(td, x.uid.slice(0, 8));
            },
          ]);
        }
        update();
      }

      function botSummary(parent) {
        const block = div(parent, "", "bot-summary"),
          face = div(block, "", "bot-face"),
          info = div(block, "", "grow");
        LightBot.show(face, LightBot.avatar);
        el(info, "h2", LightBot.name);
        if (LightBot.bio) small(info, LightBot.bio, "cut").title = LightBot.bio;
        return face;
      }

      async function botAvatar(file) {
        if (!/^image\/(jpeg|png|webp|gif|avif|bmp)$/i.test(file.type))
          throw Error("请选择 JPG、PNG 或 WebP 等图片");
        const img = new Image(), url = URL.createObjectURL(file);
        try {
          img.src = url;
          await img.decode();
          const w = img.naturalWidth, h = img.naturalHeight,
            side = Math.min(w, h), size = Math.min(160, side),
            canvas = document.createElement("canvas");
          canvas.width = canvas.height = size;
          const ctx = canvas.getContext("2d");
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
          const webp = canvas.toDataURL("image/webp", 0.88);
          if (webp.startsWith("data:image/webp;base64,") && webp.length <= 48000) return webp;
          ctx.globalCompositeOperation = "destination-over";
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, size, size);
          for (const quality of [0.88, 0.7, 0.5]) {
            const jpeg = canvas.toDataURL("image/jpeg", quality);
            if (jpeg.startsWith("data:image/jpeg;base64,") && jpeg.length <= 48000) return jpeg;
          }
        } catch {
          throw Error("无法读取图片，请换一张再试");
        } finally {
          URL.revokeObjectURL(url);
        }
        throw Error("头像压缩失败，请换一张图片");
      }

      function editBotProfile() {
        const p = pop("机器人资料"), avatars = row(p),
          face = div(avatars, "", "bot-face bot-preview"),
          file = el(avatars, "input");
        p.classList.add("bot-editor");
        file.hidden = true;
        file.type = "file";
        file.accept = "image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp";
        const originalAvatar = LightBot.avatar;
        let avatar = originalAvatar;
        const choose = btn(avatars, "选择头像", () => file.click()),
          reset = btn(avatars, "恢复默认", () => preview(""));
        function preview(value) {
          avatar = value;
          LightBot.show(face, avatar);
          reset.disabled = !avatar;
        }
        preview(avatar);
        file.onchange = () => run(async () => {
          const image = file.files[0];
          if (!image) return;
          file.value = "";
          choose.disabled = reset.disabled = submit.disabled = true;
          try {
            const value = await botAvatar(image);
            if (p.isConnected) preview(value);
          } catch (e) {
            if (p.isConnected) toast(e.message);
          } finally {
            choose.disabled = submit.disabled = false;
            reset.disabled = !avatar;
          }
        });
        const name = input(p, "机器人名称", LightBot.name, 16);
        name.autocomplete = "off";
        name.setAttribute("aria-label", "机器人名称");
        small(name.parentElement, "1–16 个字，可用中文、英文字母、数字、下划线和短横线。");
        const bio = input(p, "简介", LightBot.bio, 200, true),
          count = small(bio.parentElement, "");
        bio.setAttribute("aria-label", "简介");
        bio.rows = 3;
        bio.oninput = () => {
          const n = Array.from(bio.value).length;
          count.textContent = n + " / 100";
          count.classList.toggle("red", n > 100);
        };
        bio.oninput();
        const submit = btn(p, "保存资料", async () => {
          if (working || submit.disabled) return;
          if (!/^[A-Za-z0-9\u3400-\u9fff_-]{1,16}$/.test(name.value) ||
              !/[A-Za-z0-9\u3400-\u9fff]/.test(name.value)) {
            name.focus();
            throw Error("名称须含中文、英文或数字，不能使用空格或 @");
          }
          if (Array.from(bio.value).length > 100) {
            bio.focus();
            throw Error("简介最多 100 字");
          }
          const bot_profile = { name: name.value, bio: bio.value };
          if (avatar !== originalAvatar) bot_profile.avatar = avatar;
          const controls = modal.querySelectorAll("button,input,textarea");
          working = true;
          controls.forEach((node) => node.disabled = true);
          try {
            const updated = await call("ai", { opts: { bot_profile } });
            if (!p.isConnected) return;
            if (!updated.bot_profile) throw Error("保存未确认，请刷新后重试");
            LightBot.apply(updated.bot_profile);
            close();
            toast("机器人资料已保存");
            await load(params, updated);
          } finally {
            working = false;
            controls.forEach((node) => node.disabled = false);
            reset.disabled = !avatar;
          }
        }, "primary");
      }

      function aiCenter(pack) {
        if (pack.bot_profile) LightBot.apply(pack.bot_profile);
        const g = pack.settings,
          config = pack.configs,
          aiRooms = data.rooms.filter((r) => !r.self && config[r.id]).sort(
            (a, b) => Number(b.kind === "hall") - Number(a.kind === "hall"),
          );
        const modes = {
          mention: "@ 或引用",
          keyword: "关键词",
          smart: "智能参与",
          all: "自动回复",
        };
        const tools = {
          chat: "文字回复",
          weather: "天气预报",
          file: "阅读文件",
          translate: "翻译",
          remind: "定时提醒",
          search: "联网搜索",
          vision: "图片识别",
          draw: "生成图片",
          skip: "智能跳过",
          help: "使用提示",
        };
        const panel = el(view, "article", "", "stack"),
          header = row(panel);
        botSummary(header);
        el(header, "span", g.enabled ? "运行中" : "全局暂停", "pill");
        const h = row(header);
        h.classList.add("bot-actions");
        btn(h, "机器人资料", editBotProfile);
        btn(
          h,
          "全局设置",
          () => {
            const p = pop("全局设置");
            function toggle(t, v) {
              const l = row(p);
              div(l, t, "grow");
              let a = el(l, "input");
              a.type = "checkbox";
              a.checked = v;
              a.setAttribute("aria-label", t);
              a.style.cssText = "width:20px;height:20px;accent-color:#83a5ff";
              return a;
            }
            const enabled = toggle("运行 " + LightBot.name, g.enabled),
              auto = toggle("根据对话自动选择工具", g.auto_tools);
            small(
              p,
              "关闭自动选择后，仍可通过快捷指令调用工具或带图提问。会话还需单独允许工具。",
            );
            const desc = input(
              p,
              "默认人设 · 会话单独设置时优先使用会话人设",
              g.persona,
              800,
              true,
            );
            desc.rows = 3;
            const features = g.features || {},
              edits = {};
            const section = (label) => {
              const z = el(p, "details");
              const h = el(z, "summary", label);
              h.style.cssText = "cursor:pointer;font-weight:600;padding:10px 0";
              return div(z, "", "stack");
            };
            const toolBox = section("单项工具与记忆");
            for (const [k, t] of Object.entries({
              weather: "Open-Meteo 天气",
              search: "联网搜索",
              backup: "Parallel 备用搜索",
              translate: "专用翻译",
              file: "文件阅读",
              draw: "生成图片",
              vision: "图片识别",
              remind: "定时提醒",
              memory: "滚动记忆摘要",
            })) {
              const v = toggle(t, features[k] !== false);
              toolBox.append(v.parentElement);
              edits[k] = v;
            }
            small(
              toolBox,
              "关闭提醒会暂停投递，重新开启时补发。关闭摘要后停止生成和使用，单个会话可重置记忆。",
            );
            const paramsBox = section("模型与任务参数");
            for (const [k, t, v, min, max, step] of [
              ["rounds", "单次工具步骤上限", 3, 1, 15, 1],
              ["judgeHistory", "智能参与参考消息数", 4, 1, 20, 1],
              ["temp", "回复随机度", 0.5, 0, 1, 0.1],
              ["tokens", "回复长度上限（Token）", 2000, 128, 3000, 1],
            ]) {
              const a = input(
                paramsBox,
                t + " · " + min + "–" + max,
                String(features[k] ?? v),
              );
              a.type = "number";
              a.min = min;
              a.max = max;
              a.step = step;
              edits[k] = a;
            }
            small(paramsBox, "判断能读取的消息数同时受会话上下文上限约束。");
            const box = section("自定义提示词");
            for (const [k, t] of Object.entries({
              router: "工具选择补充规则",
              summary: "摘要补充要求",
              judgePrompt: "智能参与判断规则",
            })) {
              const a = input(box, t, features[k] || "", 500, true);
              a.rows = 3;
              edits[k] = a;
            }
            function featureValues() {
              const obj = {...features};
              for (const [k, a] of Object.entries(edits)) {
                if (a.type === "number" && (!a.value || !a.validity.valid))
                  throw Error("请核对模型参数范围");
                obj[k] =
                  a.type === "checkbox"
                    ? a.checked
                    : a.type === "number"
                      ? Number(a.value)
                      : a.value;
              }
              return obj;
            }

            const rpm = input(p, "每人每分钟最多触发次数（1–60）", g.rpm);
            rpm.type = "number";
            rpm.min = 1;
            rpm.max = 60;
            small(p, "暂停会取消排队中的回复，保留各会话的设置。");
            const b = btn(
              p,
              "保存全局设置",
              async () => {
                if (!rpm.value || !rpm.validity.valid)
                  throw Error("请输入 1 至 60 的整数");
                b.disabled = true;
                try {
                  await call("ai", {
                    opts: {
                      enabled: enabled.checked,
                      auto: auto.checked,
                      persona: desc.value,
                      rpm: +rpm.value,
                      features: featureValues(),
                    },
                  });
                  close();
                  toast("全局设置已保存");
                  await query();
                } finally {
                  b.disabled = false;
                }
              },
              "primary",
            );
          },
          "primary",
        );
        small(
          panel,
          (g.auto_tools ? "自动选择工具" : "手动指令") +
            "　·　每人每分钟 " +
            g.rpm +
            " 次　·　已启用 " +
            aiRooms.filter((r) => config[r.id].enabled).length +
            " 个会话",
        );
        const templates = {"assistant": ["基础人设", "你是" + LightBot.name + "，轻聊中的 AI 助手。用用户的语言回答。"], "planning": ["工具选择", "天气优先用 weather，新闻和实时信息用 search。历史只用于补全地点、时间和指代，不继承之前的任务。用户追问漏掉的内容时只补充所问的内容。"], "result": ["工具结果整理", "根据以下工具结果回答，核对日期，资料不足时说明。不要假装执行其他动作。"], "weatherStyle": ["天气解读", "明确城市、目标日期、天气、温度和降水概率。区分预报与当前实况，按需给出出行建议。"], "paint": ["绘图提示词生成", "结合资料写一段适合绘画模型的具体画面提示词，限200字，不含私密信息。"], "paintStyle": ["绘图风格补充", ""], "photo": ["图片识别", "结合用户问题分析图片，只描述可见信息，不确定的地方请说明。"], "document": ["文件阅读", "以文件原文为依据，标明信息缺失，不推测未读取的部分。"], "translateStyle": ["备用翻译", "只返回译文，保留原文格式和专有名词。"], "refine": ["搜索词提炼", "结合上一步结果提取下一步公开检索关键词。"], "next": ["后续工具判断", "只在最新消息明确需要且任务尚未完成时追加工具。"], "participate": ["智能参与", "判断最新消息是否是需要助手参与的提问或请求。"], "memoryStyle": ["记忆摘要", "合并为不超过400字的事实摘要，保留关键结论和待办。"], "helpText": ["帮助回复", "可以直接问天气、搜索新闻、翻译、绘图、识图或读文件。也可以使用 /天气 深圳、/搜索 主题、/画图 描述。说“十分钟后提醒我喝水”可创建提醒，提醒在当前会话公开发送。"]};
        btn(h,"提示词",()=>{
          const p=pop(LightBot.name + " · 提示词管理");
          small(p,"作用于所有会话的新请求。会话人设优先于全局人设。日期、工具格式、隐私约束由系统追加。");
          const fields={}, f=g.features||{};
          const desc=input(p,"全局人设",g.persona,800,true);
          desc.rows=4;
          const extra={router:["工具选择补充规则",""],summary:["摘要补充要求",""],judgePrompt:["智能参与补充规则",""]};
          const filter=el(p,"input");filter.placeholder="查找提示词，如绘图、天气";
          const groups=[];
          for(const [id,[name,base]] of Object.entries({...templates,...extra})){
            const value=(id in extra?f[id]:f.templates?.[id])??base;
            const d=el(p,"details"), heading=el(d,"summary",name);
            d.style.cssText="padding:12px;border:1px solid #8884;border-radius:10px";
            heading.style.cursor="pointer";
            groups.push({d,name});
            const field=fields[id]=input(d,"",value,id in extra?500:1200,true);
            field.rows=4;field.style.width="100%";field.setAttribute("aria-label",name);
            const actions=row(d),status=small(actions,"","grow");
            field.oninput=()=>{status.textContent=field.value.length+" / "+field.maxLength;heading.textContent=name+(field.value!==base?" · 已自定义":"")};
            field.oninput();
            btn(actions,"恢复默认",()=>{field.value=base;field.oninput()});
            if(base)small(d,"默认 · "+base);
          }
          filter.oninput=()=>{for(const {d,name} of groups)d.hidden=!name.includes(filter.value.trim())};
          const submit=btn(p,"保存提示词",async()=>{
            const features={...f,templates:{}};
            for(const [id,field] of Object.entries(fields)){
              const text=field.value.trim();
              if(id in extra)features[id]=text;
              else if(text&&text!==templates[id][1])features.templates[id]=text;
            }
            submit.disabled=true;
            try{
              await call("ai",{opts:{enabled:g.enabled,auto:g.auto_tools,persona:desc.value,rpm:g.rpm,features}});
              if(p.isConnected)close();
              toast("提示词已保存");await query();
            }finally{submit.disabled=false}
          },"primary");
        });
        const directory = el(view, "article", "", "stack"),
          r = row(directory);
        el(r, "h2", "会话设置", "grow");
        const filter = el(r, "select");
        filter.setAttribute("aria-label", "会话类型");
        options(filter, [
          ["", "全部会话"],
          ["on", "已开启"],
          ["off", "未开启"],
          ["group", "群聊"],
          ["dm", "私聊"],
        ]);
        const find = el(directory, "input");
        find.type = "search";
        find.placeholder = "搜索会话名称或触发关键词";
        const list = div(directory, "", "ai-list");
        function render() {
          list.replaceChildren();
          for (const room of aiRooms) {
            const c = config[room.id];
            if (
              filter.value &&
              ![room.kind, c.enabled ? "on" : "off"].includes(filter.value)
            )
              continue;
            if (
              !(room.title + " " + (c.keywords || ""))
                .toLowerCase()
                .includes(find.value.trim().toLowerCase())
            )
              continue;
            const line = row(list),
              info = div(line, "", "grow");
            div(info, room.title, "cut");
            small(
              info,
              c.enabled
                ? (g.enabled ? modes[c.mode] : "已暂停") +
                    " · " +
                    (c.tools ? "工具开启" : "仅文字") +
                    " · 记忆 " +
                    c.history +
                    " 条"
                : "未开启",
            );
            btn(
              line,
              c.enabled ? "配置" : "开启设置",
              () => botPanel(room),
              c.enabled ? "on" : "",
            );
          }
          if (!list.childElementCount) div(list, "无匹配会话", "empty");
        }
        find.oninput = filter.onchange = render;
        render();
        const stats = el(view, "article", "", "stack");
        el(stats, "h2", "近 7 天 · 调用统计");
        const cards = div(stats, "", "cards");
        for (const [k, t] of Object.entries(tools)) {
          const rec = pack.totals.find((x) => x.tool === k) || {
              n: 0,
              failed: 0,
            },
            d = el(cards, "article");
          small(d, t);
          el(d, "strong", rec.n);
          if (rec.failed) small(d, rec.failed + " 次异常", "red");
        }
        const stepNames = {
          ...tools,
          plan: "意图分析",
          backup: "备用搜索",
          judge: "智能判断",
          memory: "摘要生成",
        };
        if (pack.usage?.length) {
          const block = el(view, "article", "", "stack");
          el(block, "h2", "接口调用 · 近 7 天");
          const max = Math.max(...pack.usage.map((d) => d.n));
          for (const d of pack.usage.sort((a, b) => b.n - a.n)) {
            const z = div(block),
              line = row(z);
            div(line, stepNames[d.name] || d.name, "grow");
            small(
              line,
              d.n +
                " 次 · 平均 " +
                (d.ms / 1000 / d.n).toFixed(1) +
                " 秒 · 异常 " +
                d.failed,
            );
            div(div(z, "", "meter")).style.width = (d.n / max) * 100 + "%";
          }
          small(block, "按执行步骤计数，重试和备用服务分别统计。");
        }
        const top = row(view);
        el(top,"h2","回复日志","grow");
        small(top,"近 7 天 · 最近 100 条 · 北京时间");
        const controls=row(view), roomSelect=el(controls,"select"), errors=el(controls,"select"), keyword=el(controls,"input");
        keyword.placeholder="搜索提问、回复、用户或消息编号";keyword.className="grow";
        options(roomSelect,[["","所有会话"],...[...new Set(pack.logs.map(x=>x.room))].map(id=>[id,title(id)])]);
        options(errors,[["","全部状态"],["fail","异常或降级"],["pending","处理中"],...Object.entries(tools)]);
        roomSelect.setAttribute("aria-label","筛选会话");errors.setAttribute("aria-label","筛选回复日志");
        const summary=small(view,"");
        const duration=(a,b)=>a&&b?Math.max(0,Date.parse(b)-Date.parse(a)):null;
        const seconds=n=>n==null?"—":(n/1000).toFixed(2)+" 秒";
        const failed=x=>x.reason||x.calls?.some(c=>c.error);
        function inspect(x){
          const p=pop("执行详情 · "+title(x.room));
          small(p,time(x.sent)+" · "+nick(x.sender)+" · #"+x.pid);
          const block=(label,text)=>{
            el(p,"h3",label);
            const n=div(p,text||"—");
            n.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;padding:12px;background:#8881;border-radius:10px";
          };
          block("用户原文",x.question||x.input_file||"消息已撤回或无正文");
          if(x.input_file)small(p,"附件 · "+x.input_file);
          small(p,"排队 "+seconds(duration(x.sent,x.started))+"　执行 "+seconds(duration(x.started,x.finished))+"　总计 "+seconds(duration(x.sent,x.finished)));
          if(x.reason)div(p,x.reason,"red");
          for(const [i,a] of (x.calls||[]).entries()){
            const z=row(p);
            div(z,(i+1)+" · "+(stepNames[a.name]||a.name),"grow");
            small(z,seconds(a.ms));
            if(a.error)small(z,a.error,"red");
            if(a.tools?.length)small(p,"计划 · "+a.tools.map(k=>stepNames[k]||k).join(" → "));
            if(a.filtered)small(p,"已跳过绘图 · "+a.filtered);
            if(a.bytes)small(p,"生成图片 · "+bytes(a.bytes));
            if(a.chars)small(p,"返回 "+a.chars+" 字符");
          }
          block("回复"+(x.answer_id?" #"+x.answer_id:""),x.answer||(!x.done?"正在处理":x.reason||"没有可显示的回复"));
          if(x.output_file)small(p,"输出附件 · "+x.output_file+" · "+bytes(x.output_bytes||0));
          else if(x.tool==="draw"&&x.answer_id)small(p,"当前消息未关联图片，可能已清理或生成失败。");
        }
        function logs(){
          while(summary.nextSibling)summary.nextSibling.remove();
          const search=keyword.value.trim().toLowerCase();
          const items=pack.logs.filter(x=>(!roomSelect.value||roomSelect.value===x.room)&&
            (!errors.value||(errors.value==="fail"?failed(x):errors.value==="pending"?!x.done:x.tool===errors.value||x.calls?.some(a=>a.name===errors.value)))&&
            [x.question,x.answer,x.pid,nick(x.sender),x.reason].join(" ").toLowerCase().includes(search));
          const times=items.map(x=>duration(x.sent,x.finished)).filter(v=>v!=null);
          summary.textContent=items.length+" 条 · 异常或降级 "+items.filter(failed).length+" · 平均总耗时 "+seconds(times.length?times.reduce((s,n)=>s+n,0)/times.length:null);
          if(!items.length)return div(view,"暂无匹配记录","empty");
          const add=table(["时间 / 会话","发言人 / 原文","执行步骤","回复或原因","总耗时"]);
          for(const x of items)add([
            td=>{div(td,time(x.sent));small(td,title(x.room))},
            td=>{small(td,nick(x.sender)+" · #"+x.pid);div(td,(x.question||x.input_file||"—").slice(0,100),"text")},
            td=>{div(td,tools[x.tool]||(!x.done?"处理中":"已取消"));small(td,(x.calls||[]).map(a=>stepNames[a.name]||a.name).join(" → ")||"—")},
            td=>{if(x.reason)div(td,x.reason,"red");div(td,(x.answer||"—").slice(0,130),"text");btn(td,"执行详情",()=>inspect(x))},
            seconds(duration(x.sent,x.finished))
          ]);
        }
        errors.onchange=roomSelect.onchange=keyword.oninput=logs;
        logs();
      }

      function dashboard() {
        const s = data.summary,
          c = div(view, "", "cards");
        for (const [k, v, h] of [
          ["消息总量", s.n, "日均 " + (s.n / days()).toFixed(1) + " 条"],
          ["发言用户", s.active, "共 " + data.people.length + " 位用户"],
          ["活跃会话", s.rooms, "共 " + data.rooms.length + " 个会话"],
          [
            "附件数量",
            s.files,
            bytes(s.bytes) + " · 图片 " + s.images + " / 音频 " + s.audio,
          ],
          [
            "撤回消息",
            s.recalled,
            "撤回率 " + ((100 * s.recalled) / (s.n || 1)).toFixed(1) + "%",
          ],
          [
            "全站文件空间",
            bytes(data.storage.bytes),
            data.storage.files + " 个对象 · 含待清理",
          ],
        ]) {
          const a = el(c, "article");
          small(a, k);
          el(a, "strong", v);
          small(a, h);
        }
        const g = div(view, "", "grid");
        function graph(hour) {
          const a = el(g, "article");
          el(a, "h2", hour ? "时段分布" : "每日发言量");
          const tip = small(
            a,
            hour ? "各小时累计消息数" : "绿色部分为附件消息 · 点击查看当天记录",
          );
          const wrap = div(a);
          wrap.style.overflowX = "auto";
          let bars = div(wrap, "", hour ? "bars hour" : "bars");
          const vals = Array.from({ length: hour ? 24 : days() }, (_, i) => {
            const day = new Date(Date.parse(params.start) + 86400000 * i)
              .toISOString()
              .slice(0, 10);
            return hour
              ? data.hourly.find((x) => +x.h === i) || { n: 0 }
              : data.daily.find((x) => x.day === day) || {
                  day,
                  n: 0,
                  files: 0,
                  active: 0,
                };
          });
          bars.style.minWidth = vals.length * 8 + "px";
          const max = Math.max(1, ...vals.map((x) => x.n));
          vals.forEach((x, i) => {
            const t =
              (hour ? i + " 时" : x.day) +
              " · " +
              x.n +
              " 条" +
              (hour ? "" : " · " + x.active + " 人 · " + x.files + " 个附件");
            const b = btn(bars, "", () => {
              if (hour) {
                tip.textContent = t;
                return;
              }
              $("start").value = $("end").value = x.day;
              return navigate("messages", {
                room: params.room,
                person: params.person,
              });
            });
            b.style.height = (100 * x.n) / max + "%";
            if (!x.n) b.style.opacity = 0.2;
            b.title = t;
            b.setAttribute("aria-label", t);
            b.onmouseenter = b.onfocus = () => (tip.textContent = t);
            if (x.files) el(b, "i").style.height = (100 * x.files) / x.n + "%";
          });
          let r = row(a);
          small(r, hour ? "00 时" : params.start, "grow");
          small(r, "峰值 " + Math.max(...vals.map((x) => x.n)));
          small(r, hour ? "23 时" : params.end);
        }
        graph(false);
        graph(true);
        const grid = div(view, "", "grid half");
        for (const user of [true, false]) {
          const a = el(grid, "article"),
            h = row(a),
            k = user ? "people" : "rooms";
          el(h, "h2", user ? "发言排行" : "活跃会话", "grow");
          btn(h, "查看全部", () =>
            navigate(
              k,
              user ? { room: params.room } : { person: params.person },
            ),
          );
          const list = div(a, "", "rank"),
            items = data[k].filter((x) => x.n).slice(0, 8);
          if (!items.length) div(list, "暂无发言", "empty");
          items.forEach((x, i) => {
            let b = btn(list, "", () =>
                navigate("messages", {
                  room: user ? params.room : x.id,
                  person: user ? x.id : params.person,
                }),
              ),
              r = row(b);
            div(r, i + 1 + "　" + (user ? x.nick : x.title), "grow cut");
            small(r, x.n + " 条 · " + (x.n / days()).toFixed(1) + "/天");
            div(div(b, "", "meter")).style.width =
              (x.n / items[0].n) * 100 + "%";
          });
        }
        btn(view, "全站待发送 " + data.due + " 条定时消息　→", () =>
          navigate("due"),
        );
      }
      function table(head) {
        const box = div(view, "", "surface"),
          t = el(div(box, "", "scroll"), "table"),
          r = el(el(t, "thead"), "tr");
        head.forEach((h) => el(r, "th", h));
        const body = el(t, "tbody");
        return (cells) => {
          const tr = el(body, "tr");
          for (const x of cells) {
            const td = el(tr, "td");
            if (typeof x === "function") x(td);
            else td.textContent = x ?? "—";
          }
        };
      }
      function csv(p, cols, rows) {
        btn(
          p,
          ["people", "rooms"].includes(tab) ? "导出 CSV" : "导出本页 CSV",
          () => {
            let text = [cols, ...rows]
              .map((r) =>
                r
                  .map((v) => {
                    let s = String(v ?? "");
                    return (
                      '"' +
                      (/^\s*[=+@-]/.test(s) ? "'" : "") +
                      s.replaceAll('"', '""') +
                      '"'
                    );
                  })
                  .join(","),
              )
              .join("\r\n");
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob(["\ufeff", text], { type: "text/csv" }),
            );
            a.download = tabs[tab] + "-" + today() + ".csv";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          },
        );
      }
      async function manageAsk(action,extra={}){
        await call("ask_manage",{do:action,...extra});close();await load(fields())
      }
      function forumAdmin(d){
        const wrap=div(view,"","surface");wrap.style.padding="16px";
        const h=row(wrap);
        small(h,"内容 "+d.total+" · 图片 "+d.files+" · 举报 "+d.reports+" · 24 小时 AI 调用 "+d.calls,"grow");
        btn(h,LightBot.name + "设置",()=>{
          const p=pop("社区 AI");
          const a=el(p,"select");options(a,[["1","开启"],["0","关闭"]],d.config.ai?"1":"0");
          const n=input(p,"每人 24 小时次数（0–100）",String(d.config.quota));n.type="number";
          btn(p,"保存",()=>manageAsk("config",{quota:+n.value,ai:a.value==="1"}),"on")
        });
        const bars=row(wrap);bars.style.alignItems="end";
        let max=Math.max(1,...d.trend.map(x=>x.n));
        for(const v of d.trend){
          const b=div(bars,"","grow");b.style.minWidth="30px";
          small(b,v.n);div(b).style.cssText="height:"+Math.max(2,v.n/max*70)+"px;background:#609cf7;border-radius:4px";
          small(b,v.day.slice(5))
        }
        const tools=row(wrap),q=input(tools,"查找作者、内容或话题",params.q);
        btn(tools,"搜索",()=>{page=0;return load({q:q.value})},"on");
        btn(tools,"上一页",()=>{page--;return load({q:params.q})}).disabled=!page;
        btn(tools,"下一页",()=>{page++;return load({q:params.q})}).disabled=d.entries?.length!==40;
        if(!d.entries?.length)return div(view,"暂无内容","empty");
        const add=table(["内容","作者","互动状态","时间","管理"]);
        const kinds={question:"问题",answer:"回答",moment:"动态",article:"文章",poll:"投票",comment:"评论"};
        for(const x of d.entries){
          add([kinds[x.kind]+" · "+(x.title||x.body).slice(0,55),x.ai?LightBot.name:x.nick||"已注销",[(x.featured?"精选":""),(x.locked?"关闭":""),x.reports?"举报 "+x.reports:""].join(" "),time(x.born),td=>btn(td,"管理",()=>{
           const p=pop("轻问 · #"+x.id),post=x.id;
           const t=input(p,"标题",x.title,150),b=input(p,"正文",x.body,32000,true),tags=input(p,"话题",x.tags,150);
           if(x.reports)div(p,"举报原因 · "+x.reports);
           const actions=row(p);
           if(!x.ai)btn(actions,"保存",()=>manageAsk("edit",{post,title:t.value,body:b.value,tags:tags.value}),"on");
           btn(actions,x.featured?"取消精选":"置顶精选",()=>manageAsk("feature",{post}));
           btn(actions,x.locked?"恢复回复":"关闭回复",()=>manageAsk("lock",{post}));
           if(x.reports)btn(actions,"处理完毕",()=>manageAsk("clear",{post}));
           if(x.author)btn(actions,x.muted?"解除社区禁言":"社区禁言",()=>manageAsk("mute",{person:x.author}));
           btn(actions,"查看原文",()=>window.open("./index.html#post/"+post,"_blank","noopener"));
           btn(actions,"删除",()=>{const box=pop("确认永久删除");div(box,"关联的所有回答与评论也会删除。");btn(box,"确认删除",()=>manageAsk("delete",{post}),"danger")},"danger")
          },"on")])
        }
      }
      function temporaryAdmin(d){
        const rows=d.active||[],h=row(view);
        small(h,"临时会话 "+rows.length+" · 附件 "+(rows.reduce((n,v)=>n+Number(v.bytes),0)/1048576).toFixed(2)+" MB","grow");
        btn(h,"销毁记录",()=>{const p=pop("最近 30 天 · 最多 100 条");for(const x of d.history||[])div(p,[time(x.at),x.kind==="dm"?"私聊":"群聊",x.messages+" 条消息",(x.bytes/1024).toFixed(1)+" KB"].join(" · "));if(!d.history?.length)div(p,"暂无记录")});
        const add=table(["会话","成员","创建","最后发言","预计销毁","消息","附件","操作"]);
        for(const x of rows)add([x.kind==="dm"?"临时私聊":x.title,x.members,time(x.created),time(x.latest),time(x.expires),x.n,x.files+" 个 · "+(x.bytes/1024).toFixed(1)+" KB",p=>btn(p,"提前销毁",()=>{
           const box=pop("销毁临时会话");div(box,"所有成员的消息及关联附件将被清理，无法恢复。");
           btn(box,"确认销毁",async()=>{await call("temp_end",{room:x.id});close();await query()},"danger")
        },"danger")])
      }


      let guestFilter="all";
      function guestPanel(){
        const {rules,users,history}=data.life;
        const list=Object.values(users||{}), expired=list.filter(g=>Date.parse(g.expires)<=Date.now());
        const panel=div(view,"","surface");panel.style.padding="14px";
        const head=row(panel),ttl=n=>n%60?n+" 分钟":n/60+" 小时";
        small(head,"游客 "+list.length+" · 已到期 "+expired.length+" · "+(rules.enabled?"每 5 分钟检查":"自动清理已暂停"),"grow");
        const filters=row(panel);
        for(const [id,label] of [["all","全部"],["member","正式"],["guest","游客"],["due","到期"],["kept","受保护"]]){
          btn(filters,label,()=>{guestFilter=id;view.replaceChildren();directory()},guestFilter===id?"on":"");
        }
        small(panel,"游客未发言 "+ttl(rules.active)+" 后注销 · 临时私聊 "+rules.dm_hours+" 小时 · 临时群默认 "+rules.group_hours+" 小时");
        const bar=row(panel);
        btn(bar,"清理设置",()=>{
          const p=pop("临时身份与会话");
          const sw=el(p,"select");options(sw,[["on","自动清理游客"],["off","暂停清理游客"]],rules.enabled?"on":"off");
          const active=input(p,"游客未发言期限（分钟）",rules.active),dm=input(p,"临时私聊续期（小时）",rules.dm_hours);
          active.type=dm.type="number";
          small(p,"临时群默认期限");
          const grp=el(p,"select");options(grp,[["1","1 小时"],["24","24 小时"],["168","7 天"]],String(rules.group_hours));
          small(p,"未发言从加入起算。缩短有效期可能导致游客、私聊及其创建的临时群在下一轮清理时销毁。");
          btn(p,"保存设置",async()=>{
            await call("guest_rules",{active:+active.value,dm:+dm.value,grp:+grp.value,enabled:sw.value==="on"});close();await query();
          },"on");
        });
        btn(bar,"清理记录",()=>{
          const p=pop("游客清理记录");
          small(p,"最近 90 天 · 最多 100 条");
          for(const x of history||[])div(p,time(x.at)+" · #"+x.handle+" · "+x.reason+" · "+(x.manual?"手动":"自动"));
          if(!history?.length)div(p,"暂无清理记录");
        });
        btn(bar,"清理到期游客",()=>{
          const targets=expired.slice(0,100);
          const p=pop("清理到期游客");
          div(p,"本次检查以下 "+targets.length+" 个账号，删除后不可恢复。重新发言的账号会跳过。");
          small(p,targets.map(x=>"#"+x.handle).join(" · "));
          btn(p,"确认清理",async()=>{
            const out=await call("guest_clean",{targets:targets.map(x=>x.uid)});
            close();await query();toast("已清理 "+out.count+" 个游客");
          },"danger");
        }).disabled=!expired.length;
      }
      function directory() {
        if(tab==="people")guestPanel();
        const u = tab === "people",
          items = data[tab].filter(x=>{
            if(!u||guestFilter==="all")return true;
            const g=data.life.users?.[x.id];
            return guestFilter==="member"?!x.guest:guestFilter==="guest"?x.guest:guestFilter==="due"?Date.parse(g?.expires)<=Date.now():!!g?.protected;
          }).filter((x) =>
            [x.nick, x.handle, x.account, x.title, x.id]
              .join(" ")
              .toLowerCase()
              .includes((params.q || "").toLowerCase()),
          );
        const h = row(view);
        small(h, "共 " + items.length + " 项 · 日期仅影响发言统计", "grow");
        const sort = el(h, "select");
        options(sort, [
          ["", "发言最多"],
          ["latest", "最近发言"],
          [u ? "registered" : "created", "最新创建"],
          [u ? "files" : "members", u ? "附件最多" : "成员最多"],
        ]);
        const cols = u
          ? [
              "昵称",
              "编号",
              "账号",
              "发言或起算时间","预计清理","清理类别",
              "发言",
              "日均",
              "活跃天数",
              "附件",
              "撤回",
              "最近发言",
              "注册时间",
            ]
          : [
              "名称",
              "类型",
              "成员",
              "发言",
              "发言人数",
              "最近发言",
              "创建时间",
            ];
        const cells = (x) =>
          u
            ? [
                x.nick,
                x.handle,
                x.account || (x.guest ? "游客" : "邮箱账号"),
                ...((g)=>g?[time(g.seen),g.protected||(!data.life.rules.enabled?"已暂停":time(g.expires)),g.rich?"已发言":"未发言"]:["—","—","—"])(data.life.users?.[x.id]),
                x.n,
                (x.n / days()).toFixed(1),
                x.active_days,
                x.files,
                x.recalled,
                time(x.latest),
                time(x.registered),
              ]
            : [
                x.title,
                x.self ? "文件传输助手" : { dm: "私聊", group: "群聊", hall: "大厅" }[x.kind],
                x.members,
                x.n,
                x.speakers,
                time(x.latest),
                time(x.created),
              ];
        csv(h, cols, items.map(cells));
        function draw() {
          while (h.nextSibling) h.nextSibling.remove();
          if (!items.length) return div(view, "未找到匹配项", "empty");
          const add = table(["操作", ...cols]);
          for (const x of [...items].sort((a, b) =>
            sort.value
              ? typeof a[sort.value] === "number"
                ? b[sort.value] - a[sort.value]
                : String(b[sort.value] || "").localeCompare(
                    String(a[sort.value] || ""),
                  )
              : 0,
          )) {
            add([
              (td) => {
                btn(td, "管理", () => (u ? profile(x) : roomPanel(x)), "on");
                const g=u&&data.life.users?.[x.id];
                if(g)btn(td,g.keep?"取消保留":"永久保留",async()=>{
                  const change=async()=>{await call("guest_keep",{person:x.id,keep:!g.keep});close();await query()};
                  if(!g.keep)return change();
                  const p=pop("取消保留");div(p,"若已超过期限，该游客可能在下次检查时被清理。");btn(p,"确认取消",change,"danger");
                });
                btn(td, "记录", () =>
                  navigate(
                    "messages",
                    u
                      ? { person: x.id, room: params.room }
                      : { room: x.id, person: params.person },
                  ),
                );
              },
              ...cells(x),
            ]);
          }
        }
        sort.onchange = draw;
        draw();
      }
      function input(p, k, v = "", max = 100, multi = false) {
        let n = el(el(p, "label", k), multi ? "textarea" : "input");
        n.value = v || "";
        n.maxLength = max;
        return n;
      }
      async function save(op, args) {
        if (working) return;
        working = true;
        const b = modal.querySelectorAll("button");
        b.forEach((x) => (x.disabled = true));
        try {
          const result = await call(op, { ...args, confirmed: "yes" });
          if(op==="detach")await call("inventory",{gc:"scan"}).catch(()=>null);
          close();
          toast(labels[op] + "成功 · " + result.count + " 项");
          selected.clear();
          page = 0;
          await load(params);
        } finally {
          working = false;
          b.forEach((x) => (x.disabled = false));
        }
      }
      function check(op, args, info, type = false) {
        const p = pop(labels[op]);
        el(p, "p", info);
        const field = type
          ? input(p, "输入「删除」确认，此操作无法撤销")
          : null;
        const r = row(p);
        btn(r, "取消", close);
        btn(
          r,
          "确认" + labels[op],
          () => {
            if (field && field.value !== "删除") throw Error("请输入「删除」");
            return save(op, args);
          },
          "danger",
        );
      }

      const botId = "00000000-0000-4000-8000-00000000b07a";
      async function botPanel(r) {
        if (r.self) return;
        const admin = true;
        const request = (opts) =>
          admin
            ? call("assistant", { room: r.id, opts })
            : get(api.rpc("ch_ai_config", { r: r.id, opts }));
        const cfg = await request(null),
          p = pop(LightBot.name + " · MemOS"),
          privatePair = r.kind === "dm" && !cfg.direct;
        const note = (t) => {
          const a = document.createElement("div");
          a.className = admin ? "muted" : "hint";
          a.style.cssText =
            "font-size:13px;line-height:1.65;overflow-wrap:anywhere";
          a.textContent = t;
          p.append(a);
          return a;
        };
        const modes = {
          mention: "仅 @ 或引用回复",
          keyword: "关键词、@ 或引用",
          smart: "智能判断是否参与",
          all: "自动回复每条消息",
        };
        note(
          (cfg.enabled ? "已开启 · " + modes[cfg.mode] : "尚未开启") +
            "　" +
            (admin ? r.title : title(r)),
        ).style.color = "#739eff";
        if (!cfg.running) note(LightBot.name + "已由后台全局暂停。");
        if (!admin && cfg.enabled) {
          const bar = document.createElement("div");
          bar.style.cssText = "display:flex;gap:6px;flex-wrap:wrap";
          p.append(bar);
          for (const t of [
            "@" + LightBot.name,
            ...(cfg.tools ? ["/搜索", "/画图", "/识图"] : []),
            "/帮助",
          ]) {
            btn(
              bar,
              t,
              () => {
                if (room !== r.id) return;
                close();
                draft.setSelectionRange(0, 0);
                insert((t === "@" + LightBot.name ? t : "@" + LightBot.name + " " + t) + " ");
              },
              "sub",
            );
          }
          if (cfg.tools && cfg.auto)
            note(
              "可以直接问天气、新闻，或描述想画的图片，" + LightBot.name + "会按需要选择工具。",
            );
          if (cfg.tools)
            note("识图时附带图片或引用图片消息。搜索结果会附上来源链接。");
        }
        if (!admin && !cfg.direct) btn(p, "单独和" + LightBot.name + "聊天", botChat, "sub");
        note(
          privatePair
            ? "双人私聊仅处理明确 @" + LightBot.name + " 或引用它的消息，不读取历史。回复双方可见。"
            : "触发后，消息及设定范围内的近期对话会交给 MemOS，启用记忆后会生成摘要。开启工具后，搜索词、附件和译文请求会交给对应服务。",
        );
        if (!cfg.editable) {
          note(
            r.kind === "hall"
              ? "公共大厅由后台管理员配置。"
              : "请联系群主调整机器人设置。",
          );
          return;
        }
        const controls = {};
        function add(k, label, type = "text", max = 0) {
          const l = document.createElement("label");
          l.textContent = label;
          l.style.cssText =
            "display:flex;gap:6px;flex-direction:column;font-size:13px";
          const a = document.createElement(
            type === "select"
              ? "select"
              : type === "area"
                ? "textarea"
                : "input",
          );
          a.style.cssText =
            "max-width:100%;width:100%;padding:9px;border-radius:8px;color:inherit;background:var(--panel,rgba(128,128,128,.12));border:1px solid #838ca950";
          if (type === "select")
            for (const [id, v] of Object.entries(modes))
              a.add(new Option(v, id));
          else if (type !== "area") a.type = type;
          if (type === "checkbox") {
            l.style.cssText =
              "display:flex;align-items:center;justify-content:space-between;cursor:pointer";
            a.style.cssText = "width:18px;height:18px;accent-color:#527bfa";
            a.checked = !!cfg[k];
          } else a.value = cfg[k] ?? "";
          if (type === "number") {
            a.min = k === "history" ? 0 : 2;
            a.max = max;
          } else if (max) a.maxLength = max;
          controls[k] = a;
          l.append(a);
          p.append(l);
          return a;
        }
        add("enabled", "在本会话启用 " + LightBot.name, "checkbox");
        if (!privatePair) {
          const mode = add("mode", "回复方式", "select"),
            kw = add("keywords", "触发关键词 · 逗号分隔", "text", 300);
          mode.onchange = () =>
            (kw.parentElement.style.display = ["keyword", "smart"].includes(
              mode.value,
            )
              ? "flex"
              : "none");
          mode.onchange();
          add("history", "上下文消息数 · 0 至 20", "number", 20);
        }
        add("cooldown", "每人回复间隔 · 2 至 600 秒", "number", 600);
        add("tools", "工具权限 · 天气、搜索、文件、图片、翻译", "checkbox");
        if (!privatePair) {
          const prompt = add("prompt", "角色与回复风格", "area", 800);
          prompt.placeholder = "例如，回答简短，给出具体步骤";
          add("reset", "从现在起重新记忆", "checkbox");
        }
        note(
          "保存将取消此会话中尚未完成的 AI 回复。重置记忆不会删除聊天记录。",
        );
        const saveBot = btn(
          p,
          "保存设置",
          async () => {
            const opts = {
              mode: "mention",
              history: 0,
              prompt: "",
              keywords: "",
            };
            for (const [k, a] of Object.entries(controls)) {
              if (a.type === "number" && (!a.value || !a.validity.valid))
                return toast("请检查数字范围");
              opts[k] = a.type === "checkbox" ? a.checked : a.value;
            }
            saveBot.disabled = true;
            try {
              await request(opts);
              close();
              toast(LightBot.name + "设置已保存");
              if (tab === "ai") await query();
            } finally {
              saveBot.disabled = false;
            }
          },
          admin ? "primary" : "primary",
        );
      }

      function profile(x) {
        if (x.id === botId) {
          const d = pop("机器人资料");
          const face = botSummary(d);
          LightBot.load().then(() => {
            if (d.isConnected) LightBot.show(face, LightBot.avatar);
          }).catch(() => {});
          small(d, "系统账号 · 可在「AI 机器人」中修改资料。");
          btn(d, "查看发言", () => navigate("messages", { person: botId }));
          return;
        }
        const p = pop("用户资料 · #" + x.handle),
          person = x.id;
        small(
          p,
          (x.account || (x.guest ? "游客" : "邮箱账号")) +
            " · 注册 " +
            time(x.registered) +
            " · 最近登录 " +
            time(x.login),
        );
        const name = input(p, "昵称", x.nick, 30),
          bio = input(p, "个人简介", x.bio, 100, true);
        btn(
          p,
          "保存资料",
          () => {
            if (!name.value.trim()) throw Error("请填写昵称");
            return save("profile", {
              person,
              nick: name.value.trim(),
              bio: bio.value,
            });
          },
          "primary",
        );
        let r = row(p);
        btn(r, "发言趋势", () => navigate("stats", { person }));
        btn(r, "附件", () => navigate("files", { person }));
        btn(r, "定时消息", () => navigate("due", { person }));
        if (x.avatar)
          btn(p, "清除头像", () =>
            check("reset_avatar", { person }, x.nick + " 将恢复默认头像"),
          );
        const owned = data.rooms.filter((a) => a.owner_id === person);
        if (owned.length) {
          small(p, "删除前请移交群聊");
          owned.forEach((a) => btn(p, a.title, () => roomPanel(a)));
        } else if (x.account || x.guest)
          btn(
            p,
            "删除账号",
            () =>
              check(
                "delete_user",
                { person, handle: x.handle },
                "永久删除 " +
                  x.nick +
                  " #" +
                  x.handle +
                  " 的账号、成员关系和待发任务。历史消息保留，发言者显示为已注销。",
                true,
              ),
            "danger",
          );
      }
      async function roomPanel(x) {
        const p = pop(x.title),
          room = x.id,
          g = x.kind === "group",
          v = revision;
        if (!x.self) btn(p, LightBot.name + " · AI 助手设置", () => botPanel(x), "on");
        small(
          p,
          "创建 " +
            time(x.created) +
            " · " +
            x.members +
            " 人" +
            (x.expires ? " · 到期 " + time(x.expires) : ""),
        );
        if (x.kind !== "dm") {
          const name = input(p, "名称", x.title, 48),
            announcement = input(p, "公告", x.announcement, 500, true);
          btn(
            p,
            "保存会话",
            () => {
              if (!name.value.trim()) throw Error("名称不能为空");
              return save("edit_room", {
                room,
                title: name.value.trim(),
                announcement: announcement.value,
              });
            },
            "primary",
          );
        }
        const r = row(p);
        btn(r, "发言趋势", () => navigate("stats", { room }));
        btn(r, "附件", () => navigate("files", { room }));
        if (g) {
          btn(r, "重置邀请", () => check("rotate", { room }, "旧邀请码将失效"));
          btn(
            r,
            "解散群聊",
            () =>
              check(
                "dissolve",
                { room, title: x.title },
                "解散「" + x.title + "」并永久删除群内消息和成员关系。",
                true,
              ),
            "danger",
          );
        }
        el(p, "h3", "成员与移出名单");
        const members = await call("members", { room });
        if (v !== revision) return;
        for (const m of members) {
          const person = m.id,
            owner = person === x.owner_id,
            h = row(div(p, "", "item"));
          div(
            h,
            nick(person) +
              (owner ? " · 群主" : "") +
              (m.muted ? " · 已禁言" : ""),
            "grow",
          );
          const action = (op) =>
            btn(h, labels[op], () =>
              check(
                op,
                { room, person },
                x.title + " · " + nick(person) + " #" + people[person]?.handle,
              ),
            );
          if (m.banned) action("unban");
          else {
            action(m.muted ? "unmute" : "mute");
            if (g && !owner) {
              if (!m.muted) action("transfer");
              action("kick");
            }
          }
        }
      }

      function detail(x) {
        const p = pop(title(x.room)),
          v = revision;
        small(
          p,
          nick(x.sender) +
            " · " +
            time(x.sent || x.due) +
            (x.expires ? " · 到期 " + time(x.expires) : ""),
        );
        el(p, "p", x.recalled ? "已撤回" : x.body);
        if (x.filename && !x.recalled)
          btn(
            p,
            x.filename + " · " + bytes(x.bytes) + " · 获取文件",
            async () => {
              const { url } = await call("link", { post: x.post_key });
              if (v !== revision) return;
              if (/^image\/(jpeg|png|gif|webp|avif)$/i.test(x.mime))
                el(p, "img").src = url;
              if (/^audio\//.test(x.mime)) {
                const audio = el(p, "audio");
                audio.controls = true;
                audio.src = url;
              }
              const a = el(p, "a", "打开附件 · 链接有效期 90 秒", "accent");
              a.target = "_blank";
              a.rel = "noopener noreferrer";
              a.href = url;
            },
          );
      }
      function review(rows, scope) {
        if (!rows.length) throw Error("请选择记录");
        const file = tab === "files",
          dates = rows.map((x) => time(x.sent)).sort();
        check(
          file ? "detach" : "erase",
          { ids: rows.map((x) => x.post_key) },
          scope +
            " · " +
            rows.length +
            " 条\n" +
            dates[0] +
            " 至 " +
            dates.at(-1) +
            "\n" +
            new Set(rows.map((x) => x.room)).size +
            " 个会话 · " +
            new Set(rows.map((x) => x.sender)).size +
            " 位发送者 · 附件 " +
            bytes(rows.reduce((n, x) => n + (x.bytes || 0), 0)) +
            "\n" +
            [
              params.person && nick(params.person),
              params.room && title(params.room),
              params.q,
            ]
              .filter(Boolean)
              .join(" / ") +
            "\n" +
            (file
              ? "仅移除附件，保留消息文字。"
              : "永久删除整条消息及关联附件。") +
            "开启自动回收后，无其他消息引用的原文件将永久清理。",
          true,
        );
      }
      function listing({ rows, total }) {
        const audit = tab === "audit",
          due = tab === "due",
          file = tab === "files",
          list = !audit && !due,
          h = row(view);
        h.classList.add("tableActions");
        small(
          h,
          total +
            " 条 · 第 " +
            (page + 1) +
            " / " +
            Math.max(1, Math.ceil(total / 40)) +
            " 页",
          "grow",
        );
        const move = (n) => {
          page += n;
          return load(params);
        };
        btn(h, "上一页", () => move(-1)).disabled = !page;
        btn(h, "下一页", () => move(1)).disabled = (page + 1) * 40 >= total;
        if (!rows.length) return div(view, "暂无匹配记录", "empty");
        const cols = audit
          ? ["操作时间", "操作", "数量", "对象编号"]
          : [
              "会话",
              "发言人",
              due ? "计划发送" : "发送时间",
              "内容",
              ...(due ? [] : ["文件", "大小", "状态"]),
            ];
        const values = (x) =>
          audit
            ? [time(x.at), labels[x.action] || x.action, x.amount, x.target]
            : [
                title(x.room),
                nick(x.sender),
                time(x.sent || x.due),
                x.recalled ? "" : x.body,
                ...(due
                  ? []
                  : [
                      x.filename,
                      x.filename ? bytes(x.bytes) : "",
                      x.recalled ? "已撤回" : x.edited ? "已编辑" : "正常",
                    ]),
              ];
        csv(h, cols, rows.map(values));
        let sync;
        if (list) {
          const actions = row(view),
            boxes = [];
          btn(actions, "全选 / 取消本页", () => {
            let all = boxes.every((b) => b.checked);
            boxes.forEach((b) => {
              b.checked = !all;
              b.onchange();
            });
          });
          const del = btn(
            actions,
            "",
            () => review([...selected.values()], "已勾选"),
            "danger",
          );
          sync = () => {
            del.textContent = "删除选中 (" + selected.size + ")";
            del.disabled = !selected.size;
          };
          sync();
          btn(
            actions,
            file ? "按筛选删除附件" : "按筛选删除消息",
            async () => {
              const t = ticket,
                resp = await call("preview", {
                  ...params,
                  category: params.category || (file ? "file" : ""),
                });
              if (t !== ticket) return;
              if (resp.total > 1000)
                throw Error("超过 1000 条，请缩小日期范围分批操作");
              review(resp.rows, "全部筛选结果（跨页）");
            },
            "danger",
          );
          small(actions, "以已查询的范围为准 · 单次最多 1000 条");
          sync.boxes = boxes;
        }
        const add = table(audit ? cols : ["操作", ...cols]);
        for (const x of rows) {
          const vals = values(x);
          if (audit) {
            add(vals);
            continue;
          }
          vals[3] = (td) => div(td, x.recalled ? "已撤回" : x.body, "text");
          add([
            (td) => {
              if (list) {
                const box = el(td, "input");
                box.type = "checkbox";
                box.setAttribute("aria-label", "选择消息 " + x.post_key);
                box.checked = selected.has(x.post_key);
                sync.boxes.push(box);
                box.onchange = () => {
                  if (box.checked) selected.set(x.post_key, x);
                  else selected.delete(x.post_key);
                  sync();
                };
              }
              btn(td, x.filename ? "查看附件" : "详情", () => detail(x));
              btn(
                td,
                due ? "取消发送" : "删除",
                () =>
                  due
                    ? check(
                        "cancel",
                        { item: x.id },
                        title(x.room) +
                          " · " +
                          nick(x.sender) +
                          "\n" +
                          time(x.due) +
                          "\n" +
                          x.body,
                      )
                    : review([x], "单条记录"),
                "danger",
              );
            },
            ...vals,
          ]);
        }
      }
      let idle;
      function touch() {
        clearTimeout(idle);
        idle = setTimeout(() => {
          if (key && !working && !remembered) logout();
        }, 1800000);
      }
      for (const e of ["keydown", "pointerdown", "wheel"])
        document.addEventListener(e, touch, { passive: true });
      window.addEventListener("pagehide", () => {
        clearTimeout(idle);
        logout();
      });
