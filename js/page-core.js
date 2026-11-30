/* 页面：总览 / 地图 / 学生 */
(function () {
  const G = window.G;
  G.pages = G.pages || {};

  function pct(v) { return Math.round(v * 1000) / 10 + "%"; }
  G.pct = pct;

  function statusOfDay() {
    const g = G.game;
    const day = g.time.day;
    const t = G.dateFromDay(day);
    const epi = G.isEpidemicStop(day);
    if (epi) return { label: epi + "停课", cls: "red", desc: "因疫情全校停课，教学转为线上或暂停。" };
    const h = G.isHoliday(day);
    if (h) return { label: h.name, cls: "purple", desc: "放假中，校园安静。" };
    if (t.m === 7 && t.d >= 1 && t.d <= 15) return { label: "招生季", cls: "gold", desc: "招生进行中，7月15日统计录取。" };
    const gd = G.gaokaoDates(t.y);
    if (t.m === gd[0] && t.d >= gd[1] && t.d <= gd[3]) return { label: "高考", cls: "green", desc: "高三学生正在参加高考。" };
    return { label: "正常上课", cls: "blue", desc: "教学秩序正常。" };
  }

  function todoList() {
    const g = G.game;
    const todos = [];
    const tn = G.teacherNeed(), tc = g.teachers.length;
    if (tc < tn) todos.push({ t: `教师缺编 ${tn - tc} 人`, p: "teachers", b: "去招聘" });
    const ln = G.logisticsNeed();
    let lneed = 0;
    for (const r in ln) lneed += Math.max(0, ln[r] - g.logistics.filter((l) => l.role === r).length);
    if (lneed > 0) todos.push({ t: `后勤缺编 ${lneed} 人`, p: "logistics", b: "去招聘" });
    const missing = G.LEADER_ROLES.filter((r) => !g.leaders[r.key]);
    if (missing.length) todos.push({ t: `领导岗位空缺 ${missing.length} 个`, p: "leaders", b: "去指派" });
    const t = G.dateFromDay(g.time.day);
    if (t.m === 7 && t.d <= 15) todos.push({ t: "招生进行中，请设定中考分数线", p: "recruit", b: "去招生" });
    if (G.dormCapacity() < g.students.filter((s) => s.status === "在读").length * 0.5)
      todos.push({ t: "宿舍床位不足", p: "facilities", b: "去建设" });
    if (G.classCapacity() < g.students.filter((s) => s.status === "在读").length / 45)
      todos.push({ t: "教室容量不足", p: "facilities", b: "去建设" });
    if (g.money < 0) todos.push({ t: "资金为负，请开源节流", p: "gaokao", b: "查看财务" });
    return todos;
  }

  G.updateFeed = function () {
    const el = document.getElementById("avatar-feed");
    if (!el) {
      if (G._feedTimer) { clearInterval(G._feedTimer); G._feedTimer = null; }
      return;
    }
    const feed = (G.game.feed || []).slice(0, 30);
    el.innerHTML = feed.length ? feed.map((f) => {
      const hh = String(Math.floor(f.minute / 60)).padStart(2, "0");
      const mm = String(f.minute % 60).padStart(2, "0");
      return `<div class="feed-item"><span class="feed-time">${hh}:${mm}</span><span class="feed-dot ft-${f.type}"></span><span class="feed-text">${G.esc(f.text)}</span></div>`;
    }).join("") : `<div class="empty">暂无动态，时间推进后这里会实时显示学生行为</div>`;
  };

  G.pages.dashboard = {
    title: "校长办公室",
    desc: "学校运营总览",
    render() {
      const g = G.game;
      const st = statusOfDay();
      const active = g.students.filter((s) => s.status === "在读");
      const all = g.students.filter((s) => s.status !== "毕业" && s.status !== "退学");
      const g1 = all.filter((s) => s.grade === 1).length;
      const g2 = all.filter((s) => s.grade === 2).length;
      const g3 = all.filter((s) => s.grade === 3).length;
      const avg = active.length ? active.reduce((a, s) => a + s.total, 0) / active.length : 0;
      const psyBad = active.filter((s) => s.psych < 35).length;
      const sick = active.filter((s) => s.health < 50).length;
      const todos = todoList();
      const last = g.history.college[g.history.college.length - 1];
      const logs = g.logs.slice(0, 8);

      return `
      <div class="grid g4" style="margin-bottom:14px">
        <div class="stat-box"><div class="v">${all.length}</div><div class="l">在校学生</div><div class="sub">高一 ${g1} · 高二 ${g2} · 高三 ${g3}</div></div>
        <div class="stat-box"><div class="v">${g.teachers.length}<span style="font-size:12px;color:var(--muted)"> / ${G.teacherNeed()}</span></div><div class="l">教师（实/需）</div><div class="sub">后勤 ${g.logistics.length} 人</div></div>
        <div class="stat-box"><div class="v">${avg.toFixed(0)}</div><div class="l">在读出平均分</div><div class="sub">心理异常 ${psyBad} 人 · 非健康 ${sick} 人</div></div>
        <div class="stat-box"><div class="v">${Math.round(g.reputation)}</div><div class="l">学校声誉</div><div class="sub">${G.reputationLabel(g.reputation)}</div></div>
      </div>

      <div class="grid g2">
        <div class="card">
          <h2>当前状态 <span class="r"><span class="pill ${st.cls}">${st.label}</span></span></h2>
          <div class="hint" style="margin-bottom:8px">${st.desc}</div>
          <div class="kv"><span class="k">校址</span><span class="v">${g.cfg.prov} · ${g.cfg.city === g.cfg.prov ? "" : g.cfg.city + " · "}${g.cfg.county}</span></div>
          <div class="kv"><span class="k">班级 / 容量</span><span class="v">${new Set(all.map(s => s.cls)).size} 班 / ${G.classCapacity()} 班</span></div>
          <div class="kv"><span class="k">资金</span><span class="v" style="color:${g.money < 0 ? "var(--red)" : ""}">${G.fmtMoney(g.money * 10000)} 元</span></div>
          <div class="kv"><span class="k">学费（每学期）</span><span class="v">${g.cfg.prov === "内蒙古自治区" && G.dateFromDay(g.time.day).y >= 2012 ? "免学费（自治区政策）" : g.tuition + " 元"}</span></div>
          <div class="kv"><span class="k">2024 年前高考方案</span><span class="v">${G.isNewGaokao(G.dateFromDay(g.time.day).y) ? "新高考（历史/物理类）" : "文理分科"}</span></div>
        </div>

        <div class="card">
          <h2>待办事项 <span class="r">${todos.length} 项</span></h2>
          ${todos.length ? todos.map(t => `<div class="kv"><span class="k">${G.esc(t.t)}</span><span class="v"><button class="btn sm ghost" data-act="go" data-page="${t.p}">${t.b}</button></span></div>`).join("") : `<div class="empty">一切井然有序</div>`}
        </div>
      </div>

      <div class="grid g2">
        <div class="card">
          <h2>最近一届高考 <span class="r">${last ? last.year + "年" : "尚未参加"}</span></h2>
          ${last ? `
            <div class="kv"><span class="k">参考人数</span><span class="v">${last.total} 人</span></div>
            <div class="kv"><span class="k">一本人数</span><span class="v">${last.ben1} 人（${pct(last.total ? last.ben1 / last.total : 0)}）</span></div>
            <div class="kv"><span class="k">本科人数</span><span class="v">${last.ben2} 人（${pct(last.total ? last.ben2 / last.total : 0)}）</span></div>
            <div class="kv"><span class="k">985 录取</span><span class="v">${last.top985} 人</span></div>
            <div class="kv"><span class="k">平均分</span><span class="v">${Math.round(last.avg)}</span></div>
          ` : `<div class="empty">首届学生将于 2003 年参加高考</div>`}
          <div class="btn-row" style="margin-top:10px"><button class="btn ghost sm" data-act="go" data-page="gaokao">查看高考档案</button></div>
        </div>

        <div class="card">
          <h2>校园动态</h2>
          ${logs.length ? logs.map(l => `<div class="kv"><span class="k" style="flex:0 0 92px">${G.monthDay(l.t)}</span><span class="v" style="text-align:right;font-weight:400;font-size:12.5px">${G.esc(l.text)}</span></div>`).join("") : `<div class="empty">暂无动态</div>`}
        </div>
      </div>

      ${(() => {
        const fin = (g.history.finance || []);
        const last = fin[fin.length - 1];
        if (!last) return "";
        return `<div class="card">
          <h2>最近月度收支 <span class="r">${last.y}年${last.m}月</span></h2>
          <div class="grid g2">
            <div>
              <div class="kv"><span class="k">学费</span><span class="v">${last.tuition || 0} 万</span></div>
              <div class="kv"><span class="k">食堂净收入</span><span class="v">${last.canteen || 0} 万</span></div>
              <div class="kv"><span class="k">住宿费</span><span class="v">${last.dorm || 0} 万</span></div>
              <div class="kv"><span class="k">书本费</span><span class="v">${last.books || 0} 万</span></div>
              <div class="kv"><span class="k">其他费用</span><span class="v">${last.other || 0} 万</span></div>
              <div class="kv"><span class="k">校服费</span><span class="v">${last.uniform || 0} 万</span></div>
            </div>
            <div>
              <div class="kv"><span class="k">财政拨款</span><span class="v">${last.fiscal || 0} 万</span></div>
              <div class="kv"><span class="k">社会捐赠</span><span class="v">${last.donation || 0} 万</span></div>
              <div class="kv"><span class="k">支出</span><span class="v" style="color:var(--red)">${last.expense} 万</span></div>
              <div class="kv"><span class="k">本月净收支</span><span class="v" style="color:${last.income - last.expense >= 0 ? "var(--green)" : "var(--red)"}">${(last.income - last.expense).toFixed(2)} 万</span></div>
              <div class="kv"><span class="k">结余</span><span class="v">${G.fmtMoney(last.bal * 10000)} 元</span></div>
            </div>
          </div>
        </div>`;
      })()}

      <div class="card">
        <h2>快速操作</h2>
        <div class="btn-row">
          <button class="btn ghost" data-act="go" data-page="students">学生名单</button>
          <button class="btn ghost" data-act="go" data-page="teachers">教师管理</button>
          <button class="btn ghost" data-act="go" data-page="recruit">招生</button>
          <button class="btn ghost" data-act="go" data-page="facilities">校园建设</button>
          <button class="btn ghost" data-act="go" data-page="plan">教学计划</button>
          <button class="btn ghost" data-act="saveGame">保存游戏</button>
        </div>
      </div>`;
    },
  };

  G.actions.go = function (el) {
    G.nav(el.dataset.page);
  };
  G.actions.saveGame = function () {
    G.saveGame();
  };

  // ---------- 地图 ----------
  G.pages.map = {
    title: "地图",
    desc: "查看本县、地级市、省与全国的高中分布",
    render() {
      const g = G.game;
      const lv = G._mapLevel || "county";
      const names = { county: "本县", city: "地级市", prov: "本省", national: "全国" };
      const areaName = lv === "county" ? g.cfg.county : lv === "city" ? g.cfg.city : lv === "prov" ? g.cfg.prov : "全国";
      return `
        <div class="map-tabs">
          ${["county", "city", "prov", "national"].map(k => `<button class="${lv === k ? "active" : ""}" data-act="mapView" data-lv="${k}">${names[k]}</button>`).join("")}
        </div>
        <div class="map-wrap">
          <canvas id="map-canvas"></canvas>
          <div class="map-tools">
            <button data-act="mapZoom" data-d="1" title="放大">＋</button>
            <button data-act="mapZoom" data-d="-1" title="缩小">－</button>
            <button data-act="mapReset" title="复位">复位</button>
          </div>
          <div class="map-hint">滚轮或双指缩放，拖拽移动</div>
        </div>
        <div class="card" style="margin-top:12px">
          <h2>${G.esc(areaName)} 高中分布 <span class="r" id="map-count"></span></h2>
          <div class="hint">地图上标注的是本区域内的其他高中（蓝色）与本校（金色星标）。点击蓝点可查看学校信息。其他学校会与你竞争生源。</div>
          <div id="map-pick" style="margin-top:10px"></div>
        </div>`;
    },
    afterRender(view) {
      const canvas = view.querySelector("#map-canvas");
      const lv = G._mapLevel || "county";
      G.renderMap(canvas, lv, (hit) => {
        const box = view.querySelector("#map-pick");
        if (hit.player) {
          box.innerHTML = `<div class="kv"><span class="k">本校</span><span class="v">${G.esc(G.game.cfg.name)} · 声誉 ${Math.round(G.game.reputation)}</span></div>`;
          return;
        }
        const s = hit.school;
        const rates = G.schoolRates(s, G.dateFromDay(G.game.time.day).y);
        box.innerHTML = `
          <div class="kv"><span class="k">学校</span><span class="v">${G.esc(s.name)}</span></div>
          <div class="kv"><span class="k">层次</span><span class="v">${{ county: "县级", city: "市级", prov: "省级", national: "全国" }[s.level] || "—"}</span></div>
          <div class="kv"><span class="k">声誉估算</span><span class="v">${Math.round(s.rep)}</span></div>
          <div class="kv"><span class="k">估算一本率 / 本科率</span><span class="v">${pct(rates.ben1)} / ${pct(rates.ben2)}</span></div>`;
      });
      const count = G.mapData(lv).schools.length;
      const c = view.querySelector("#map-count");
      if (c) c.textContent = count + " 所";
    },
  };

  G.actions.mapView = function (el) {
    G._mapLevel = el.dataset.lv;
    G._mapView = { zoom: 1, x: 0, y: 0 };
    G.refreshView(true);
  };
  G.actions.mapZoom = function (el) {
    const d = +el.dataset.d;
    G._mapView.zoom = G.clamp(G._mapView.zoom * (d > 0 ? 1.4 : 1 / 1.4), 1, 12);
    if (G._mapView.zoom <= 1) { G._mapView.x = 0; G._mapView.y = 0; }
    const c = document.getElementById("map-canvas");
    if (c && G.renderMap) G.renderMap(c, G._mapLevel || "county", c._onPick);
  };
  G.actions.mapReset = function () {
    G._mapView = { zoom: 1, x: 0, y: 0 };
    const c = document.getElementById("map-canvas");
    if (c && G.renderMap) G.renderMap(c, G._mapLevel || "county", c._onPick);
  };

  // ---------- 学生 ----------
  G._stuPage = 0;
  G._stuFilter = { grade: 0, cls: 0, q: "" };

  G.pages.students = {
    title: "学生",
    desc: "名单与学生形象",
    render() {
      const tab = G._stuTab || "list";
      const tabs = `<div class="tabs">
        <div class="tab ${tab === "list" ? "active" : ""}" data-act="stuTab" data-t="list">学生名单</div>
        <div class="tab ${tab === "avatar" ? "active" : ""}" data-act="stuTab" data-t="avatar">学生形象</div>
      </div>`;
      if (tab === "avatar") return tabs + this.renderAvatar();
      return tabs + this.renderList();
    },
    renderAvatar() {
      const g = G.game;
      const t = G.dateFromDay(g.time.day);
      const clim = G.climateOf(g.cfg.provCode, g.cfg.cityCode);
      const w = G.todayWeather ? G.todayWeather() : null;
      let season = "秋季";
      if (t.m >= 5 && t.m <= 9) season = "夏季";
      else if (clim.winter && (t.m >= 11 || t.m <= 2)) season = "冬季";
      return `
        <div class="card">
          <h2>学生形象 <span class="r">${clim.name}地区 · 当前${season}校服</span></h2>
          <div class="hint" style="margin-bottom:8px">校服随季节与地区变化：夏季为短袖，秋季为长袖，北方、西北与青藏冬季为厚棉服。</div>
          <canvas id="student-avatar-canvas" style="width:100%;height:280px"></canvas>
        </div>
        <div class="card" style="position:sticky;bottom:0;z-index:5">
          <h2>学生动态 <span class="r">实时</span></h2>
          <div class="feed-list" id="avatar-feed" style="max-height:200px"></div>
        </div>`;
    },
    renderList() {
      const g = G.game;
      const f = G._stuFilter;
      let list = g.students.filter((s) => s.status !== "毕业" && s.status !== "退学");
      const total = list.length;
      const g1 = list.filter((s) => s.grade === 1).length;
      const g2 = list.filter((s) => s.grade === 2).length;
      const g3 = list.filter((s) => s.grade === 3).length;
      if (f.grade) list = list.filter((s) => s.grade === f.grade);
      const classes = Array.from(new Set(list.map((s) => s.cls).filter(Boolean))).sort();
      if (f.cls) list = list.filter((s) => s.cls === f.cls);
      const q = f.q.trim();
      if (q) list = list.filter((s) => s.name.includes(q));
      list.sort((a, b) => (b.total || 0) - (a.total || 0));
      const per = 50;
      const pages = Math.max(1, Math.ceil(list.length / per));
      if (G._stuPage >= pages) G._stuPage = 0;
      const page = G._stuPage;
      const shown = list.slice(page * per, page * per + per);
      const avg = list.length ? list.reduce((a, s) => a + s.total, 0) / list.length : 0;

      return `
        <div class="grid g4" style="margin-bottom:14px">
          <div class="stat-box"><div class="v">${total}</div><div class="l">在校学生</div></div>
          <div class="stat-box"><div class="v">${g1} / ${g2} / ${g3}</div><div class="l">高一 / 高二 / 高三</div></div>
          <div class="stat-box"><div class="v">${avg.toFixed(0)}</div><div class="l">筛选后平均分</div></div>
          <div class="stat-box"><div class="v">${list.filter(s => s.psych < 35).length}</div><div class="l">心理状态堪忧</div></div>
        </div>
        <div class="card">
          <div class="row between" style="margin-bottom:10px">
            <div class="row">
              <select data-change="stuGrade">
                <option value="0">全部年级</option>
                <option value="1" ${f.grade === 1 ? "selected" : ""}>高一</option>
                <option value="2" ${f.grade === 2 ? "selected" : ""}>高二</option>
                <option value="3" ${f.grade === 3 ? "selected" : ""}>高三</option>
              </select>
              <select data-change="stuCls">
                <option value="0">全部班级</option>
                ${classes.map(c => `<option value="${c}" ${f.cls === c ? "selected" : ""}>${c} 班</option>`).join("")}
              </select>
              <input type="text" data-change="stuSearch" placeholder="搜索姓名" value="${G.esc(q)}" style="width:120px">
            </div>
            <div class="row">
              <span class="hint">共 ${list.length} 人</span>
              <button class="btn ghost sm" data-act="stuExport">导出名单</button>
            </div>
          </div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>姓名</th><th>性别</th><th>年级/班级</th><th>分科</th><th>性格</th><th>总分</th><th>心理</th><th>健康</th><th>状态</th><th></th></tr></thead>
              <tbody>
                ${shown.length ? shown.map(s => {
                  const pi = G.psychIndex(s.psych);
                  return `<tr class="clickable" data-act="stuDetail" data-id="${s.id}">
                    <td><b>${G.esc(s.name)}</b>${(() => { const d = G.disciplineLabel(s.behaviorScore == null ? 100 : s.behaviorScore); return d ? ` <span class="pill ${d.cls}">${d.n}</span>` : ""; })()}</td>
                    <td>${s.gender}</td>
                    <td>高${["一", "二", "三"][s.grade - 1] || "-"} · ${s.cls || "—"}${s.repeat ? ' <span class="pill purple">复读</span>' : ''} <span class="mini">${s.boarding ? "住校" : "走读"}</span></td>
                    <td>${s.stream ? (s.stream === "phys" ? "物理类" : "历史类") : `<span class="mini">未选科</span>`}</td>
                    <td>${G.personalityOf(s).n}</td>
                    <td class="mono">${G.fmtScore(s.total)}</td>
                    <td style="color:${G.PSYCH_COLOR[pi]}">${G.PSYCH_LEVELS[pi]}</td>
                    <td style="color:${s.health >= 50 ? "var(--green)" : "var(--red)"}">${G.healthLabel(s)}</td>
                    <td><span class="pill ${s.status === "在读" ? "green" : s.status === "休学" ? "purple" : "orange"}">${s.status}</span></td>
                    <td><span class="mini">详情 ›</span></td>
                  </tr>`;
                }).join("") : `<tr><td colspan="10" class="empty">暂无学生。请等待招生或前往招生页面。</td></tr>`}
              </tbody>
            </table>
          </div>
          ${pages > 1 ? `<div class="row" style="justify-content:center;margin-top:10px">
            <button class="btn ghost sm" data-act="stuPage" data-p="${page - 1}" ${page <= 0 ? "disabled" : ""}>上一页</button>
            <span class="hint">${page + 1} / ${pages}</span>
            <button class="btn ghost sm" data-act="stuPage" data-p="${page + 1}" ${page >= pages - 1 ? "disabled" : ""}>下一页</button>
          </div>` : ""}
        </div>
        <div class="card">
          <h2>选科策略</h2>
          <div class="hint" style="margin-bottom:8px">高一第一学期结束时，学生将在此策略下完成选科（语数英 + 3 门选考）。</div>
          <div class="row">
            <select data-change="subjStrategy">
              <option value="auto" ${(g._subjectStrategy || "auto") === "auto" ? "selected" : ""}>尊重学生成绩与偏好（推荐）</option>
              <option value="phys" ${g._subjectStrategy === "phys" ? "selected" : ""}>统一首选物理</option>
              <option value="hist" ${g._subjectStrategy === "hist" ? "selected" : ""}>统一首选历史</option>
              <option value="sci" ${g._subjectStrategy === "sci" ? "selected" : ""}>倾向理科组合</option>
              <option value="lib" ${g._subjectStrategy === "lib" ? "selected" : ""}>倾向文科组合</option>
            </select>
            <button class="btn sm ghost" data-act="applySubj">立即对高一学生选科</button>
          </div>
        </div>`;
    },
  };

  G.pages.students.afterRender = function (view) {
    if (G._stuTab !== "avatar") return;
    const c = view.querySelector("#student-avatar-canvas");
    if (c) G.drawStudentAvatars(c);
    G.updateFeed();
    if (G._avatarTimer) clearInterval(G._avatarTimer);
    G._avatarTimer = setInterval(() => {
      if (!document.getElementById("avatar-feed")) { clearInterval(G._avatarTimer); G._avatarTimer = null; return; }
      G.updateFeed();
    }, 1500);
  };

  G.drawStudentAvatars = function (canvas) {
    if (!canvas || !G.game) return;
    const g = G.game;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(320, rect.width);
    const H = Math.max(360, rect.height || 400);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#eef3e4"; ctx.fillRect(0, 0, W, H);

    const t = G.dateFromDay(g.time.day);
    const clim = G.climateOf(g.cfg.provCode, g.cfg.cityCode);
    let season = "autumn";
    if (t.m >= 5 && t.m <= 9) season = "summer";
    else if (clim.winter && (t.m >= 11 || t.m <= 2)) season = "winter";
    const seasonName = season === "summer" ? "夏季" : season === "winter" ? "冬季" : "秋季";
    ctx.fillStyle = "#4a3b26"; ctx.font = "12px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${clim.name}地区 · ${seasonName}校服`, 10, 16);

    const active = g.students.filter((s) => s.status === "在读");
    const males = active.filter((s) => s.gender === "男").slice(0, 6);
    const females = active.filter((s) => s.gender === "女").slice(0, 6);
    while (males.length < 6) males.push({ name: "—", gender: "男" });
    while (females.length < 6) females.push({ name: "—", gender: "女" });

    const draw = (stu, x, baseY, scale) => {
      const sex = stu.gender === "男";
      const skin = "#f0cfae", hair = "#2b1d12";
      const main = season === "summer" ? "#8fc3e6" : season === "winter" ? "#3c4c6b" : "#4a6fa5";
      const trim = "#f6f6f6";
      const pants = season === "summer" ? "#5b6f9e" : "#2f3f5f";
      const shoe = "#3a3a3a";
      const k = scale;
      // 腿
      const hipY = baseY - 46 * k;
      const ankleY = baseY - 6 * k;
      ctx.fillStyle = season === "summer" && sex ? pants : pants;
      ctx.fillRect(x - 9 * k, hipY, 17 * k, ankleY - hipY);
      // 短裤（男生夏季）露出小腿
      if (season === "summer") {
        ctx.fillStyle = pants; ctx.fillRect(x - 9 * k, hipY, 17 * k, 16 * k);
        ctx.fillStyle = skin; ctx.fillRect(x - 8 * k, hipY + 16 * k, 7 * k, ankleY - hipY - 16 * k);
        ctx.fillRect(x + 1 * k, hipY + 16 * k, 7 * k, ankleY - hipY - 16 * k);
      }
      // 鞋
      ctx.fillStyle = shoe;
      ctx.fillRect(x - 11 * k, ankleY, 10 * k, 5 * k);
      ctx.fillRect(x + 1 * k, ankleY, 10 * k, 5 * k);
      // 裙子（女生夏季）
      if (season === "summer" && !sex) {
        ctx.fillStyle = "#5b6f9e";
        ctx.beginPath();
        ctx.moveTo(x - 12 * k, hipY);
        ctx.lineTo(x + 12 * k, hipY);
        ctx.lineTo(x + 16 * k, hipY + 20 * k);
        ctx.lineTo(x - 16 * k, hipY + 20 * k);
        ctx.closePath(); ctx.fill();
      }
      // 身体（校服上衣）
      const bodyTop = baseY - 84 * k;
      const bodyBot = hipY + 2 * k;
      const bw = (season === "winter" ? 22 : 19) * k;
      ctx.fillStyle = main;
      ctx.fillRect(x - bw, bodyTop, bw * 2, bodyBot - bodyTop);
      // 白色条纹（运动服风格）
      ctx.fillStyle = trim;
      ctx.fillRect(x - bw, bodyTop + (bodyBot - bodyTop) * 0.55, bw * 2, 3 * k);
      ctx.fillRect(x - bw * 0.35, bodyTop, 2 * k, bodyBot - bodyTop);
      // 领子
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.moveTo(x - 6 * k, bodyTop); ctx.lineTo(x + 6 * k, bodyTop);
      ctx.lineTo(x, bodyTop + 7 * k); ctx.closePath(); ctx.fill();
      // 冬季棉服更厚（加毛领）
      if (season === "winter") {
        ctx.fillStyle = "#d9d3c4";
        ctx.fillRect(x - bw, bodyTop - 3 * k, bw * 2, 5 * k);
      }
      // 手臂
      const armTop = bodyTop + 5 * k;
      if (season === "summer") {
        ctx.fillStyle = main; // 短袖
        ctx.fillRect(x - bw - 5 * k, armTop, 6 * k, 12 * k);
        ctx.fillRect(x + bw - 1 * k, armTop, 6 * k, 12 * k);
        ctx.fillStyle = skin;
        ctx.fillRect(x - bw - 5 * k, armTop + 12 * k, 5 * k, 10 * k);
        ctx.fillRect(x + bw - 1 * k, armTop + 12 * k, 5 * k, 10 * k);
      } else {
        ctx.fillStyle = main;
        ctx.fillRect(x - bw - 5 * k, armTop, 6 * k, 26 * k);
        ctx.fillRect(x + bw - 1 * k, armTop, 6 * k, 26 * k);
        ctx.fillStyle = skin;
        ctx.fillRect(x - bw - 5 * k, armTop + 26 * k, 5 * k, 4 * k);
        ctx.fillRect(x + bw - 1 * k, armTop + 26 * k, 5 * k, 4 * k);
      }
      // 脖子
      ctx.fillStyle = skin;
      ctx.fillRect(x - 3 * k, bodyTop - 6 * k, 6 * k, 7 * k);
      // 头
      const headY = bodyTop - 18 * k;
      ctx.beginPath(); ctx.arc(x, headY, 11 * k, 0, Math.PI * 2);
      ctx.fillStyle = skin; ctx.fill();
      // 头发（中国学生短发/马尾）
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(x, headY - 2 * k, 11 * k, Math.PI, 0);
      ctx.fill();
      if (!sex) { ctx.fillRect(x + 8 * k, headY - 2 * k, 3 * k, 12 * k); }
      // 眼睛
      ctx.fillStyle = "#2b1d12";
      ctx.beginPath(); ctx.arc(x - 4 * k, headY + 1 * k, 1.3 * k, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 4 * k, headY + 1 * k, 1.3 * k, 0, Math.PI * 2); ctx.fill();
      // 名牌
      ctx.fillStyle = "#3f3427"; ctx.font = `${Math.round(10 * k)}px sans-serif`; ctx.textAlign = "center";
      ctx.fillText(stu.name, x, baseY + 10 * k);
    };

    const colW = W / 6;
    const scale = Math.min(1.05, colW / 48);
    const rowY = [H * 0.42, H * 0.88];
    const rowLabel = ["男生", "女生"];
    males.forEach((stu, i) => draw(stu, colW * (i + 0.5), rowY[0], scale));
    females.forEach((stu, i) => draw(stu, colW * (i + 0.5), rowY[1], scale));
    ctx.fillStyle = "#8b7a5e"; ctx.font = "10px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("男", 6, rowY[0] - 10);
    ctx.fillText("女", 6, rowY[1] - 10);
  };

  G.actions.stuTab = function (el) { G._stuTab = el.dataset.t; G.refreshView(); };
  G.actions.stuDetail = function (el) { G.showStudent(el.dataset.id); };
  G.actions.stuPage = function (el) {
    G._stuPage = Math.max(0, +el.dataset.p);
    G.refreshView();
  };
  G.actions.stuGrade = function (el) { G._stuFilter.grade = +el.value; G._stuPage = 0; G.refreshView(); };
  G.actions.stuCls = function (el) { G._stuFilter.cls = +el.value; G._stuPage = 0; G.refreshView(); };
  G.actions.stuSearch = function (el) { G._stuFilter.q = el.value; G._stuPage = 0; G.refreshView(); };
  G.actions.subjStrategy = function (el) { G.game._subjectStrategy = el.value; };
  G.actions.applySubj = function () {
    G.triggerSubjectChoice(G.dateFromDay(G.game.time.day).y);
    G.refreshView();
  };
  G.actions.stuExport = function () {
    const list = G.game.students.filter((s) => s.status !== "毕业" && s.status !== "退学");
    const head = "姓名,性别,年级,班级,分科,总分,心理,健康,状态\n";
    const body = list.map(s => [s.name, s.gender, "高" + s.grade, s.cls || "", s.stream === "phys" ? "物理类" : s.stream === "hist" ? "历史类" : "未选科", s.total.toFixed(0), G.psychLabel(s), G.healthLabel(s), s.status].join(",")).join("\n");
    const blob = new Blob(["\ufeff" + head + body], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = G.game.cfg.name + "_学生名单.csv";
    a.click();
  };

  // ---------- 需求总览 ----------
  G._needPage = 0;
  G._needFilter = "all";
  G.pages.needs = {
    title: "学生需求",
    desc: "查看全校学生的饮食、睡眠、休息与如厕需求",
    render() {
      const g = G.game;
      const active = g.students.filter((s) => s.status === "在读");
      const keys = [["food", "饮食", "食堂"], ["sleep", "睡眠", "宿舍"], ["rest", "休息", "体育馆/活动"], ["toilet", "如厕", "教学楼"]];
      const avg = {}, lowCount = {};
      for (const [k] of keys) {
        let sum = 0, low = 0;
        for (const s of active) {
          const v = (s.needs && s.needs[k] != null) ? s.needs[k] : 80;
          sum += v;
          if (v < 25) low++;
        }
        avg[k] = active.length ? sum / active.length : 0;
        lowCount[k] = low;
      }
      let list = active.slice();
      if (G._needFilter === "low") list = list.filter((s) => keys.some(([k]) => ((s.needs && s.needs[k]) != null ? s.needs[k] : 80) < 25));
      list.sort((a, b) => {
        const minOf = (s) => Math.min(...keys.map(([k]) => (s.needs && s.needs[k] != null ? s.needs[k] : 80)));
        return minOf(a) - minOf(b);
      });
      const per = 50;
      const pages = Math.max(1, Math.ceil(list.length / per));
      if (G._needPage >= pages) G._needPage = 0;
      const shown = list.slice(G._needPage * per, G._needPage * per + per);
      const color = (v) => v < 25 ? "var(--red)" : v < 50 ? "var(--orange)" : "var(--green)";
      return `
        <div class="grid g4" style="margin-bottom:14px">
          ${keys.map(([k, n]) => `<div class="stat-box"><div class="v">${Math.round(avg[k])}</div><div class="l">${n}需求（平均）</div><div class="sub" style="color:${lowCount[k] ? "var(--red)" : "var(--muted)"}">${lowCount[k]} 人不足</div></div>`).join("")}
        </div>
        <div class="card">
          <h2>各需求补充方式</h2>
          <div class="hint">饮食靠食堂、睡眠靠宿舍、休息靠体育馆与校园活动、如厕靠教学楼。设施等级越高，学生需求恢复越充分；长期不足会大幅拉低心理状态甚至诱发休学。</div>
        </div>
        <div class="card">
          <h2>学生需求明细 <span class="r">共 ${list.length} 人</span></h2>
          <div class="row between" style="margin-bottom:10px">
            <div class="row">
              <select data-change="needFilter">
                <option value="all" ${G._needFilter === "all" ? "selected" : ""}>全部学生</option>
                <option value="low" ${G._needFilter === "low" ? "selected" : ""}>仅看需求不足</option>
              </select>
            </div>
            <span class="mini">按最低需求从低到高排序</span>
          </div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>姓名</th><th>班级</th>${keys.map(([, n]) => `<th>${n}</th>`).join("")}</tr></thead>
            <tbody>${shown.length ? shown.map((s) => `<tr class="clickable" data-act="stuDetail" data-id="${s.id}">
              <td><b>${G.esc(s.name)}</b></td>
              <td>${s.cls || "—"}</td>
              ${keys.map(([k]) => { const v = (s.needs && s.needs[k] != null) ? s.needs[k] : 80; return `<td class="mono" style="color:${color(v)}">${Math.round(v)}</td>`; }).join("")}
            </tr>`).join("") : `<tr><td colspan="6" class="empty">暂无学生</td></tr>`}</tbody>
          </table></div>
          ${pages > 1 ? `<div class="row" style="justify-content:center;margin-top:10px">
            <button class="btn ghost sm" data-act="needPage" data-p="${G._needPage - 1}" ${G._needPage <= 0 ? "disabled" : ""}>上一页</button>
            <span class="hint">${G._needPage + 1} / ${pages}</span>
            <button class="btn ghost sm" data-act="needPage" data-p="${G._needPage + 1}" ${G._needPage >= pages - 1 ? "disabled" : ""}>下一页</button>
          </div>` : ""}
        </div>`;
    },
  };

  G.actions.needFilter = function (el) { G._needFilter = el.value; G._needPage = 0; G.refreshView(); };
  G.actions.needPage = function (el) { G._needPage = Math.max(0, +el.dataset.p); G.refreshView(); };
})();
