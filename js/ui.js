/* 界面框架：导航、顶栏、弹窗、事件、开局 */
(function () {
  const G = window.G;
  G.actions = {};
  G.page = "dashboard";
  G.pageParam = null;
  G._modalStack = [];
  G._evtQueue = [];
  G._evtOpen = false;

  // ---------- Toast ----------
  G.toast = function (msg, ms) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const d = G.el("div", "toast", G.esc(msg));
    root.appendChild(d);
    setTimeout(() => {
      d.style.transition = "opacity .25s";
      d.style.opacity = "0";
      setTimeout(() => d.remove(), 260);
    }, ms || 2200);
  };

  // ---------- Modal ----------
  G.modal = function (opts) {
    const root = document.getElementById("modal-root");
    const mask = G.el("div", "modal-mask");
    const box = G.el("div", "modal" + (opts.wide ? " wide" : ""));
    const head = G.el("div", "modal-head");
    head.innerHTML = `<h3>${G.esc(opts.title || "")}</h3>`;
    const close = G.el("button", "modal-close", "×");
    head.appendChild(close);
    const body = G.el("div", "modal-body");
    if (opts.html) body.innerHTML = opts.html;
    box.appendChild(head);
    box.appendChild(body);
    let foot = null;
    if (opts.buttons && opts.buttons.length) {
      foot = G.el("div", "modal-foot");
      for (const b of opts.buttons) {
        const btn = G.el("button", "btn " + (b.cls || "ghost"), G.esc(b.label));
        btn.onclick = () => {
          const r = b.onClick ? b.onClick(body) : undefined;
          if (r !== false) G.closeModal(mask);
        };
        foot.appendChild(btn);
      }
      box.appendChild(foot);
    }
    mask.appendChild(box);
    const closeFn = () => G.closeModal(mask);
    close.onclick = closeFn;
    if (opts.maskClose !== false) {
      mask.addEventListener("click", (e) => { if (e.target === mask) closeFn(); });
    }
    root.appendChild(mask);
    G._modalStack.push({ mask, onClose: opts.onClose });
    if (opts.onOpen) opts.onOpen(body);
    return { mask, body, close: closeFn };
  };

  G.closeModal = function (mask) {
    const idx = G._modalStack.findIndex((m) => m.mask === mask);
    if (idx >= 0) {
      const m = G._modalStack[idx];
      G._modalStack.splice(idx, 1);
      m.mask.remove();
      if (m.onClose) m.onClose();
    } else {
      mask.remove();
    }
  };
  G.closeTopModal = function () {
    const m = G._modalStack[G._modalStack.length - 1];
    if (m) G.closeModal(m.mask);
  };

  // ---------- 事件弹窗 ----------
  G.showEvent = function (ev) {
    G._evtQueue.push(ev);
    if (!G._evtOpen) G._nextEvent();
  };

  G._nextEvent = function () {
    const ev = G._evtQueue.shift();
    if (!ev) {
      G._evtOpen = false;
      return;
    }
    G._evtOpen = true;
    const wasPaused = G.game.time.paused;
    G.game.time.paused = true;
    const icons = G.EVENT_ICONS || {};
    const html = `
      <div class="event-icon">${icons[ev.type] || icons.default || ""}</div>
      <div class="event-desc">${G.esc(ev.desc)}</div>
      <div class="event-opts"></div>`;
    const m = G.modal({
      title: ev.title,
      html,
      maskClose: false,
      onOpen: (body) => {
        const box = body.querySelector(".event-opts");
        ev.options.forEach((opt, i) => {
          const o = G.el("div", "event-opt");
          o.innerHTML = `<div class="t">${G.esc(opt.label)}</div>${opt.desc ? `<div class="d">${G.esc(opt.desc)}</div>` : ""}`;
          o.onclick = () => {
            G.applyEventOption(ev, i);
            G.closeModal(m.mask);
            if (!wasPaused) G.game.time.paused = false;
            G.updateTopbar();
            if (G.refreshView) G.refreshView();
            setTimeout(G._nextEvent, 120);
          };
          box.appendChild(o);
        });
      },
    });
  };

  // ---------- 舆论事件弹窗 ----------
  G.showPublicOpinion = function (op) {
    const wasPaused = G.game.time.paused;
    G.game.time.paused = true;
    if (op.major) {
      G.showMajorOpinion(op, wasPaused);
      return;
    }
    const eraText = op.year < 2015 ? "此时网络尚不发达，消息主要在本地流传，传播较慢"
      : op.year < 2023 ? "网络传播迅速，消息很快扩散到全市乃至全省"
        : "自媒体时代，消息在短时间内被大量转发，舆论迅速发酵";
    const m = G.modal({
      title: "舆论事件",
      maskClose: false,
      html: `<div class="event-icon">论</div>
        <div class="event-desc">${G.esc(op.desc)}

${eraText}。若处理不当，学校声誉将受到严重影响。</div>
        <div class="event-opts">
          <div class="event-opt" data-o="0"><div class="t">置之不理</div><div class="d">任其发酵，声誉将在约 ${op.days} 天内持续下降（总计约 ${op.totalLoss} 点）</div></div>
          <div class="event-opt" data-o="1"><div class="t">出面解释</div><div class="d">发布声明，立即损失约 ${op.immediate} 点声誉，但能大幅减轻后续影响</div></div>
          <div class="event-opt" data-o="2"><div class="t">压制消息热度</div><div class="d">50% 成功：热度大幅下降、影响变小；失败：热度反弹，影响更大</div></div>
        </div>`,
      onOpen: (body) => {
        body.querySelectorAll(".event-opt").forEach((el) => {
          el.onclick = () => {
            const o = +el.dataset.o;
            if (o === 0) {
              op.response = "ignore";
              G.addLog(`学校对「${op.title}」未作回应，舆论持续发酵`, "danger");
            } else if (o === 1) {
              op.response = "explain";
              G.game.reputation = G.clamp(G.game.reputation - op.immediate, 0, 100);
              G.addLog(`学校就「${op.title}」发布声明，声誉损失 ${op.immediate} 点`, "warn");
            } else {
              op.response = "suppress";
              const success = Math.random() < 0.5;
              op.suppressSuccess = success;
              if (success) {
                op.dailyLoss = Math.round(op.dailyLoss * 0.3 * 10) / 10;
                const cost = Math.round(op.immediate * 0.15);
                G.game.reputation = G.clamp(G.game.reputation - cost, 0, 100);
                G.addLog(`学校设法压制「${op.title}」的热度，舆论迅速降温`, "success");
                if (G.game.stats) G.game.stats.suppressSuccess = (G.game.stats.suppressSuccess || 0) + 1;
              } else {
                op.dailyLoss = Math.round(op.dailyLoss * 1.8 * 10) / 10;
                op.days += 3;
                const cost = Math.round(op.immediate * 0.1);
                G.game.reputation = G.clamp(G.game.reputation - cost, 0, 100);
                G.game.announcements = G.game.announcements || [];
                G.game.announcements.unshift({ day: G.game.time.day, t: "舆论升级", c: `压制「${op.title}」未能奏效，消息热度反而大幅上升。`, showDays: 7, violation: true });
                if (G.game.announcements.length > 60) G.game.announcements.length = 60;
                G.addLog(`压制「${op.title}」失败，舆论进一步升级`, "danger");
              }
            }
            G.closeModal(m.mask);
            if (!wasPaused) G.game.time.paused = false;
            G.updateTopbar();
            if (G.refreshView) G.refreshView();
          };
        });
      },
    });
  };

  G.showMajorOpinion = function (op, wasPaused) {
    const g = G.game;
    const m = G.modal({
      title: "重大事件",
      maskClose: false,
      html: `<div class="event-icon">重</div>
        <div class="event-desc">${G.esc(op.desc)}</div>
        <div class="event-desc" style="color:var(--red)">网络热度迅速攀升，若处理不当，学校声誉可能在一夜之间损失九成。</div>
        <div class="event-opts">
          <div class="event-opt" data-o="0"><div class="t">赔偿并妥善处理</div><div class="d">支付约 200 万元赔偿与善后，声誉损失约 35%</div></div>
          <div class="event-opt" data-o="1"><div class="t">拒绝赔偿</div><div class="d">家长将诉诸司法程序，声誉可能损失九成以上，并面临罚款</div></div>
        </div>`,
      onOpen: (body) => {
        body.querySelectorAll(".event-opt").forEach((el) => {
          el.onclick = () => {
            const o = +el.dataset.o;
            if (o === 0) {
              g.money -= 200;
              g.reputation = G.clamp(g.reputation * 0.65, 0, 100);
              op.response = "settle";
              op.finished = true;
              G.addLog(`学校与「${op.studentName}」家属达成赔偿协议，舆论逐渐平息`, "warn");
            } else {
              g.money -= 80;
              g.reputation = G.clamp(g.reputation * 0.1, 0, 100);
              op.response = "court";
              op.elapsed = 0;
              op.days = 2;
              op.dailyLoss = Math.max(2, Math.round(g.reputation * 0.15));
              g.announcements = g.announcements || [];
              g.announcements.unshift({ day: g.time.day, t: "司法程序", c: `「${op.studentName}」事件进入司法程序，学校面临诉讼与舆论的双重压力。`, showDays: 30, violation: true });
              G.addLog(`学校拒绝赔偿，事件进入司法程序，声誉遭受重创`, "danger");
            }
            G.closeModal(m.mask);
            if (!wasPaused) g.time.paused = false;
            G.updateTopbar();
            if (G.refreshView) G.refreshView();
          };
        });
      },
    });
  };

  // ---------- 成就 ----------
  G.showAchToast = function (a) {
    const root = document.getElementById("ach-toast-root");
    if (!root) return;
    const t = G.TIER_INFO[a.tier];
    const el = document.createElement("div");
    el.className = "ach-toast";
    el.style.background = t.bg;
    el.style.borderColor = t.border;
    el.innerHTML = `<div class="ach-ic">${G.ICONS.merit}</div><div><div class="ach-name" style="color:${t.color}">成就达成 · ${G.esc(a.name)}</div><div class="ach-desc">${G.esc(a.desc)}</div></div>`;
    root.appendChild(el);
    requestAnimationFrame(() => setTimeout(() => el.classList.add("show"), 20));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 350);
    }, 3000);
  };

  G.showAchievements = function () {
    const g = G.game;
    const groups = ["common", "rare", "epic"];
    const html = groups.map((k) => {
      const info = G.TIER_INFO[k];
      const list = G.ACHIEVEMENTS.filter((a) => a.tier === k);
      const got = list.filter((a) => g.achievements[a.id]).length;
      return `<div style="margin-bottom:16px">
        <div class="row between" style="margin-bottom:8px"><b style="color:${info.color}">${info.n}成就</b><span class="mini">${got}/${list.length}</span></div>
        <div class="grid g2">${list.map((a) => {
          const owned = !!g.achievements[a.id];
          return `<div class="ach-card ${owned ? "owned" : ""}" style="background:${owned ? info.bg : "#f3f0e8"};border-color:${owned ? info.border : "#ddd3bd"}">
            <div class="ach-card-name" style="color:${owned ? info.color : "#9a9282"}">${owned ? G.ICONS.merit : G.ICONS.default} ${G.esc(a.name)}</div>
            <div class="ach-card-desc">${G.esc(a.desc)}</div>
          </div>`;
        }).join("")}</div>
      </div>`;
    }).join("");
    G.modal({ title: "成就", wide: true, html, buttons: [{ label: "关闭", cls: "ghost" }] });
  };

  // ---------- 顶栏 ----------
  G.updateMusicFloat = function () {
    const el = document.getElementById("music-float");
    if (!el) return;
    if (!G.game) { el.classList.remove("show"); return; }
    const st = G.radioPlayState ? G.radioPlayState(G.game.time.day, G.game.time.minute) : null;
    if (!st) { el.classList.remove("show"); return; }
    el.classList.add("show");
    const fmt = (sec) => Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
    if (st.gap) {
      el.innerHTML = `<span class="mf-song">下一首准备中…</span><span class="mf-prog">${Math.max(0, Math.ceil(st.remain))}s</span>`;
      return;
    }
    el.innerHTML = `<span class="mf-song">《${G.esc(st.song.song)}》</span><span class="mf-who">${G.esc(st.song.cls)} · ${G.esc(st.song.name)}</span><span class="mf-prog">${fmt(st.played)}/${fmt(st.total)}</span>`;
  };

  G.updateTopbar = function () {
    const g = G.game;
    if (!g) return;
    const t = g.time;
    const dateEl = document.getElementById("clock-date");
    const timeEl = document.getElementById("clock-time");
    if (dateEl) dateEl.textContent = G.fmtDate(t.day, true);
    if (timeEl) timeEl.textContent = G.fmtClock(t.minute) + ":" + String(Math.floor(((t.acc || 0) * 60) % 60)).padStart(2, "0");
    const moneyEl = document.getElementById("stat-money");
    if (moneyEl) {
      moneyEl.textContent = G.fmtMoney(g.money * 10000) + "元";
      moneyEl.style.color = g.money < 0 ? "var(--red)" : "";
    }
    const repEl = document.getElementById("stat-rep");
    if (repEl) repEl.textContent = Math.round(g.reputation) + " · " + G.reputationLabel(g.reputation);
    const sp = document.getElementById("speed-label");
    if (sp) sp.textContent = (t.paused ? "暂停" : (G.SPEEDS[t.speedIndex] + "x"));
    const pb = document.getElementById("btn-pause");
    if (pb) pb.textContent = t.paused ? "继续" : "暂停";
    const nameEl = document.getElementById("school-name");
    if (nameEl) nameEl.textContent = g.cfg.name;
    const subEl = document.getElementById("school-sub");
    if (subEl) {
      const t2 = G.dateFromDay(t.day);
      const sy = G.schoolYearOf(t.day);
      subEl.textContent = `${g.cfg.prov} · ${g.cfg.city === g.cfg.prov ? "" : g.cfg.city + " · "}${sy}-${sy + 1}学年`;
    }
    // 按钮状态
    const sb = document.getElementById("btn-slow");
    const fb = document.getElementById("btn-fast");
    if (sb) sb.disabled = t.speedIndex <= 0;
    if (fb) fb.disabled = t.speedIndex >= G.SPEEDS.length - 1;
  };

  G.changeSpeed = function (delta) {
    const t = G.game.time;
    t.speedIndex = G.clamp(t.speedIndex + delta, 0, G.SPEEDS.length - 1);
    G.updateTopbar();
  };

  G.togglePause = function () {
    G.game.time.paused = !G.game.time.paused;
    G.updateTopbar();
  };

  // ---------- 导航 ----------
  const NAV = [
    { k: "dashboard", n: "总览", i: "dashboard" },
    { k: "map", n: "地图", i: "map" },
    { k: "notice", n: "公告", i: "notice" },
    { k: "weather", n: "天气", i: "weather" },
    { k: "school", n: "校园", i: "school" },
    { k: "campus", n: "活动", i: "activity" },
    { k: "students", n: "学生", i: "students" },
    { k: "needs", n: "需求", i: "needs" },
    { k: "teachers", n: "教师", i: "teachers" },
    { k: "logistics", n: "后勤", i: "logistics" },
    { k: "leaders", n: "领导", i: "leaders" },
    { k: "sep" },
    { k: "recruit", n: "招生", i: "recruit" },
    { k: "gaokao", n: "高考", i: "gaokao" },
    { k: "facilities", n: "设施", i: "facilities" },
    { k: "plan", n: "教学", i: "plan" },
    { k: "events", n: "事件", i: "events" },
    { k: "about", n: "关于", i: "about" },
  ];
  G.NAV = NAV;

  G.renderNav = function () {
    const nav = document.getElementById("sidebar");
    nav.innerHTML = "";
    for (const it of NAV) {
      if (it.k === "sep") {
        nav.appendChild(G.el("div", "nav-sep"));
        continue;
      }
      const d = G.el("div", "nav-item" + (G.page === it.k ? " active" : ""));
      d.innerHTML = `<span class="ico">${(G.ICONS && G.ICONS[it.i]) || G.ICONS.default}</span><span>${it.n}</span>`;
      d.onclick = () => G.nav(it.k);
      nav.appendChild(d);
    }
  };

  G.nav = function (page, param) {
    G.page = page;
    G.pageParam = param === undefined ? null : param;
    G.renderNav();
    G.refreshView(true);
    document.getElementById("view").scrollTop = 0;
  };

  G.refreshView = function (force) {
    const v = document.getElementById("view");
    if (!v || !G.game) return;
    const p = G.pages[G.page];
    if (!p) return;
    const st = v.scrollTop;
    let html;
    try {
      html = p.render();
    } catch (e) {
      console.error(e);
      html = `<div class="empty">页面渲染出错：${G.esc(e.message)}</div>`;
    }
    v.innerHTML = `<div class="page-head"><h1>${G.esc(p.title)}</h1><div class="desc">${p.desc || ""}</div></div>` + html;
    if (p.afterRender) {
      try { p.afterRender(v); } catch (e) { console.error(e); }
    }
    if (!force) v.scrollTop = st;
    G.updateTopbar();
  };

  // 事件委托
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    const fn = G.actions[act];
    if (fn) {
      e.preventDefault();
      try {
        fn(el, el.dataset, e);
      } catch (err) {
        console.error(err);
        G.toast("操作失败：" + err.message);
      }
    }
  });
  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-change]");
    if (!el) return;
    const fn = G.actions[el.dataset.change];
    if (fn) fn(el, el.dataset, e);
  });

  // ---------- 开局流程 ----------
  G.showSetup = function () {
    const root = document.getElementById("setup-root") || (() => {
      const d = G.el("div", "");
      d.id = "setup-root";
      document.body.appendChild(d);
      return d;
    })();
    const hasSave = G.hasSave();
    root.innerHTML = "";
    const wrap = G.el("div", "setup");
    wrap.innerHTML = `
      <div class="setup-inner">
        <h1>高中校长模拟器</h1>
        <div class="lead">从 2000 年 7 月 1 日到 2050 年 6 月 30 日，经营一所高中五十年。</div>
        <div class="card">
          <h2>开始一场新的办学</h2>
          <div class="steps">
            <div class="step on"><b>第一步</b>选择立校地点</div>
            <div class="step"><b>第二步</b>确定学校名称</div>
          </div>
          <div class="row" style="margin-bottom:10px">
            <label class="fld" style="flex:1;min-width:120px"><span>省份</span>
              <select id="sp-prov"></select></label>
            <label class="fld" style="flex:1;min-width:120px"><span>地级市</span>
              <select id="sp-city"></select></label>
            <label class="fld" style="flex:1;min-width:120px"><span>县 / 区</span>
              <select id="sp-county"></select></label>
          </div>
          <div class="card" style="background:var(--panel2);margin-bottom:12px">
            <div class="row between" style="margin-bottom:8px">
              <div>
                <div class="mini">学校名称</div>
                <div class="preview-name" id="sp-preview">—</div>
              </div>
              <label class="checkline"><input type="checkbox" id="sp-prefix" checked> 使用地名前缀</label>
            </div>
            <input type="text" id="sp-name" maxlength="16" placeholder="请输入学校名，例如：第一中学" value="第一中学">
            <div class="hint" id="sp-hint" style="margin-top:6px"></div>
          </div>
          <div class="btn-row">
            <button class="btn" id="sp-start" style="flex:1">创建学校，开始游戏</button>
          </div>
          ${hasSave ? `<div class="btn-row" style="margin-top:10px"><button class="btn ghost" id="sp-continue">继续上次游戏</button><button class="btn red sm" id="sp-clear">删除存档</button></div>` : ""}
        </div>
        <div class="hint" style="text-align:center;margin-top:10px">数据来源：全国行政区划边界、历年高考分数线、农历节日与重大事件。</div>
      </div>`;
    root.appendChild(wrap);

    const pv = wrap.querySelector("#sp-prov");
    const ct = wrap.querySelector("#sp-city");
    const cn = wrap.querySelector("#sp-county");
    const nameInput = wrap.querySelector("#sp-name");
    const prefix = wrap.querySelector("#sp-prefix");
    const preview = wrap.querySelector("#sp-preview");
    const hint = wrap.querySelector("#sp-hint");

    const provs = window.GEO.provinces.slice().sort((a, b) => a.code.localeCompare(b.code));
    pv.innerHTML = provs.map((p) => `<option value="${p.code}">${p.n}</option>`).join("");
    // 默认选河南（人口大省，戏剧性强）
    const defIdx = provs.findIndex((p) => p.n === "河南省");
    pv.selectedIndex = defIdx >= 0 ? defIdx : 0;

    function citiesOf(provCode) {
      let list = G.citiesOfProvince(provCode);
      if (!list.length) {
        const p = G.findProvince(provCode);
        list = [{ n: p.n, code: p.code }];
      }
      return list;
    }

    function updatePreview() {
      const cname = (cn.selectedOptions[0] || {}).text || "";
      const base = cname.replace(/(自治县|自治旗|县|区|市|旗)$/, "");
      const nm = nameInput.value.trim() || "第一中学";
      preview.textContent = prefix.checked ? base + nm : nm;
      hint.textContent = prefix.checked
        ? "将使用「" + base + "」作为地名前缀"
        : "不添加地名前缀";
    }

    function fillCities() {
      const cs = citiesOf(pv.value);
      ct.innerHTML = cs.map((c) => `<option value="${c.code}">${c.n}</option>`).join("");
      fillCounties();
    }
    function fillCounties() {
      let list = G.countiesOfCity(ct.value);
      if (!list.length && pv.value) list = G.countiesOfProvince(pv.value);
      // 去掉"不统计"
      list = list.filter((c) => c.n !== "不统计");
      cn.innerHTML = list.map((c) => `<option value="${c.code}">${c.n}</option>`).join("");
      updatePreview();
    }

    pv.onchange = fillCities;
    ct.onchange = fillCounties;
    cn.onchange = updatePreview;
    nameInput.oninput = updatePreview;
    prefix.onchange = updatePreview;
    fillCities();

    wrap.querySelector("#sp-start").onclick = () => {
      const provCode = pv.value, cityCode = ct.value, countyCode = cn.value;
      if (!countyCode) { G.toast("请选择立校地点"); return; }
      const prov = G.findProvince(provCode);
      const city = G.findCity(cityCode) || prov;
      const county = G.findCounty(countyCode);
      if (!county) { G.toast("地点数据有误"); return; }
      const g = G.newGame({
        province: prov.n, city: city.n, county: county.n,
        provCode, cityCode, countyCode,
        name: nameInput.value.trim() || "第一中学",
        usePrefix: prefix.checked,
      });
      G.game = g;
      wrap.remove();
      G.beginPlay();
    };
    if (hasSave) {
      wrap.querySelector("#sp-continue").onclick = () => {
        const g = G.loadGame();
        if (!g) { G.toast("存档读取失败"); return; }
        G.game = g;
        wrap.remove();
        G.beginPlay(true);
      };
      wrap.querySelector("#sp-clear").onclick = () => {
        G.confirm("确定删除存档？此操作不可恢复。", () => {
          G.clearSave();
          wrap.remove();
          G.showSetup();
        });
      };
    }
  };

  G.confirm = function (msg, onOk) {
    G.modal({
      title: "确认",
      html: `<div style="font-size:13.5px">${G.esc(msg)}</div>`,
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "确定", cls: "red", onClick: () => { onOk && onOk(); } },
      ],
    });
  };

  G.beginPlay = function (isContinue) {
    const root = document.getElementById("setup-root");
    if (root) root.remove();
    document.getElementById("loading").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    if (!isContinue) {
      // 初始化当年（2000-07-01 招生开启）
      if (G.game.time.day === G.dayFromDate(2000, 7, 1)) {
        G.onNewDay(G.game.time.day);
      }
      G.addLog("学校成立，百废待兴。请先招聘教师与后勤，并设定招生分数线。", "info");
      G.toast("学校成立！请前往「教师」「后勤」一键招齐人员");
    }
    G.page = "dashboard";
    G.renderNav();
    G.refreshView(true);
    G.updateTopbar();
    G.startLoop();
    G.startUiLoop();
    G.saveGame(true);
  };

  G.startUiLoop = function () {
    if (G._uiTimer) return;
    G._uiTimer = setInterval(() => {
      if (!G.game) return;
      G.updateTopbar();
      G.updateMusicFloat();
    }, 150);
    // 页面数据刷新（仅总览与地图之外的安全刷新）
    if (G._pageTimer) clearInterval(G._pageTimer);
    const viewEl = document.getElementById("view");
    if (viewEl && !viewEl._scrollBound) {
      viewEl._scrollBound = true;
      viewEl.addEventListener("scroll", () => {
        G._scrolling = true;
        clearTimeout(G._scrollTimer);
        G._scrollTimer = setTimeout(() => { G._scrolling = false; }, 900);
      }, { passive: true });
    }
    G._pageTimer = setInterval(() => {
      if (!G.game) return;
      if (G._evtOpen || G._modalStack.length) return;
      if (G._scrolling) return;
      if (G.page === "dashboard") G.refreshView();
    }, 2600);
    // 自动存档
    if (G._saveTimer) clearInterval(G._saveTimer);
    G._saveTimer = setInterval(() => {
      if (G.game) G.saveGame(true);
    }, 45000);
  };

  G.showGameEnd = function () {
    const g = G.game;
    G.modal({
      title: "五十年办学历程",
      wide: true,
      html: `
        <div style="font-size:13.5px;line-height:1.8">
          <p><b>${G.esc(g.cfg.name)}</b> 走过了半个世纪。</p>
          <div class="kv"><span class="k">累计毕业生</span><span class="v">${g.stats.grads} 人</span></div>
          <div class="kv"><span class="k">累计一本</span><span class="v">${g.stats.ben1} 人</span></div>
          <div class="kv"><span class="k">累计本科</span><span class="v">${g.stats.ben2} 人</span></div>
          <div class="kv"><span class="k">985 录取</span><span class="v">${g.stats.top985} 人</span></div>
          <div class="kv"><span class="k">最终声誉</span><span class="v">${Math.round(g.reputation)} · ${G.reputationLabel(g.reputation)}</span></div>
          <div class="kv"><span class="k">资金</span><span class="v">${G.fmtMoney(g.money * 10000)} 元</span></div>
        </div>`,
      buttons: [{ label: "继续观览", cls: "ghost" }],
    });
  };

  // 学生详情
  G.showStudent = function (id) {
    const s = G.game.students.find((x) => x.id === +id);
    if (!s) return;
    const t = G.dateFromDay(G.game.time.day);
    const subs = s.subj || G.SUBJECTS;
    const full = subs.reduce((a, b) => a + G.SUBJECT_FULL[b], 0);
    const psyIdx = G.psychIndex(s.psych);
    const rows = subs.map((sub) => {
      const v = s.sc[sub] || 0;
      const fullS = G.SUBJECT_FULL[sub];
      return `<div class="kv"><span class="k">${sub}</span><span class="v mono">${G.fmtScore(v)} / ${fullS}</span></div>`;
    }).join("");
    const hist = (s.hist || []).slice(-18);
    const statusPills = [
      s.status === "在读" ? "green" : s.status === "休学" ? "purple" : s.status === "请假" ? "orange" : "red",
    ];
    G.modal({
      title: s.name + " 的学生档案",
      wide: true,
      html: `
        <div class="grid g2">
          <div>
            <div class="kv"><span class="k">性别</span><span class="v">${s.gender}</span></div>
            <div class="kv"><span class="k">年龄</span><span class="v">${G.ageOf(s, t.y)} 岁</span></div>
            <div class="kv"><span class="k">年级</span><span class="v">高${["一","二","三"][s.grade-1] || "—"} · ${s.cls || "未分班"}</span></div>
            <div class="kv"><span class="k">状态</span><span class="v"><span class="pill ${statusPills[0]}">${s.status}</span>${s.repeat ? ' <span class="pill purple">复读生</span>' : ''}</span></div>
            ${s.repeat ? `<div class="kv"><span class="k">复读</span><span class="v">第 ${s.repeatCount} 次${s.lastGaokao ? `，上次高考 ${s.lastGaokao.score} 分` : ""}</span></div>` : ""}
            <div class="kv"><span class="k">住宿</span><span class="v">${s.boarding ? "住校" : "走读"}</span></div>
            <div class="kv"><span class="k">入学中考成绩</span><span class="v">${G.fmtScore(s.midScore != null ? s.midScore : s.ab)} 分</span></div>
            <div class="kv"><span class="k">行为分</span><span class="v">${s.behaviorScore == null ? 100 : s.behaviorScore} ${(() => { const d = G.disciplineLabel(s.behaviorScore == null ? 100 : s.behaviorScore); return d ? ` <span class="pill ${d.cls}">${d.n}</span>` : ""; })()}</span></div>
            <div class="kv"><span class="k">性格</span><span class="v">${G.personalityOf(s).n} <span class="mini">${G.esc(G.personalityOf(s).desc)}</span></span></div>
            <div class="kv"><span class="k">分科</span><span class="v">${s.stream ? (s.stream === "phys" ? "物理类（"+s.subj.slice(3).join("、")+"）" : "历史类（"+s.subj.slice(3).join("、")+"）") : "未选科（高一第一学期）"}</span></div>
            <div class="kv"><span class="k">想上的大学</span><span class="v">${G.esc(s.wantU || "尚未确定")}</span></div>
            <div class="kv"><span class="k">想选的专业</span><span class="v">${G.esc(s.wantM || "尚未确定")}</span></div>
          </div>
          <div>
            <div class="mini" style="margin-bottom:4px">心理状态：<span style="color:${G.PSYCH_COLOR[psyIdx]}">${G.PSYCH_LEVELS[psyIdx]}</span> ${s.depressLock ? '（抑郁状态，极难恢复）' : ''}</div>
            <div class="bar r" style="margin-bottom:10px"><i style="width:${Math.round(s.psych)}%;background:${G.PSYCH_COLOR[psyIdx]}"></i></div>
            <div class="mini" style="margin-bottom:4px">健康状态：${G.healthLabel(s)}</div>
            <div class="bar g" style="margin-bottom:10px"><i style="width:${Math.round(s.health)}%"></i></div>
            <div class="mini" style="margin-bottom:4px">学习压力：${Math.round(s.stress)}</div>
            <div class="bar y" style="margin-bottom:10px"><i style="width:${Math.round(s.stress)}%"></i></div>
            <div class="mini" style="margin-bottom:4px">饮食需求：${Math.round((s.needs && s.needs.food) || 100)}</div>
            <div class="bar ${(s.needs && s.needs.food) < 25 ? "r" : "g"}" style="margin-bottom:6px"><i style="width:${Math.round((s.needs && s.needs.food) || 100)}%"></i></div>
            <div class="mini" style="margin-bottom:4px">睡眠需求：${Math.round((s.needs && s.needs.sleep) || 100)}</div>
            <div class="bar ${(s.needs && s.needs.sleep) < 25 ? "r" : "g"}" style="margin-bottom:6px"><i style="width:${Math.round((s.needs && s.needs.sleep) || 100)}%"></i></div>
            <div class="mini" style="margin-bottom:4px">休息需求：${Math.round((s.needs && s.needs.rest) || 100)}</div>
            <div class="bar ${(s.needs && s.needs.rest) < 25 ? "r" : "g"}" style="margin-bottom:6px"><i style="width:${Math.round((s.needs && s.needs.rest) || 100)}%"></i></div>
            <div class="mini" style="margin-bottom:4px">如厕需求：${Math.round((s.needs && s.needs.toilet) || 100)}</div>
            <div class="bar ${(s.needs && s.needs.toilet) < 25 ? "r" : "g"}"><i style="width:${Math.round((s.needs && s.needs.toilet) || 100)}%"></i></div>
            <div class="hint" style="margin-top:8px">学习效率受心理与健康影响。饮食、睡眠、休息等需求长期得不到满足会大幅拉低心理状态；不同性格的心理恢复速度不同，部分性格甚至难以自行恢复。</div>
          </div>
        </div>
        <div class="card" style="margin:12px 0 0;background:var(--panel2)">
          <h2>各科成绩 <span class="r">总分 ${G.fmtScore(s.total)} / ${full}</span></h2>
          <div class="grid g2">${rows}</div>
        </div>
        <div class="card" style="margin:12px 0 0;background:var(--panel2)">
          <h2>成绩与状态走势 <span class="r">最近 ${hist.length} 个月</span></h2>
          <canvas class="chart" id="stu-chart" width="700" height="200"></canvas>
        </div>
        ${(s.records && s.records.length) ? `<div class="card" style="margin:12px 0 0;background:var(--panel2)"><h2>行为记录</h2>${s.records.slice(-10).reverse().map(r => `<div class="kv"><span class="k">${G.monthDay(r.day)}</span><span class="v">${G.esc(r.text)} <span class="mini">${r.delta > 0 ? "+" : ""}${r.delta}</span></span></div>`).join("")}</div>` : ""}
        ${s.notes && s.notes.length ? `<div class="card" style="margin:12px 0 0;background:var(--panel2)"><h2>成长记录</h2>${s.notes.map(n => `<div class="kv"><span class="k">${n.y}年${n.m}月</span><span class="v">${G.esc(n.t)}</span></div>`).join("")}</div>` : ""}
      `,
      onOpen: (body) => {
        drawLineChart(body.querySelector("#stu-chart"), hist.map(h => h.t), hist.map(h => h.p), hist.map(h => h.h));
      },
      buttons: [{ label: "关闭", cls: "ghost" }],
    });
  };

  G.showStudentById = function (el) {
    G.showStudent(el.dataset.id);
  };

  // 简单折线图
  function drawLineChart(canvas, a, b, c) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const pad = 28;
    const maxV = Math.max(750, ...a, ...b, ...c, 100);
    const series = [
      { data: a, color: "#b07a3a", label: "总分" },
      { data: b, color: "#7d5a9e", label: "心理" },
      { data: c, color: "#4f7d4a", label: "健康" },
    ];
    ctx.strokeStyle = "rgba(120,90,50,.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad + (H - pad * 2) * i / 4;
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - 10, y); ctx.stroke();
    }
    const n = a.length;
    if (n < 2) {
      ctx.fillStyle = "#8b7a5e"; ctx.font = "12px sans-serif";
      ctx.fillText("暂无足够数据", pad, H / 2);
      return;
    }
    for (const s of series) {
      ctx.beginPath();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < n; i++) {
        const x = pad + (W - pad - 10) * i / (n - 1);
        const v = Math.max(0, Math.min(maxV, s.data[i]));
        const y = pad + (H - pad * 2) * (1 - v / maxV);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    let lx = pad;
    ctx.font = "11px sans-serif";
    for (const s of series) {
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, 6, 8, 8);
      ctx.fillStyle = "#8b7a5e";
      ctx.fillText(s.label, lx + 12, 14);
      lx += 58;
    }
  }
  G.drawLineChart = drawLineChart;
})();
