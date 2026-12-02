/* 页面：校园公告 / 校园活动（广播站、艺术节、运动会） */
(function () {
  const G = window.G;
  G.pages = G.pages || {};

  function curStudents(gradeLimit) {
    return G.game.students.filter((s) => s.status === "在读" && (gradeLimit == null || s.grade <= gradeLimit));
  }
  function classesOf() {
    return Array.from(new Set(curStudents().map((s) => s.cls).filter(Boolean))).sort();
  }

  // ---------- 公告 ----------
  G.pages.notice = {
    title: "校园公告",
    desc: "教学楼门口大屏与学校公告栏",
    render() {
      const day = G.game.time.day;
      const notices = G.buildNotices(day);
      const t = G.dateFromDay(day);
      const screenItems = notices.slice(0, 8);
      return `
        <div class="screen" style="margin-bottom:16px">
          <div class="screen-title">
            <b>${G.esc(G.game.cfg.name)} · 校园信息屏</b>
            <span>${G.fmtDate(day)} ${G.fmtClock(G.game.time.minute)}</span>
          </div>
          ${screenItems.length ? screenItems.map(n => `<div class="screen-item ${n.urgent ? "urgent" : ""}"><span class="ic">${G.noticeIcon(n.icon)}</span>${G.esc(n.title)}：${G.esc(n.text)}</div>`).join("") : `<div class="screen-empty">暂无通知，校园一切正常</div>`}
        </div>
        ${(() => {
          const ops = (G.game.publicOpinions || []).filter(o => !o.finished);
          if (!ops.length) return "";
          return `<div class="card" style="margin-bottom:14px">
            <h2>舆论动态 <span class="r">${ops.length} 起</span></h2>
            ${ops.map(o => `<div class="kv"><span class="k">${G.esc(o.title)}</span><span class="v" style="text-align:right">${o.response ? (o.response === "ignore" ? "未回应，持续发酵" : "已发布声明") : "待处理"} · 已持续 ${o.elapsed}/${o.days} 天</span></div>`).join("")}
          </div>`;
        })()}
        <div class="card" style="margin-bottom:14px">
          <h2>校规校纪</h2>
          <div class="hint" style="margin-bottom:8px">每位学生入学时有 100 分行为分，违反下列规定将扣分；扣至 50 分记过、30 分记大过、10 分留校察看、0 分进入开除流程（一周后开除）。表现优秀可获得加分。</div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>序号</th><th>违纪行为</th><th>处理</th></tr></thead>
            <tbody>${G.RULES.map((r, i) => `<tr>
              <td>${G.cnNum(i + 1)}</td>
              <td>${G.esc(r.text)}</td>
              <td>${r.penalty ? `扣 ${r.penalty} 分` : "警告"}${r.confiscate ? `，${G.esc(r.confiscate)}` : ""}${r.callParent ? "，通知家长" : ""}${r.immediateExpel ? "，直接开除" : ""}${r.police ? "，移交警方" : ""}</td>
            </tr>`).join("")}</tbody>
          </table></div>
        </div>
        <div class="bulletin">
          <h3>学校公告栏</h3>
          ${notices.length ? notices.map(n => `<div class="paper">
            <div class="pt"><span class="p-ic">${G.noticeIcon(n.icon)}</span> ${G.esc(n.title)}</div>
            <div class="pd">${G.esc(n.text)}</div>
            <div class="pmeta">${t.y}年${t.m}月${t.d}日 · 教务处</div>
          </div>`).join("") : `<div class="paper"><div class="pd">今日暂无公告。</div></div>`}
        </div>`;
    },
  };

  // ---------- 活动 ----------
  G._campusTab = "radio";

  G.pages.campus = {
    title: "校园活动",
    desc: "广播站、艺术节与运动会",
    render() {
      const tabs = [
        ["radio", "广播站"],
        ["art", "艺术节"],
        ["sports", "运动会"],
        ["tour", "研学"],
      ];
      return `<div class="tabs">${tabs.map(([k, n]) => `<div class="tab ${G._campusTab === k ? "active" : ""}" data-act="campusTab" data-t="${k}">${n}</div>`).join("")}</div>
        ${this["tab_" + G._campusTab]()}`;
    },

    tab_radio() {
      const g = G.game;
      const y = G.dateFromDay(g.time.day).y;
      if (y < 2005) {
        return `<div class="card"><div class="empty">广播站将于 2005 年成立。</div></div>`;
      }
      const staffNames = G.radioStaffNames();
      const classes = classesOf();
      const today = g.radio.today || [];
      const next = g.radio.next || [];
      const t = G.dateFromDay(g.time.day);
      const nowMin = g.time.minute;
      const bw = G.breakWindow("下午大课间");
      const canEdit = nowMin >= (bw ? bw.end : 960) || nowMin < 480;
      const songs = next;
      const w = G.musicWindow();
      return `
        <div class="card">
          <h2>广播站 <span class="r">每学期招聘 6 名高一学生</span></h2>
          <div class="row between">
            <div class="hint">${w ? `下午音乐时间 ${G.fmtClock(w.start)} - ${G.fmtClock(w.end)}，上午大课间播音。` : "当前作息未找到「下午大课间」，请在教学计划中添加。"}</div>
            <button class="btn" data-act="radioHire">招聘本学期广播员</button>
          </div>
          <div class="tag-line" style="margin-top:10px">
            ${staffNames.length ? staffNames.map(n => `<span class="pill blue">${G.esc(n)}</span>`).join("") : `<span class="hint">暂无广播员</span>`}
          </div>
        </div>
        <div class="card">
          <h2>明日歌单（编辑中） <span class="r">${songs.length} 首</span></h2>
          <div class="hint" style="margin-bottom:8px">下午大课间结束后至次日早上 8 点是编辑时间；早上 8 点歌单会显示在大屏，并播放至下午大课间结束。若不编写则明天没有音乐，不做改动则沿用当前歌单。</div>
          <div class="hint" style="margin-bottom:8px;color:${canEdit ? "var(--green)" : "var(--orange)"}">${canEdit ? "当前可以编辑明日歌单" : "当前不在编辑时间，仍可修改，但将在下一个早上 8 点生效"}</div>
          <button class="btn ghost sm" data-act="songAdd">点一首歌</button>
          <div class="mini" style="margin-top:12px">今日正在播放的歌单（${today.length} 首）：${today.length ? today.map(x => `《${G.esc(x.song)}》`).join("、") : "无音乐"}</div>
          <div class="tbl-wrap" style="margin-top:10px"><table class="tbl">
            <thead><tr><th>#</th><th>歌曲</th><th>点歌人</th><th>时长</th><th></th></tr></thead>
            <tbody>${songs.length ? songs.map((s, i) => `<tr>
              <td>${i + 1}</td>
              <td>《${G.esc(s.song)}》</td>
              <td>${G.esc(s.cls)} · ${G.esc(s.name)}</td>
              <td>${Math.floor(s.dur / 60)}:${String(s.dur % 60).padStart(2, "0")}</td>
              <td><button class="btn sm red" data-act="songDel" data-id="${s.id}">删除</button></td>
            </tr>`).join("") : `<tr><td colspan="5" class="empty">今天还没有点歌</td></tr>`}</tbody>
          </table></div>
        </div>`;
    },

    tab_art() {
      const g = G.game;
      const y = G.dateFromDay(g.time.day).y;
      if (y < 2005) return `<div class="card"><div class="empty">艺术节将于 2005 年举办首届。</div></div>`;
      const af = g.policies.artFestival;
      const students = curStudents(2);
      const host = af.host ? g.students.find(s => s.id === af.host) : null;
      return `
        <div class="card">
          <h2>艺术节设置 <span class="r">不设比赛，重在参与</span></h2>
          <div class="row" style="margin-bottom:10px">
            <label class="fld"><span>举办月份</span><input type="number" min="1" max="12" value="${af.sm}" data-change="artField" data-k="sm" style="width:64px"></label>
            <label class="fld"><span>日期</span><input type="number" min="1" max="31" value="${af.sd}" data-change="artField" data-k="sd" style="width:64px"></label>
            <label class="fld"><span>开始时间</span><input type="number" min="0" max="23" value="${af.sh}" data-change="artField" data-k="sh" style="width:64px"> 时</label>
            <label class="fld"><span>主持人</span>
              <select data-change="artHost">
                <option value="">未指定</option>
                ${students.map(s => `<option value="${s.id}" ${af.host === s.id ? "selected" : ""}>${G.esc(s.name)}（${s.cls} 班）</option>`).join("")}
              </select>
            </label>
          </div>
          <div class="row">
            ${y >= 2015 ? `<label class="checkline"><input type="checkbox" ${af.live ? "checked" : ""} data-change="artLive"> 在网络平台直播（可提升学校声誉）</label>` : `<span class="hint">2015 年后可开启网络直播。</span>`}
          </div>
          <div class="hint" style="margin-top:6px">艺术节结束当天晚上不上晚自习。节目不参与比赛，仅按顺序演出。</div>
        </div>
        <div class="card">
          <h2>节目单 <span class="r">${af.items.length} 个节目</span></h2>
          <div class="btn-row" style="margin-bottom:10px"><button class="btn ghost sm" data-act="artAdd">添加节目</button></div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>顺序</th><th>节目名</th><th>表演者</th><th>时长</th><th>操作</th></tr></thead>
            <tbody>${af.items.length ? af.items.map((it, i) => `<tr>
              <td>${i + 1}</td>
              <td>${G.esc(it.name)}</td>
              <td>${G.esc(it.cls)} · ${G.esc(it.student)}</td>
              <td>${it.dur || 5} 分钟</td>
              <td>
                <button class="btn sm ghost" data-act="artMove" data-i="${i}" data-d="-1" ${i === 0 ? "disabled" : ""}>↑</button>
                <button class="btn sm ghost" data-act="artMove" data-i="${i}" data-d="1" ${i === af.items.length - 1 ? "disabled" : ""}>↓</button>
                <button class="btn sm red" data-act="artDel" data-i="${i}">删除</button>
              </td>
            </tr>`).join("") : `<tr><td colspan="5" class="empty">还没有节目</td></tr>`}</tbody>
          </table></div>
          ${af.items.length ? `<div class="hint" style="margin-top:8px">节目总时长约 ${af.items.reduce((a, b) => a + (b.dur || 5), 0)} 分钟。</div>` : ""}
        </div>`;
    },

    tab_sports() {
      const g = G.game;
      const y = G.dateFromDay(g.time.day).y;
      if (y < 2005) return `<div class="card"><div class="empty">运动会将于 2005 年举办首届。</div></div>`;
      const sp = g.policies.sportsMeet;
      const defs = {};
      for (const e of G.SPORTS_EVENTS) defs[e.k] = e;
      const res = sp.results && sp.results.year === y ? sp.results : null;
      const signups = sp.signups && sp.signups.year === y ? sp.signups : null;
      let board = "";
      if (res) {
        for (let grade = 1; grade <= 3; grade++) {
          const arr = Object.keys(res.medals[grade] || {}).map(cls => ({ cls, ...res.medals[grade][cls] }));
          arr.sort((a, b) => b.g - a.g || b.s - a.s || b.b - a.b);
          board += `<div style="margin-bottom:10px"><b>高${["一", "二", "三"][grade - 1]}奖牌榜</b>
            ${arr.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>名次</th><th>班级</th><th>金</th><th>银</th><th>铜</th></tr></thead><tbody>
              ${arr.map((r, i) => `<tr><td>${i + 1}</td><td>${r.cls} 班 ${res.awards[grade] && res.awards[grade].includes(String(r.cls)) ? '<span class="pill gold">班级奖</span>' : ""}</td><td>${r.g}</td><td>${r.s}</td><td>${r.b}</td></tr>`).join("")}
            </tbody></table></div>` : `<div class="hint">暂无数据</div>`}</div>`;
        }
      }
      return `
        <div class="card">
          <h2>运动会设置 <span class="r">开始前一个月各班报名</span></h2>
          <div class="row" style="margin-bottom:10px">
            <label class="fld"><span>举办月份</span><input type="number" min="1" max="12" value="${sp.sm}" data-change="sportsField" data-k="sm" style="width:64px"></label>
            <label class="fld"><span>日期</span><input type="number" min="1" max="31" value="${sp.sd}" data-change="sportsField" data-k="sd" style="width:64px"></label>
            <label class="fld"><span>开始时间</span><input type="number" min="0" max="23" value="${sp.sh}" data-change="sportsField" data-k="sh" style="width:64px"> 时</label>
            <label class="fld"><span>天数</span><input type="number" min="1" max="5" value="${sp.days}" data-change="sportsField" data-k="days" style="width:64px"></label>
          </div>
          <div class="mini" style="margin-bottom:6px">比赛项目（可多选）</div>
          <div class="tag-line">
            ${G.SPORTS_EVENTS.map(e => {
              const on = sp.events.includes(e.k);
              return `<span class="pill ${on ? "blue" : ""}" style="cursor:pointer" data-act="sportsEvent" data-k="${e.k}">${on ? "✓ " : ""}${e.n}</span>`;
            }).join("")}
          </div>
          <div class="btn-row" style="margin-top:10px">
            <button class="btn ghost sm" data-act="sportsSignupNow">立即生成报名名单</button>
            <button class="btn sm" data-act="sportsRunNow">模拟比赛（当场）</button>
          </div>
          <div class="hint" style="margin-top:6px">运动会前三名获金牌/银牌/铜牌及证书，4-8 名获证书，均可提升学生状态；打破校记录另获特别证书。</div>
        </div>
        ${signups ? `<div class="card">
          <h2>各项目参赛名单 <span class="r">${y} 年 · 共 ${signups.total || 0} 名学生</span></h2>
          <div style="max-height:360px;overflow-y:auto">
            ${sp.events.map(evk => {
              const ev = defs[evk];
              const list = (signups.data[evk] || []);
              return `<div class="kv"><span class="k" style="flex:0 0 96px">${ev ? ev.n : evk}</span><span class="v" style="text-align:right;font-weight:400;font-size:12.5px">${list.map(p => `${p.cls}班 ${G.esc(p.name)}`).join("、") || "—"}</span></div>`;
            }).join("")}
          </div>
        </div>` : ""}
        ${res ? `<div class="card">
          <h2>奖牌榜 <span class="r">${res.year} 年</span></h2>
          ${board}
          ${res.sportsmanship && res.sportsmanship.length ? `<div class="kv"><span class="k">体育道德风尚奖</span><span class="v">${res.sportsmanship.map(G.esc).join("、")}</span></div>` : ""}
        </div>
        <div class="card">
          <h2>各项目前三名</h2>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>项目</th><th>第一名</th><th>第二名</th><th>第三名</th></tr></thead>
            <tbody>${sp.events.map(evk => {
              const ev = defs[evk]; const rows = (res.events[evk] || []).slice(0, 3);
              return `<tr><td>${ev ? ev.n : evk}</td>${[0, 1, 2].map(i => `<td>${rows[i] ? `${rows[i].cls}班 ${G.esc(rows[i].name)} <span class="mini">${rows[i].score}${ev ? ev.unit : ""}${rows[i].record ? " 破纪录" : ""}</span>` : "—"}</td>`).join("")}</tr>`;
            }).join("")}</tbody>
          </table></div>
        </div>
        <div class="card">
          <h2>校记录</h2>
          ${Object.keys(g.sportsRecords).length ? Object.keys(g.sportsRecords).map(k => {
            const d = g.sportsRecords[k]; const ev = defs[k];
            return `<div class="kv"><span class="k">${ev ? ev.n : k}</span><span class="v">${d.value}${ev ? ev.unit : ""}（${d.year} 年 ${G.esc(d.name || "")}）</span></div>`;
          }).join("") : `<div class="hint">还没有校记录，第一届运动会将创造历史。</div>`}
        </div>` : ""}`;
    },
    tab_tour() {
      const g = G.game;
      const y = G.dateFromDay(g.time.day).y;
      if (y < 2005) return `<div class="card"><div class="empty">研学活动将于 2005 年开放。</div></div>`;
      const st = g.policies.studyTour || { enabled: true, sm: 6, sd: 10, sh: 8, hours: 8, scope: "city" };
      const plan = G.tourPlan();
      const scopeNames = { county: "本县（县级市）", city: "地级市", prov: "本省" };
      return `<div class="card">
        <h2>研学活动</h2>
        <div class="hint" style="margin-bottom:10px">组织学生开展校外研学。可选择在县级市或地级市进行，规模越大、距离越远，人均成本越高。</div>
        <div class="row" style="margin-bottom:10px">
          <label class="fld"><span>举办月份</span><input type="number" min="1" max="12" value="${st.sm}" data-change="tourField" data-k="sm" style="width:64px"></label>
          <label class="fld"><span>日期</span><input type="number" min="1" max="31" value="${st.sd}" data-change="tourField" data-k="sd" style="width:64px"></label>
          <label class="fld"><span>出发时间</span><input type="number" min="0" max="23" value="${st.sh}" data-change="tourField" data-k="sh" style="width:64px"> 时</label>
          <label class="fld"><span>总时长</span><input type="number" min="1" max="72" value="${st.hours}" data-change="tourField" data-k="hours" style="width:64px"> 小时</label>
          <label class="fld"><span>研学范围</span>
            <select data-change="tourScope">
              ${Object.keys(scopeNames).map(k => `<option value="${k}" ${st.scope === k ? "selected" : ""}>${scopeNames[k]}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="grid g3">
          <div class="stat-box"><div class="v">${plan.students}</div><div class="l">参加学生</div></div>
          <div class="stat-box"><div class="v">${plan.per.toFixed(3)}<span style="font-size:12px"> 万元/人</span></div><div class="l">人均成本</div></div>
          <div class="stat-box"><div class="v">${plan.total.toFixed(1)}<span style="font-size:12px"> 万元</span></div><div class="l">预计总成本</div></div>
        </div>
        <div class="btn-row" style="margin-top:10px">
          <button class="btn" data-act="tourNow" ${g.money < plan.total ? "disabled" : ""}>立即组织研学</button>
          <span class="hint">研学可缓解学生压力、提升心理与健康状态，但会占用当天课时。</span>
        </div>
      </div>
      <div class="card">
        <h2>研学记录</h2>
        ${(g.announcements || []).filter(a => a.t === "研学活动").slice(0, 6).map(a => `<div class="kv"><span class="k">${G.monthDay(a.day)}</span><span class="v">${G.esc(a.c)}</span></div>`).join("") || `<div class="empty">还没有组织过研学</div>`}
      </div>`;
    },
  };

  G.actions.campusTab = function (el) { G._campusTab = el.dataset.t; G.refreshView(); };
  G.actions.tourField = function (el) {
    const st = G.game.policies.studyTour;
    const k = el.dataset.k;
    st[k] = G.clamp(+el.value || 0, k === "sm" ? 1 : k === "sd" ? 1 : k === "sh" ? 0 : 1, k === "sm" ? 12 : k === "sd" ? 31 : k === "sh" ? 23 : 72);
    G.refreshView();
  };
  G.actions.tourScope = function (el) { G.game.policies.studyTour.scope = el.value; G.refreshView(); };
  G.actions.tourNow = function () {
    const g = G.game;
    const plan = G.tourPlan();
    if (g.money < plan.total) { G.toast("资金不足"); return; }
    G.holdStudyTour(g.time.day);
    G.refreshView();
  };

  // ---------- 广播动作 ----------
  G.actions.radioHire = function () { G.hireRadioStaff(); };
  G.actions.songDel = function (el) {
    G.game.radio.next = (G.game.radio.next || []).filter(s => s.id !== el.dataset.id);
    G.refreshView();
  };
  G.actions.songAdd = function () {
    const clsList = classesOf();
    const g = G.game;
    const optCls = clsList.map(c => `<option value="${c}">${c} 班</option>`).join("");
    G.modal({
      title: "点歌",
      html: `<div class="row">
        <label class="fld" style="flex:1"><span>歌曲名</span><input type="text" id="sg-name" placeholder="请输入歌曲名" maxlength="30"></label>
      </div>
      <div class="row" style="margin-top:10px">
        <label class="fld"><span>班级</span><select id="sg-cls">${optCls || "<option value=''>暂无班级</option>"}</select></label>
        <label class="fld"><span>点歌人</span><select id="sg-stu"></select></label>
        <label class="fld"><span>时长(分)</span><input type="number" id="sg-min" value="3" min="0" max="20" style="width:64px"></label>
        <label class="fld"><span>秒</span><input type="number" id="sg-sec" value="30" min="0" max="59" style="width:64px"></label>
      </div>
      <div class="hint" style="margin-top:8px">音乐会在下午大课间播放，上课前 2 分钟未播完将自动截断。</div>`,
      onOpen: (body) => {
        const clsSel = body.querySelector("#sg-cls");
        const stuSel = body.querySelector("#sg-stu");
        const fill = () => {
          const cls = +clsSel.value;
          const list = g.students.filter(s => s.cls === cls && s.status === "在读");
          stuSel.innerHTML = list.map(s => `<option value="${s.name}">${G.esc(s.name)}</option>`).join("") || `<option value="">—</option>`;
        };
        clsSel.onchange = fill; fill();
      },
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "点歌", cls: "green", onClick: (body) => {
          const name = body.querySelector("#sg-name").value.trim();
          if (!name) { G.toast("请输入歌曲名"); return false; }
          const cls = body.querySelector("#sg-cls").value;
          const stu = body.querySelector("#sg-stu").value;
          const dur = (+body.querySelector("#sg-min").value || 0) * 60 + (+body.querySelector("#sg-sec").value || 0);
          G.addSong(name, cls, stu, dur || 200);
        } },
      ],
    });
  };

  // ---------- 艺术节动作 ----------
  G.actions.artField = function (el) {
    const af = G.game.policies.artFestival;
    const k = el.dataset.k;
    af[k] = G.clamp(+el.value || 0, k === "sh" ? 0 : 1, k === "sh" ? 23 : 31);
    G.refreshView();
  };
  G.actions.artLive = function (el) { G.game.policies.artFestival.live = el.checked; };
  G.actions.artHost = function (el) { G.game.policies.artFestival.host = el.value ? +el.value : null; G.refreshView(); };
  G.actions.artDel = function (el) { G.game.policies.artFestival.items.splice(+el.dataset.i, 1); G.refreshView(); };
  G.actions.artMove = function (el) {
    const items = G.game.policies.artFestival.items;
    const i = +el.dataset.i, d = +el.dataset.d, j = i + d;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    G.refreshView();
  };
  G.actions.artAdd = function () {
    const g = G.game;
    const classes = Array.from(new Set(g.students.filter(s => s.grade <= 2 && s.status === "在读" && s.cls).map(s => s.cls))).sort();
    G.modal({
      title: "添加艺术节节目",
      html: `<div class="row">
        <label class="fld" style="flex:1"><span>节目名</span><input type="text" id="at-name" maxlength="30" placeholder="如：合唱《歌唱祖国》"></label>
      </div>
      <div class="row" style="margin-top:10px">
        <label class="fld"><span>班级（不含高三）</span><select id="at-cls">${classes.map(c => `<option value="${c}">${c} 班</option>`).join("") || "<option value=''>暂无</option>"}</select></label>
        <label class="fld"><span>表演者</span><select id="at-stu"></select></label>
        <label class="fld"><span>时长(分钟)</span><input type="number" id="at-dur" value="5" min="1" max="30" style="width:64px"></label>
      </div>`,
      onOpen: (body) => {
        const cs = body.querySelector("#at-cls"), ss = body.querySelector("#at-stu");
        const fill = () => {
          const cls = +cs.value;
          const list = g.students.filter(s => s.cls === cls && s.grade <= 2 && s.status === "在读");
          ss.innerHTML = list.map(s => `<option value="${s.name}">${G.esc(s.name)}</option>`).join("") || `<option value="">—</option>`;
        };
        cs.onchange = fill; fill();
      },
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "添加", cls: "green", onClick: (body) => {
          const name = body.querySelector("#at-name").value.trim();
          if (!name) { G.toast("请输入节目名"); return false; }
          g.policies.artFestival.items.push({
            name, cls: body.querySelector("#at-cls").value,
            student: body.querySelector("#at-stu").value || "",
            dur: +body.querySelector("#at-dur").value || 5,
          });
          G.refreshView();
        } },
      ],
    });
  };

  // ---------- 运动会动作 ----------
  G.actions.sportsField = function (el) {
    const sp = G.game.policies.sportsMeet;
    const k = el.dataset.k;
    sp[k] = G.clamp(+el.value || 0, 1, k === "sh" ? 23 : k === "days" ? 5 : k === "sm" ? 12 : 31);
    G.refreshView();
  };
  G.actions.sportsEvent = function (el) {
    const sp = G.game.policies.sportsMeet;
    const k = el.dataset.k;
    if (sp.events.includes(k)) sp.events = sp.events.filter(x => x !== k);
    else sp.events.push(k);
    G.refreshView();
  };
  G.actions.sportsSignupNow = function () {
    const y = G.dateFromDay(G.game.time.day).y;
    G.game.policies.sportsMeet.signups = null;
    G.sportsSignup(y);
    G.toast("报名名单已生成");
    G.refreshView();
  };
  G.actions.sportsRunNow = function () {
    const y = G.dateFromDay(G.game.time.day).y;
    G.game.policies.sportsMeet.results = null;
    G.holdSportsMeet(y);
    G.toast("比赛结果已生成");
    G.refreshView();
  };
})();
