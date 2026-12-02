/* 页面：设施 / 教学计划 / 事件 / 关于 */
(function () {
  const G = window.G;

  // ---------- 设施 ----------
  G.pages.facilities = {
    title: "校园建设",
    desc: "升级教学设施，改善办学条件",
    render() {
      const g = G.game;
      const active = g.students.filter(s => s.status !== "毕业" && s.status !== "退学").length;
      const cards = G.FACILITY_ORDER.map(key => {
        const def = G.FACILITIES[key];
        const lv = g.facilities[key] || 0;
        const nextLv = lv + 1;
        const canUp = nextLv <= def.max;
        const cost = canUp ? def.cost[nextLv] : 0;
        const cap = def.cap[lv] || 0;
        const nextCap = canUp ? def.cap[nextLv] : cap;
        return `<div class="card" style="margin-bottom:12px">
          <h2><span class="fac-ico">${(G.FACILITY_ICONS && G.FACILITY_ICONS[key]) || ""}</span> ${def.name} <span class="r">等级 ${lv} / ${def.max}</span></h2>
          <div class="hint" style="margin-bottom:8px">${def.desc}</div>
          <div class="kv"><span class="k">当前容量</span><span class="v">${cap || "未建设"}</span></div>
          <div class="kv"><span class="k">效果</span><span class="v">${def.effect}</span></div>
          <div class="kv"><span class="k">年维护费</span><span class="v">${def.upkeep[lv] || 0} 万元</span></div>
          ${canUp ? `<div class="btn-row" style="margin-top:10px">
            <button class="btn sm" data-act="buildFacility" data-key="${key}" ${g.money < cost ? "disabled" : ""}>${lv === 0 ? "建设" : "升级"}至 ${nextLv} 级（${cost} 万元）</button>
            <span class="mini">容量 ${cap} → ${nextCap}</span>
          </div>` : `<div class="mini" style="margin-top:10px">已达最高等级</div>`}
        </div>`;
      });
      return `
        <div class="grid g4" style="margin-bottom:14px">
          <div class="stat-box"><div class="v">${G.classCapacity()}</div><div class="l">班级容量</div><div class="sub">每班约 ${g.policies.classSize} 人</div></div>
          <div class="stat-box"><div class="v">${G.studentCapacity()}</div><div class="l">学生容量</div><div class="sub">现有 ${active} 人</div></div>
          <div class="stat-box"><div class="v">${G.dormCapacity()}</div><div class="l">宿舍床位</div></div>
          <div class="stat-box"><div class="v">${G.fmtMoney(g.money * 10000)}</div><div class="l">可用资金</div></div>
        </div>
        <div class="grid g2">${cards.join("")}</div>`;
    },
  };

  G.actions.buildFacility = function (el) {
    const g = G.game;
    const key = el.dataset.key;
    const def = G.FACILITIES[key];
    const lv = g.facilities[key] || 0;
    const nl = lv + 1;
    if (nl > def.max) return;
    const cost = def.cost[nl];
    if (g.money < cost) { G.toast("资金不足"); return; }
    G.confirm(`花费 ${cost} 万元将${def.name}升级到 ${nl} 级？`, () => {
      g.money -= cost;
      g.facilities[key] = nl;
      G.addLog(`${def.name}升级至 ${nl} 级`, "success");
      G.toast(`${def.name}升级完成`);
      G.refreshView();
    });
  };

  // ---------- 作息预设 ----------
  const SCHED_KEY = "principal_sim_sched_presets";
  function loadSchedPresets() {
    try { return JSON.parse(localStorage.getItem(SCHED_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveSchedPresets(list) {
    try { localStorage.setItem(SCHED_KEY, JSON.stringify(list)); } catch (e) { console.error(e); }
  }

  // ---------- 教学计划 ----------
  G._planTab = "schedule";
  const TT_SUBJECTS = ["语文", "数学", "英语", "物理", "化学", "生物", "政治", "历史", "地理", "体育", "自习", "休息", "班会", "音乐", "美术"];

  G._rankSel = null;
  G._rankGrade = 1;
  G._rankBy = "total";

  function rankCard() {
    const g = G.game;
    const ranks = g.history.examRanks || [];
    if (!ranks.length) {
      return `<div class="card"><h2>校内排名</h2><div class="empty">考试结束 3 天后将公布各年段排名</div></div>`;
    }
    let idx = G._rankSel == null ? ranks.length - 1 : G._rankSel;
    idx = Math.min(Math.max(0, idx), ranks.length - 1);
    const rec = ranks[idx];
    const grade = G._rankGrade || 1;
    const list = rec.grades[grade] || [];
    const by = G._rankBy || "total";
    const sorted = by === "total" ? list.slice() : list.slice().sort((a, b) => (b.scores[by] || 0) - (a.scores[by] || 0));
    const subs = (list[0] && Object.keys(list[0].scores)) || G.SUBJECTS;
    return `<div class="card">
      <h2>校内排名 <span class="r">${rec.year}年${rec.month}月${rec.day}日 · ${G.esc(rec.name)}</span></h2>
      <div class="row" style="margin-bottom:10px;gap:8px">
        <select data-change="rankSel">
          ${ranks.map((r, i) => `<option value="${i}" ${i === idx ? "selected" : ""}>${r.year}年${r.month}月 · ${G.esc(r.name)}</option>`).join("")}
        </select>
        <div class="map-tabs" style="margin:0">
          ${[1, 2, 3].map(gr => `<button class="${grade === gr ? "active" : ""}" data-act="rankGrade" data-g="${gr}">高${["一", "二", "三"][gr - 1]}</button>`).join("")}
        </div>
        <select data-change="rankBy">
          <option value="total" ${by === "total" ? "selected" : ""}>按总分</option>
          ${subs.map(su => `<option value="${su}" ${by === su ? "selected" : ""}>按${su}</option>`).join("")}
        </select>
        <span class="hint">共 ${list.length} 人</span>
      </div>
      <div class="tbl-wrap" style="max-height:420px;overflow-y:auto">
        <table class="tbl">
          <thead><tr><th>名次</th><th>姓名</th><th>班级</th><th>${by === "total" ? "总分" : by}</th><th>总分</th></tr></thead>
          <tbody>${sorted.slice(0, 200).map((r, i) => `<tr>
            <td>${i + 1}</td>
            <td>${G.esc(r.name)}</td>
            <td>${r.cls || "—"}</td>
            <td class="mono">${by === "total" ? r.total.toFixed(1) : (r.scores[by] || 0).toFixed(1)}</td>
            <td class="mono">${r.total.toFixed(1)}</td>
          </tr>`).join("")}</tbody>
        </table>
      </div>
    </div>`;
  }

  G._ttTarget = "all";
  function ttOf(target) {
    const p = G.game.policies;
    if (target === "all") return p.timetable;
    if (!p.classTimetables) p.classTimetables = {};
    if (!p.classTimetables[target]) p.classTimetables[target] = G.deepCopy(p.timetable);
    return p.classTimetables[target];
  }

  function minsToHM(m) {
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }
  function hmToMins(s) {
    const [h, m] = s.split(":").map(Number);
    return h * 60 + m;
  }

  G.pages.plan = {
    title: "教学计划",
    desc: "作息、课程表、考试、活动、节假日与联考",
    render() {
      const g = G.game;
      const tab = G._planTab;
      const tabs = [
        ["schedule", "作息安排"], ["timetable", "课程表"], ["exams", "考试"],
        ["activities", "校园活动"], ["holidays", "节假日"], ["joint", "校外联考"], ["boarding", "住宿制度"],
      ];
      return `
        <div class="tabs">${tabs.map(([k, n]) => `<div class="tab ${tab === k ? "active" : ""}" data-act="planTab" data-t="${k}">${n}</div>`).join("")}</div>
        ${this["tab_" + tab] ? this["tab_" + tab]() : ""}`;
    },
    tab_schedule() {
      const g = G.game;
      const p = g.policies;
      const minsToHM = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
      const daySch = p.schedule || [];
      const boardSch = p.boardingSchedule || [];
      // 合并为同一张时间栏：同名时段视为共用，住宿生独有的单独标注
      const map = new Map();
      for (const x of daySch) map.set(x.name, { name: x.name, start: x.start, end: x.end, inDay: true, inBoard: false, sample: x });
      for (const x of boardSch) {
        if (map.has(x.name)) map.get(x.name).inBoard = true;
        else map.set(x.name, { name: x.name, start: x.start, end: x.end, inDay: false, inBoard: true, sample: x });
      }
      const list = Array.from(map.values()).sort((a, b) => a.start - b.start);
      const dayMin = G.scheduleStudyMinutes(daySch);
      const boardMin = G.scheduleStudyMinutes(boardSch);
      const mode = p.boarding || "mixed";
      const rows = list.map((x) => {
        const scope = x.inDay && x.inBoard ? "both" : x.inDay ? "day" : "board";
        const tag = scope === "both" ? `<span class="pill green">通用</span>` : scope === "board" ? `<span class="pill purple">住宿生专用</span>` : `<span class="pill">走读</span>`;
        return `<tr>
          <td><input type="text" value="${G.esc(x.name)}" data-change="schMergeField" data-f="name" data-name="${G.esc(x.name)}" data-scope="${scope}" style="width:110px"></td>
          <td><input type="time" value="${minsToHM(x.start)}" data-change="schMergeField" data-f="start" data-name="${G.esc(x.name)}" data-scope="${scope}"></td>
          <td><input type="time" value="${minsToHM(x.end)}" data-change="schMergeField" data-f="end" data-name="${G.esc(x.name)}" data-scope="${scope}"></td>
          <td>${tag}</td>
          <td><button class="btn sm red" data-act="schMergeDel" data-name="${G.esc(x.name)}" data-scope="${scope}">删除</button></td>
        </tr>`;
      }).join("");
      const presets = loadSchedPresets();
      return `<div class="card">
        <h2>作息预设 <span class="r">保存后可快速套用</span></h2>
        <div class="row" style="margin-bottom:8px">
          <select data-change="schedPresetSel" style="flex:1;min-width:160px">
            <option value="">选择已保存的作息预设</option>
            ${presets.map((x) => `<option value="${x.id}" ${G._schedPresetSel === x.id ? "selected" : ""}>${G.esc(x.name)}（${x.at || ""}）</option>`).join("")}
          </select>
          <button class="btn sm" data-act="schedPresetApply" ${presets.length ? "" : "disabled"}>应用</button>
          <button class="btn sm red" data-act="schedPresetDel" ${presets.length ? "" : "disabled"}>删除</button>
        </div>
        <div class="btn-row">
          <button class="btn ghost sm" data-act="schedPresetSave">保存当前作息为预设</button>
          <button class="btn ghost sm" data-act="schedExport">导出文件</button>
          <button class="btn ghost sm" data-act="schedImport">导入文件</button>
          <input type="file" id="sched-import-file" accept=".json" style="display:none">
        </div>
      </div>
      <div class="card">
        <h2>作息时间表 <span class="r">走读生与住宿生共用一张表</span></h2>
        <div class="hint" style="margin-bottom:8px">上课、课间、午休等时段为走读与住宿共用；右侧标注「住宿生专用」的时段只对住宿生生效。当前住宿制度：${({day:"全走读",mixed:"走宿混校",full:"全住宿"})[mode]}。</div>
        <div class="row" style="margin-bottom:10px">
          <span class="pill green">通用</span><span class="mini">走读与住宿共用</span>
          <span class="pill purple">住宿生专用</span><span class="mini">仅住宿生</span>
        </div>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>时段</th><th>开始</th><th>结束</th><th>适用</th><th></th></tr></thead>
          <tbody>${rows || `<tr><td colspan="5" class="empty">暂无作息</td></tr>`}</tbody>
        </table></div>
        <div class="btn-row" style="margin-top:10px">
          <button class="btn ghost sm" data-act="schMergeAdd" data-scope="both">添加通用时段</button>
          <button class="btn ghost sm" data-act="schMergeAdd" data-scope="board">添加住宿生专用时段</button>
        </div>
        <div class="grid g2" style="margin-top:10px">
          <div class="stat-box"><div class="v">${Math.floor(dayMin / 60)} 时 ${dayMin % 60} 分</div><div class="l">走读生每日学习时长</div></div>
          <div class="stat-box"><div class="v">${Math.floor(boardMin / 60)} 时 ${boardMin % 60} 分</div><div class="l">住宿生每日学习时长</div></div>
        </div>
        ${mode === "day" ? `<div class="hint" style="color:var(--orange);margin-top:8px">当前为全走读制度，住宿生专用时段暂不生效。</div>` : ""}
      </div>`;
    },
    tab_boarding() {
      const g = G.game;
      const p = g.policies;
      const mode = p.boarding || "mixed";
      const typeDef = G.BOARDING_TYPES.find((t) => t.k === mode) || G.BOARDING_TYPES[1];
      const boardStudents = g.students.filter((s) => s.status !== "毕业" && s.status !== "转校" && s.boarding).length;
      return `<div class="card">
        <h2>学校制度</h2>
        <div class="row">
          <label class="fld" style="flex:1"><span>住宿制度</span>
            <select data-change="boardingType">
              ${G.BOARDING_TYPES.map((t) => `<option value="${t.k}" ${mode === t.k ? "selected" : ""}>${t.n}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="hint" style="margin-top:8px">${typeDef.desc} 住宿生只有在周末和节假日可以离校。</div>
        <div class="hint" style="margin-top:4px">走读生与住宿生的作息可在「作息安排」页同一处分别编辑。</div>
        <div class="grid g3" style="margin-top:10px">
          <div class="stat-box"><div class="v">${boardStudents}</div><div class="l">当前住宿生</div></div>
          <div class="stat-box"><div class="v">${G.dormCapacity()}</div><div class="l">宿舍床位</div></div>
          <div class="stat-box"><div class="v">${G.studentCapacity()}</div><div class="l">学校总容量</div><div class="sub">教学楼 ${G.classCapacity()} 班 × ${p.classSize || 64} 人</div></div>
        </div>
      </div>`;
    },
    tab_timetable() {
      const g = G.game;
      const p = g.policies;
      const grade = G._quotaGrade || 1;
      const quotaMap = p.weeklyQuotaGrades || {};
      const quota = quotaMap[grade] || p.weeklyQuota || {};
      const perDayMap = p.classesPerDayGrades || {};
      const totalQ = Object.values(quota).reduce((a, b) => a + (+b || 0), 0);
      const perDay = perDayMap[grade] || p.classesPerDay || Math.max(1, Math.ceil(totalQ / 5));
      const allClasses = Array.from(new Set(g.students.filter(s => s.status !== "毕业" && s.cls).map(s => s.cls))).sort((a, b) => a - b);
      const gradeClasses = allClasses.filter(c => Math.floor(c / 100) === grade);
      if (G._ttTarget !== "all" && !allClasses.includes(+G._ttTarget)) G._ttTarget = "all";
      const tt = ttOf(G._ttTarget);
      const days = ["周一", "周二", "周三", "周四", "周五"];
      const len = tt.week[0].length;
      const cell = (dayArr, di, ci) => `<select data-change="ttCell" data-d="${di}" data-c="${ci}" style="min-width:64px">
        ${TT_SUBJECTS.map(x => `<option value="${x}" ${dayArr[ci] === x ? "selected" : ""}>${x}</option>`).join("")}
      </select>`;
      const classCards = allClasses.map(cls => {
        const t = p.classTimetables[cls] || p.timetable;
        const cl = t.week[0].length;
        return `<details style="margin-bottom:8px;border:1px solid var(--line);border-radius:8px;padding:6px 10px">
          <summary style="cursor:pointer"><b>${cls} 班</b> <span class="mini">高${["一", "二", "三"][Math.floor(cls / 100) - 1] || ""} · 每天 ${cl} 节</span></summary>
          <div class="tbl-wrap" style="margin-top:6px"><table class="tbl">
            <thead><tr><th>星期</th>${Array.from({ length: cl }, (_, i) => `<th>第${G.cnNum(i + 1)}节</th>`).join("")}</tr></thead>
            <tbody>${t.week.map((arr, di) => `<tr><td><b>${days[di]}</b></td>${arr.map(v => `<td class="mini">${v}</td>`).join("")}</tr>`).join("")}</tbody>
          </table></div>
        </details>`;
      }).join("");
      return `<div class="card">
        <h2>每周课时要求 <span class="r">每周共 ${totalQ} 节 · 每天 ${perDay} 节</span></h2>
        <div class="map-tabs" style="margin-bottom:10px">
          ${[1, 2, 3].map(gr => `<button class="${grade === gr ? "active" : ""}" data-act="quotaGrade" data-g="${gr}">高${["一", "二", "三"][gr - 1]}</button>`).join("")}
        </div>
        <div class="hint" style="margin-bottom:8px">分别设置高一、高二、高三每周各科的最少节数。点击生成后，系统会按该年级的课时要求随机排课并应用到该年级所有班级。</div>
        <div class="grid g4">
          ${Object.keys(quota).map(k => `<label class="fld"><span>${k}</span><input type="number" min="0" max="30" value="${quota[k]}" data-change="quotaChange" data-k="${k}"></label>`).join("")}
        </div>
        <div class="row" style="margin-top:10px">
          <label class="fld"><span>每天节数</span><input type="number" min="1" max="16" value="${perDay}" data-change="perDayChange"></label>
          <button class="btn" data-act="genTimetable">为高${["一", "二", "三"][grade - 1]}生成课表</button>
          <span class="hint">将应用到该年级 ${gradeClasses.length} 个班级</span>
        </div>
      </div>
      <div class="card">
        <h2>课表编辑 <span class="r">每天 ${len} 节</span></h2>
        <div class="row" style="margin-bottom:10px">
          <label class="fld"><span>编辑对象</span>
            <select data-change="ttTarget">
              <option value="all" ${G._ttTarget === "all" ? "selected" : ""}>全校统一课表</option>
              ${allClasses.map(c => `<option value="${c}" ${+G._ttTarget === c ? "selected" : ""}>${c} 班</option>`).join("")}
            </select>
          </label>
          <span class="hint">可逐个班级微调，手动修改不受课时要求约束。</span>
        </div>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>星期</th>${Array.from({ length: len }, (_, i) => `<th>第${G.cnNum(i + 1)}节</th>`).join("")}</tr></thead>
          <tbody>
            ${days.map((d, di) => `<tr><td><b>${d}</b></td>${tt.week[di].map((_, ci) => `<td>${cell(tt.week[di], di, ci)}</td>`).join("")}</tr>`).join("")}
            <tr><td><b>周六</b></td>${tt.saturday.map((_, ci) => `<td>${cell(tt.saturday, 5, ci)}</td>`).join("")}</tr>
            <tr><td><b>周日</b></td>${tt.sunday.map((_, ci) => `<td>${cell(tt.sunday, 6, ci)}</td>`).join("")}</tr>
          </tbody>
        </table></div>
        <div class="btn-row" style="margin-top:10px">
          <button class="btn ghost sm" data-act="ttAddCol">增加一节课</button>
          <button class="btn ghost sm" data-act="ttDelCol">减少一节课</button>
          ${G._ttTarget !== "all" ? `<button class="btn ghost sm" data-act="ttReset">恢复为全校课表</button>` : ""}
        </div>
      </div>
      <div class="card">
        <h2>各班课表 <span class="r">共 ${allClasses.length} 个班</span></h2>
        <div class="hint" style="margin-bottom:8px">点击班级名称展开查看该班的具体课程表。</div>
        ${classCards || `<div class="empty">还没有班级，招生分班后可查看各班课表</div>`}
      </div>`;
    },
    tab_exams() {
      const g = G.game;
      return `<div class="card">
        <h2>校内考试 <span class="r">${g.policies.exams.length} 场</span></h2>
        <div class="hint" style="margin-bottom:10px">考试难度越高，学生压力越大，但也能更真实地检验学习成果。考试结束 3 天后公布年段排名。</div>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>名称</th><th>日期</th><th>难度</th><th>启用</th><th></th></tr></thead>
          <tbody>${g.policies.exams.map((e, i) => `<tr>
            <td><input type="text" value="${G.esc(e.name)}" data-change="examName" data-i="${i}" style="width:150px"></td>
            <td><input type="number" value="${e.month}" min="1" max="12" data-change="examMonth" data-i="${i}" style="width:52px"> 月
                <input type="number" value="${e.day}" min="1" max="31" data-change="examDay" data-i="${i}" style="width:52px"> 日</td>
            <td><input type="number" value="${e.difficulty}" min="0.8" max="1.3" step="0.05" data-change="examDiff" data-i="${i}" style="width:64px"></td>
            <td><input type="checkbox" ${e.enabled ? "checked" : ""} data-change="examEnabled" data-i="${i}"></td>
            <td><button class="btn sm red" data-act="examDel" data-i="${i}">删除</button></td>
          </tr>`).join("")}</tbody>
        </table></div>
        <div class="btn-row" style="margin-top:10px"><button class="btn ghost sm" data-act="examAdd">添加考试</button></div>
      </div>
      ${rankCard()}
      <div class="card">
        <h2>考试记录 <span class="r">${(g.history.exams || []).length} 次</span></h2>
        ${(g.history.exams || []).slice().reverse().slice(0, 12).map(e => `<div class="kv"><span class="k">${e.year}年${e.month}月${e.day}日 · ${G.esc(e.name)}</span><span class="v">平均 ${e.avg} 分（${e.count} 人）</span></div>`).join("") || `<div class="empty">暂无考试记录</div>`}
      </div>`;
    },
    tab_activities() {
      const g = G.game;
      const acts = g.policies.activities || [];
      return `<div class="card">
        <h2>校园活动 <span class="r">${acts.length} 项</span></h2>
        <div class="hint" style="margin-bottom:10px">举办活动可以缓解学生压力、提升心理状态，但会占用部分教学时间。时间精确到分钟。</div>
        ${acts.length ? `<div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>名称</th><th>类型</th><th>时间</th><th>时长</th><th></th></tr></thead>
          <tbody>${acts.map((a, i) => {
            const t = G.dateFromDay(a.startDay || 0);
            return `<tr>
              <td>${G.esc(a.name)}</td><td>${G.esc(a.type || "活动")}</td>
              <td>${t.y}年${t.m}月${t.d}日 ${G.fmtClock(a.startMinute || 480)}</td>
              <td>${a.duration || 120} 分钟</td>
              <td><button class="btn sm red" data-act="actDel" data-i="${i}">删除</button></td>
            </tr>`;
          }).join("")}</tbody>
        </table></div>` : `<div class="empty">还没有安排校园活动</div>`}
        <div class="btn-row" style="margin-top:10px"><button class="btn" data-act="actAdd">安排新活动</button></div>
      </div>`;
    },
    tab_holidays() {
      const endFields = (c, key) => {
        const year = G.dateFromDay(G.game.time.day).y;
        let sm = c.sm, sd = c.sd;
        if (c.auto && key) {
          const l = G.lunarDate(year, key);
          if (l) { sm = l.m; sd = l.d; }
        }
        const startDay = G.dayFromDate(year, sm || 1, sd || 1);
        const startAbs = startDay * 1440 + (c.sh || 0) * 60;
        const dur = (c.days || 0) * 1440 + (c.hours || 0) * 60;
        const endAbs = startAbs + dur;
        const dd = new Date(Date.UTC(2000, 6, 1) + Math.floor(endAbs / 1440) * 86400000);
        return { m: dd.getUTCMonth() + 1, d: dd.getUTCDate(), h: Math.floor((endAbs % 1440) / 60) };
      };
      const g = G.game;
      const p = g.policies;
      const weekType = (p.weekSchedule && p.weekSchedule.type) || "weekly_double";
      const ml = p.monthlyLeave || { enabled: false, md: 28, mh: 16, days: 2, hours: 0 };
      const rows = G.HOLIDAY_TEMPLATES.map(tpl => {
        const c = p.holidays[tpl.key] || {};
        const lunar = tpl.type === "lunar";
        const e = endFields(c, tpl.key);
        return `<tr>
          <td><b>${tpl.name}</b>${tpl.type === "range" ? ` <span class="mini">${tpl.note}</span>` : ""}</td>
          <td><input type="checkbox" ${c.enabled ? "checked" : ""} data-change="holToggle" data-k="${tpl.key}"></td>
          <td>${lunar && c.auto ? `<span class="pill purple">农历自动</span><div class="mini">结束：${e.m}月${e.d}日 ${e.h}时</div>` : `
            <div class="row" style="gap:4px">开始
              <input type="number" min="1" max="12" value="${c.sm || 1}" data-change="holField" data-k="${tpl.key}" data-f="sm" style="width:48px"> 月
              <input type="number" min="1" max="31" value="${c.sd || 1}" data-change="holField" data-k="${tpl.key}" data-f="sd" style="width:48px"> 日
              <input type="number" min="0" max="23" value="${c.sh || 0}" data-change="holField" data-k="${tpl.key}" data-f="sh" style="width:48px"> 时</div>
            <div class="row" style="gap:4px;margin-top:4px">结束
              <input type="number" min="1" max="12" value="${e.m}" data-change="holEndField" data-k="${tpl.key}" data-f="em" style="width:48px"> 月
              <input type="number" min="1" max="31" value="${e.d}" data-change="holEndField" data-k="${tpl.key}" data-f="ed" style="width:48px"> 日
              <input type="number" min="0" max="23" value="${e.h}" data-change="holEndField" data-k="${tpl.key}" data-f="eh" style="width:48px"> 时</div>`}</td>
          <td><input type="number" min="0" max="60" value="${c.days || 0}" data-change="holField" data-k="${tpl.key}" data-f="days" style="width:56px"> 天
              <input type="number" min="0" max="23" value="${c.hours || 0}" data-change="holField" data-k="${tpl.key}" data-f="hours" style="width:52px"> 时</td>
          <td>${lunar ? `<label class="checkline"><input type="checkbox" ${c.auto ? "checked" : ""} data-change="holAuto" data-k="${tpl.key}"> 按农历</label>` : ""}</td>
        </tr>`;
      }).join("");
      const customs = (p.customHolidays || []).map(c => {
        const e = endFields(c, tpl.key);
        return `<tr>
        <td><input type="text" value="${G.esc(c.name)}" data-change="customField" data-id="${c.id}" data-f="name" style="width:120px"></td>
        <td><input type="checkbox" ${c.enabled ? "checked" : ""} data-change="customField" data-id="${c.id}" data-f="enabled"></td>
        <td><div class="row" style="gap:4px">开始
            <input type="number" min="1" max="12" value="${c.sm}" data-change="customField" data-id="${c.id}" data-f="sm" style="width:48px"> 月
            <input type="number" min="1" max="31" value="${c.sd}" data-change="customField" data-id="${c.id}" data-f="sd" style="width:48px"> 日
            <input type="number" min="0" max="23" value="${c.sh || 0}" data-change="customField" data-id="${c.id}" data-f="sh" style="width:48px"> 时</div>
          <div class="row" style="gap:4px;margin-top:4px">结束
            <input type="number" min="1" max="12" value="${e.m}" data-change="customEndField" data-id="${c.id}" data-f="em" style="width:48px"> 月
            <input type="number" min="1" max="31" value="${e.d}" data-change="customEndField" data-id="${c.id}" data-f="ed" style="width:48px"> 日
            <input type="number" min="0" max="23" value="${e.h}" data-change="customEndField" data-id="${c.id}" data-f="eh" style="width:48px"> 时</div></td>
        <td><input type="number" min="0" max="60" value="${c.days || 0}" data-change="customField" data-id="${c.id}" data-f="days" style="width:56px"> 天
            <input type="number" min="0" max="23" value="${c.hours || 0}" data-change="customField" data-id="${c.id}" data-f="hours" style="width:52px"> 时</td>
        <td><button class="btn sm red" data-act="customDel" data-id="${c.id}">删除</button></td>
      </tr>`;
      }).join("");
      return `<div class="card">
        <h2>周休制度</h2>
        <div class="row">
          <label class="fld" style="flex:1"><span>休息方式</span>
            <select data-change="weekType">
              ${G.WEEK_TYPES.map(t => `<option value="${t.k}" ${weekType === t.k ? "selected" : ""}>${t.n}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="hint" style="margin-top:8px">放假前一天晚上不上晚自习。相关安排会显示在教学楼大屏和学校公告栏。</div>
      </div>

      <div class="card">
        <h2>月假</h2>
        <div class="row">
          <label class="checkline"><input type="checkbox" ${ml.enabled ? "checked" : ""} data-change="mlEnabled"> 每月放假</label>
          <label class="fld"><span>每月起始</span>
            <div class="row"><input type="number" min="1" max="31" value="${ml.md}" data-change="mlField" data-f="md" style="width:56px"> 日
            <input type="number" min="0" max="23" value="${ml.mh}" data-change="mlField" data-f="mh" style="width:52px"> 时</div>
          </label>
          <label class="fld"><span>放假时长</span>
            <div class="row"><input type="number" min="0" max="10" value="${ml.days}" data-change="mlField" data-f="days" style="width:56px"> 天
            <input type="number" min="0" max="23" value="${ml.hours}" data-change="mlField" data-f="hours" style="width:52px"> 时</div>
          </label>
        </div>
      </div>

      <div class="card">
        <h2>法定节假日 <span class="r">可自由调整起止时间</span></h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>假期</th><th>启用</th><th>起止时间</th><th>持续时长</th><th>农历</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
      </div>

      <div class="card">
        <h2>自定义假期 <span class="r">${(p.customHolidays || []).length} 个</span></h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>名称</th><th>启用</th><th>起止时间</th><th>持续时长</th><th></th></tr></thead>
          <tbody>${customs || `<tr><td colspan="5" class="empty">还没有自定义假期</td></tr>`}</tbody>
        </table></div>
        <div class="btn-row" style="margin-top:10px"><button class="btn ghost sm" data-act="customAdd">添加自定义假期</button></div>
      </div>`;
    },
    tab_joint() {
      const g = G.game;
      const je = g.policies.jointExam;
      const hist = (g.history.joint || []).slice().reverse();
      return `<div class="card">
        <h2>校外联考</h2>
        <div class="hint" style="margin-bottom:10px">参加跨校联考可以了解学校在全省的位置，但会增加学生压力。</div>
        <label class="checkline" style="margin-bottom:12px"><input type="checkbox" ${je.enabled ? "checked" : ""} data-change="jeEnabled"> 参加校外联考</label>
        <div class="row">
          <label class="fld"><span>考试月份</span><input type="number" value="${je.month}" min="1" max="12" data-change="jeMonth" style="width:70px"></label>
          <label class="fld"><span>考试日期</span><input type="number" value="${je.day}" min="1" max="31" data-change="jeDay" style="width:70px"></label>
          <label class="fld"><span>难度</span><input type="number" value="${je.difficulty}" min="0.8" max="1.4" step="0.05" data-change="jeDiff" style="width:70px"></label>
        </div>
      </div>
      <div class="card">
        <h2>联考记录 <span class="r">${hist.length} 次</span></h2>
        ${hist.length ? hist.slice(0, 10).map(h => `<div class="kv"><span class="k">${h.year} 年</span><span class="v">平均 ${h.avg} 分 · 全省约第 ${h.rank} 名</span></div>`).join("") : `<div class="empty">暂无联考记录</div>`}
      </div>`;
    },
  };

  G.actions.planTab = function (el) { G._planTab = el.dataset.t; G.refreshView(); };

  G.actions.boardingType = function (el) {
    G.game.policies.boarding = el.value;
    if (el.value === "full") G.enforceCapacity();
    G.refreshView();
  };
  function updateSched(list, oldName, field, val) {
    for (const x of list) {
      if (x.name !== oldName) continue;
      if (field === "name") x.name = val;
      else if (field === "start") x.start = hmToMins(val);
      else if (field === "end") x.end = hmToMins(val);
    }
  }
  G.actions.schedPresetSel = function (el) {
    G._schedPresetSel = el.value || null;
  };
  G.actions.schedPresetSave = function () {
    G.modal({
      title: "保存作息预设",
      html: `<label class="fld"><span>预设名称</span><input type="text" id="sp-name" maxlength="20" value="我的作息"></label>`,
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "保存", cls: "green", onClick: (body) => {
          const name = (body.querySelector("#sp-name").value || "作息预设").trim();
          const list = loadSchedPresets();
          const d = G.dateFromDay(G.game.time.day);
          list.unshift({
            id: G.uid("sch"),
            name,
            at: `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`,
            schedule: G.deepCopy(G.game.policies.schedule),
            boardingSchedule: G.deepCopy(G.game.policies.boardingSchedule),
          });
          saveSchedPresets(list.slice(0, 30));
          G.toast("作息已保存为预设");
          G.refreshView();
        } },
      ],
    });
  };
  G.actions.schedPresetApply = function () {
    const list = loadSchedPresets();
    const p = list.find((x) => x.id === G._schedPresetSel);
    if (!p) { G.toast("请先选择预设"); return; }
    G.game.policies.schedule = G.deepCopy(p.schedule);
    G.game.policies.boardingSchedule = G.deepCopy(p.boardingSchedule);
    G._holCache = null;
    G.toast(`已应用作息预设「${p.name}」`);
    G.refreshView();
  };
  G.actions.schedPresetDel = function () {
    const list = loadSchedPresets();
    if (!G._schedPresetSel) { G.toast("请先选择预设"); return; }
    const next = list.filter((x) => x.id !== G._schedPresetSel);
    saveSchedPresets(next);
    G._schedPresetSel = null;
    G.toast("已删除该预设");
    G.refreshView();
  };
  G.actions.schedExport = function () {
    const data = JSON.stringify({
      schedule: G.game.policies.schedule,
      boardingSchedule: G.game.policies.boardingSchedule,
      ts: Date.now(),
    }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "作息表_" + G.game.cfg.name + ".json";
    a.click();
  };
  G.actions.schedImport = function () {
    const input = document.getElementById("sched-import-file");
    if (!input) return;
    input.value = "";
    input.onchange = () => {
      const f = input.files && input.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const obj = JSON.parse(reader.result);
          if (!Array.isArray(obj.schedule) || !Array.isArray(obj.boardingSchedule)) throw new Error("格式不正确");
          G.game.policies.schedule = obj.schedule.map((x) => ({ name: String(x.name || "时段"), start: +x.start || 0, end: +x.end || 0 }));
          G.game.policies.boardingSchedule = obj.boardingSchedule.map((x) => ({ name: String(x.name || "时段"), start: +x.start || 0, end: +x.end || 0 }));
          G._holCache = null;
          G.toast("作息表已导入");
          G.refreshView();
        } catch (e) {
          G.toast("导入失败：" + e.message);
        }
      };
      reader.readAsText(f);
    };
    input.click();
  };

  G.actions.schMergeField = function (el) {
    const p = G.game.policies;
    const oldName = el.dataset.name;
    const scope = el.dataset.scope;
    const field = el.dataset.f;
    const val = el.value;
    if (!val) return;
    if (scope !== "board") updateSched(p.schedule, oldName, field, val);
    if (scope !== "day") updateSched(p.boardingSchedule, oldName, field, val);
    // 名称修改时保持两套一致
    if (field === "name" && scope === "both") {
      updateSched(p.boardingSchedule, oldName, "name", val);
    }
    G.refreshView();
  };
  G.actions.schMergeDel = function (el) {
    const p = G.game.policies;
    const name = el.dataset.name;
    const scope = el.dataset.scope;
    if (scope !== "board") p.schedule = p.schedule.filter((x) => x.name !== name);
    if (scope !== "day") p.boardingSchedule = p.boardingSchedule.filter((x) => x.name !== name);
    G.refreshView();
  };
  G.actions.schMergeAdd = function (el) {
    const p = G.game.policies;
    if (el.dataset.scope === "board") {
      const arr = p.boardingSchedule;
      const last = arr[arr.length - 1] || { end: 480 };
      arr.push({ name: "住宿时段", start: last.end, end: last.end + 30 });
    } else {
      // 通用时段：走读与住宿两套作息同时添加，显示为“通用”
      const arr = p.schedule;
      const last = arr[arr.length - 1] || { end: 480 };
      const item = { name: "新时段", start: last.end, end: last.end + 45 };
      arr.push({ ...item });
      if (!p.boardingSchedule.some((x) => x.name === item.name)) {
        p.boardingSchedule.push({ ...item });
      }
    }
    G.refreshView();
  };

  G.actions.bschName = function (el) { G.game.policies.boardingSchedule[+el.dataset.i].name = el.value; };
  G.actions.bschStart = function (el) { G.game.policies.boardingSchedule[+el.dataset.i].start = hmToMins(el.value); G.refreshView(); };
  G.actions.bschEnd = function (el) { G.game.policies.boardingSchedule[+el.dataset.i].end = hmToMins(el.value); G.refreshView(); };
  G.actions.bschDel = function (el) { G.game.policies.boardingSchedule.splice(+el.dataset.i, 1); G.refreshView(); };
  G.actions.bschAdd = function () {
    const s = G.game.policies.boardingSchedule;
    const last = s[s.length - 1] || { end: 480 };
    s.push({ name: "新时段", start: last.end, end: last.end + 45 });
    G.refreshView();
  };

  // 作息
  G.actions.schName = function (el) { G.game.policies.schedule[+el.dataset.i].name = el.value; };
  G.actions.schStart = function (el) { G.game.policies.schedule[+el.dataset.i].start = hmToMins(el.value); G.refreshView(); };
  G.actions.schEnd = function (el) { G.game.policies.schedule[+el.dataset.i].end = hmToMins(el.value); G.refreshView(); };
  G.actions.schDel = function (el) { G.game.policies.schedule.splice(+el.dataset.i, 1); G.refreshView(); };
  G.actions.schAdd = function () {
    const s = G.game.policies.schedule;
    const last = s[s.length - 1] || { start: 480, end: 525 };
    s.push({ name: "新时段", start: last.end, end: last.end + 45 });
    G.refreshView();
  };

  // 课表
  G.actions.quotaChange = function (el) {
    const p = G.game.policies;
    const grade = G._quotaGrade || 1;
    if (!p.weeklyQuotaGrades) p.weeklyQuotaGrades = {};
    if (!p.weeklyQuotaGrades[grade]) p.weeklyQuotaGrades[grade] = G.deepCopy(p.weeklyQuota || {});
    p.weeklyQuotaGrades[grade][el.dataset.k] = G.clamp(+el.value || 0, 0, 30);
  };
  G.actions.perDayChange = function (el) {
    const p = G.game.policies;
    const grade = G._quotaGrade || 1;
    if (!p.classesPerDayGrades) p.classesPerDayGrades = {};
    p.classesPerDayGrades[grade] = G.clamp(+el.value || 1, 1, 16);
    G.refreshView();
  };
  // 班级实际学习的科目（依据学生选科，未选科则为九科）
  G.classSubjects = function (cls) {
    const g = G.game;
    const stus = g.students.filter((s) => s.cls === cls && s.status === "在读");
    const counts = {};
    for (const s of stus) if (s.subj) for (const sub of s.subj) counts[sub] = (counts[sub] || 0) + 1;
    const subs = Object.keys(counts);
    return subs.length ? subs : G.SUBJECTS.slice();
  };

  function buildTimetable(quota, perDay, grade, classSubs) {
    const days = 5;
    const slots = perDay * days;
    const counts = {};
    let pool = [];
    for (const k in quota) {
      const n = Math.max(0, +quota[k] || 0);
      if (!n) continue;
      counts[k] = (counts[k] || 0) + n;
      for (let i = 0; i < n; i++) pool.push(k);
    }
    // 自动补齐：课时要求是最低值，不足的格子用班级科目补足
    const fillSubs = (classSubs || G.SUBJECTS).filter((x) => x !== "自习");
    while (pool.length < slots) {
      const k = fillSubs.length ? fillSubs[Math.floor(Math.random() * fillSubs.length)] : "自习";
      pool.push(k);
      counts[k] = (counts[k] || 0) + 1;
    }
    if (pool.length > slots) {
      pool = pool.slice(0, slots);
      for (const k in counts) delete counts[k];
      for (const k of pool) counts[k] = (counts[k] || 0) + 1;
    }

    const sat = Array.from({ length: perDay }, () => "自习");
    const sun = Array.from({ length: perDay }, () => "休息");

    // 高三年级：连堂排列（同一科目连续两节），并分散到各天，避免一天全是同一科
    if (grade === 3) {
      const groups = [];
      for (const sub in counts) {
        let n = counts[sub];
        while (n >= 2) { groups.push({ sub, n: 2 }); n -= 2; }
        if (n === 1) groups.push({ sub, n: 1 });
      }
      G.shuffle(groups);
      const grid = Array.from({ length: days }, () => []);
      const daySub = Array.from({ length: days }, () => ({}));
      let cursor = 0;
      for (const grp of groups) {
        for (let t = 0; t < days; t++) {
          const d = (cursor + t) % days;
          if (grid[d].length + grp.n > perDay) continue;
          if ((daySub[d][grp.sub] || 0) + grp.n > 2) continue; // 每天同一科目最多两节
          for (let i = 0; i < grp.n; i++) grid[d].push(grp.sub);
          daySub[d][grp.sub] = (daySub[d][grp.sub] || 0) + grp.n;
          cursor = (d + 1) % days;
          break;
        }
      }
      for (let d = 0; d < days; d++) {
        while (grid[d].length < perDay) grid[d].push("自习");
      }
      return { week: grid, saturday: sat, sunday: sun };
    }

    // 高一、高二：自习优先排到下午第七~九节，其余科目填充前段
    const grid = Array.from({ length: days }, () => Array(perDay).fill(null));
    const backStart = Math.max(0, perDay - 3);
    let selfStudy = counts["自习"] || 0;
    while (selfStudy > 0) {
      let placed = false;
      for (let d = 0; d < days && selfStudy > 0; d++) {
        for (let s = perDay - 1; s >= backStart; s--) {
          if (grid[d][s] === null) { grid[d][s] = "自习"; selfStudy--; placed = true; break; }
        }
      }
      if (!placed) break;
    }
    while (selfStudy > 0) {
      let placed = false;
      for (let d = 0; d < days && selfStudy > 0; d++) {
        for (let s = 0; s < backStart; s++) {
          if (grid[d][s] === null) { grid[d][s] = "自习"; selfStudy--; placed = true; break; }
        }
      }
      if (!placed) break;
    }
    const remaining = {};
    for (const k in counts) if (k !== "自习") remaining[k] = counts[k];
    const capOf = (k) => Math.max(1, Math.ceil((remaining[k] || 0) / days) + 1);
    const dayCount = Array.from({ length: days }, () => ({}));
    const list = [];
    for (let s = 0; s < perDay; s++) for (let d = 0; d < days; d++) if (grid[d][s] === null) list.push([d, s]);
    for (const [d, s] of list) {
      let cands = Object.keys(remaining).filter((k) => remaining[k] > 0 && (dayCount[d][k] || 0) < capOf(k));
      if (!cands.length) cands = Object.keys(remaining).filter((k) => remaining[k] > 0);
      if (!cands.length) { grid[d][s] = "自习"; continue; }
      const weights = cands.map((k) => remaining[k]);
      const sum = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * sum;
      let pick = cands[cands.length - 1];
      for (let i = 0; i < cands.length; i++) { r -= weights[i]; if (r <= 0) { pick = cands[i]; break; } }
      grid[d][s] = pick;
      remaining[pick]--;
      dayCount[d][pick] = (dayCount[d][pick] || 0) + 1;
    }
    for (let d = 0; d < days; d++) {
      const vals = G.shuffle(grid[d].slice(0, backStart));
      for (let i = 0; i < backStart; i++) grid[d][i] = vals[i];
    }
    return { week: grid, saturday: sat, sunday: sun };
  }

  G.actions.genTimetable = function () {
    const g = G.game;
    const p = g.policies;
    const grade = G._quotaGrade || 1;
    const quota0 = (p.weeklyQuotaGrades || {})[grade] || p.weeklyQuota || {};
    let total = 0;
    for (const k in quota0) total += Math.max(0, +quota0[k] || 0);
    const map = p.classesPerDayGrades || (p.classesPerDayGrades = {});
    let perDay = map[grade] || p.classesPerDay || Math.max(1, Math.ceil(total / 5));
    perDay = Math.max(G.clamp(perDay, 1, 16), Math.ceil(total / 5));
    perDay = G.clamp(perDay, 1, 16);
    map[grade] = perDay;

    const classes = Array.from(new Set(g.students.filter((s) => s.status !== "毕业" && s.cls && Math.floor(s.cls / 100) === grade).map((s) => s.cls)));
    if (!p.classTimetables) p.classTimetables = {};
    if (classes.length) {
      for (const cls of classes) {
        const subs = G.classSubjects(cls);
        const q = {};
        for (const k in quota0) if (k === "自习" || subs.includes(k)) q[k] = quota0[k];
        p.classTimetables[cls] = G.deepCopy(buildTimetable(q, perDay, grade, subs));
      }
    } else {
      p.timetable = G.deepCopy(buildTimetable({ ...quota0 }, perDay, grade, G.SUBJECTS));
    }
    G.toast(`已为高${["一", "二", "三"][grade - 1]}生成课表，每天 ${perDay} 节${classes.length ? `，应用到 ${classes.length} 个班` : ""}`);
    G.refreshView();
  };

  G.actions.quotaGrade = function (el) {
    G._quotaGrade = +el.dataset.g;
    G._ttTarget = "all";
    G.refreshView();
  };

  G.actions.rankSel = function (el) { G._rankSel = +el.value; G.refreshView(); };
  G.actions.rankGrade = function (el) { G._rankGrade = +el.dataset.g; G._rankSel = null; G.refreshView(); };
  G.actions.rankBy = function (el) { G._rankBy = el.value; G.refreshView(); };

  G.actions.ttTarget = function (el) {
    G._ttTarget = el.value;
    G.refreshView();
  };
  G.actions.ttReset = function () {
    if (G._ttTarget !== "all" && G.game.policies.classTimetables) {
      delete G.game.policies.classTimetables[G._ttTarget];
    }
    G.refreshView();
  };
  G.actions.ttCell = function (el) {
    const tt = ttOf(G._ttTarget);
    const d = +el.dataset.d, c = +el.dataset.c;
    const arr = d < 5 ? tt.week[d] : d === 5 ? tt.saturday : tt.sunday;
    arr[c] = el.value;
  };
  G.actions.ttAddCol = function () {
    const tt = ttOf(G._ttTarget);
    tt.week.forEach(a => a.push("自习"));
    tt.saturday.push("自习"); tt.sunday.push("休息");
    G.refreshView();
  };
  G.actions.ttDelCol = function () {
    const tt = ttOf(G._ttTarget);
    if (tt.week[0].length <= 1) return;
    tt.week.forEach(a => a.pop());
    tt.saturday.pop(); tt.sunday.pop();
    G.refreshView();
  };

  // 考试
  G.actions.examName = function (el) { G.game.policies.exams[+el.dataset.i].name = el.value; };
  G.actions.examMonth = function (el) { G.game.policies.exams[+el.dataset.i].month = G.clamp(+el.value, 1, 12); };
  G.actions.examDay = function (el) { G.game.policies.exams[+el.dataset.i].day = G.clamp(+el.value, 1, 31); };
  G.actions.examDiff = function (el) { G.game.policies.exams[+el.dataset.i].difficulty = +el.value; };
  G.actions.examEnabled = function (el) { G.game.policies.exams[+el.dataset.i].enabled = el.checked; };
  G.actions.examDel = function (el) { G.game.policies.exams.splice(+el.dataset.i, 1); G.refreshView(); };
  G.actions.examAdd = function () {
    G.modal({
      title: "添加考试",
      html: `<div class="row">
        <label class="fld"><span>名称</span><input type="text" id="ex-name" value="月考"></label>
        <label class="fld"><span>月份</span><input type="number" id="ex-m" value="10" min="1" max="12"></label>
        <label class="fld"><span>日期</span><input type="number" id="ex-d" value="15" min="1" max="31"></label>
        <label class="fld"><span>难度</span><input type="number" id="ex-diff" value="1.0" step="0.05" min="0.8" max="1.3"></label>
      </div>`,
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "添加", cls: "green", onClick: (body) => {
          G.game.policies.exams.push({
            id: G.uid("ex"), name: body.querySelector("#ex-name").value || "月考",
            month: G.clamp(+body.querySelector("#ex-m").value, 1, 12),
            day: G.clamp(+body.querySelector("#ex-d").value, 1, 31),
            difficulty: +body.querySelector("#ex-diff").value || 1, enabled: true,
          });
          G.refreshView();
        } },
      ],
    });
  };

  // 活动
  G.actions.actDel = function (el) { G.game.policies.activities.splice(+el.dataset.i, 1); G.refreshView(); };
  G.actions.actAdd = function () {
    const t = G.dateFromDay(G.game.time.day);
    G.modal({
      title: "安排校园活动",
      html: `<div class="row">
        <label class="fld" style="flex:1"><span>活动名称</span><input type="text" id="ac-name" value="秋季运动会"></label>
      </div>
      <div class="row" style="margin-top:10px">
        <label class="fld"><span>类型</span><select id="ac-type">
          <option>运动会</option><option>艺术节</option><option>球类比赛</option><option>合唱节</option>
          <option>科技节</option><option>成人礼</option><option>社团展示</option><option>其他</option>
        </select></label>
        <label class="fld"><span>日期</span><input type="date" id="ac-date" value="${t.y}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")}"></label>
        <label class="fld"><span>开始时间</span><input type="time" id="ac-time" value="08:00"></label>
        <label class="fld"><span>时长(分钟)</span><input type="number" id="ac-dur" value="360" min="30" max="1440" step="30"></label>
      </div>
      <div class="hint" style="margin-top:8px">活动能显著缓解压力，提升心理状态。</div>`,
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "安排", cls: "green", onClick: (body) => {
          const dstr = body.querySelector("#ac-date").value;
          if (!dstr) return;
          const [y, m, d] = dstr.split("-").map(Number);
          G.game.policies.activities.push({
            id: G.uid("ac"),
            name: body.querySelector("#ac-name").value || "校园活动",
            type: body.querySelector("#ac-type").value,
            startDay: G.dayFromDate(y, m, d),
            startMinute: hmToMins(body.querySelector("#ac-time").value || "08:00"),
            duration: +body.querySelector("#ac-dur").value || 120,
            boost: 10,
          });
          G.addLog(`安排了校园活动「${body.querySelector("#ac-name").value}」`, "info");
          G.refreshView();
        } },
      ],
    });
  };

  // 节假日
  G.actions.weekType = function (el) { G.game.policies.weekSchedule.type = el.value; G._holCache = null; };
  G.actions.mlEnabled = function (el) { G.game.policies.monthlyLeave.enabled = el.checked; G._holCache = null; };
  G.actions.mlField = function (el) {
    const ml = G.game.policies.monthlyLeave;
    const f = el.dataset.f;
    ml[f] = G.clamp(+el.value || 0, 0, f === "md" ? 31 : f === "mh" ? 23 : 23);
    G._holCache = null;
  };
  G.actions.holToggle = function (el) { G.game.policies.holidays[el.dataset.k].enabled = el.checked; G._holCache = null; };
  G.actions.holField = function (el) {
    const c = G.game.policies.holidays[el.dataset.k];
    const f = el.dataset.f;
    c[f] = G.clamp(+el.value || 0, 0, f === "sm" ? 12 : f === "sd" ? 31 : f === "sh" ? 23 : f === "days" ? 60 : 23);
    if (f === "sm" || f === "sd") c.auto = false;
    G._holCache = null;
    G.refreshView();
  };
  function endToDuration(c, em, ed, eh) {
    const startDay = G.dayFromDate(2001, c.sm || 1, c.sd || 1);
    let endDay = G.dayFromDate(2001, em || 1, ed || 1);
    if (endDay < startDay) endDay += 365;
    let diff = (endDay - startDay) * 1440 + ((eh || 0) - (c.sh || 0)) * 60;
    if (diff <= 0) diff += 365 * 1440;
    c.days = Math.floor(diff / 1440);
    c.hours = Math.floor((diff % 1440) / 60);
  }
  G.actions.holEndField = function (el) {
    const c = G.game.policies.holidays[el.dataset.k];
    const tr = el.closest("tr");
    const f = el.dataset.f;
    const get = (key) => {
      const inp = tr.querySelector(`[data-f="${key}"]`);
      return inp ? +inp.value : 0;
    };
    const vals = { em: get("em"), ed: get("ed"), eh: get("eh") };
    vals[f] = +el.value;
    endToDuration(c, vals.em, vals.ed, vals.eh);
    G._holCache = null;
    G.refreshView();
  };
  G.actions.customEndField = function (el) {
    const c = G.game.policies.customHolidays.find(x => x.id === el.dataset.id);
    if (!c) return;
    const tr = el.closest("tr");
    const get = (key) => {
      const inp = tr.querySelector(`[data-f="${key}"]`);
      return inp ? +inp.value : 0;
    };
    const vals = { em: get("em"), ed: get("ed"), eh: get("eh") };
    vals[el.dataset.f] = +el.value;
    endToDuration(c, vals.em, vals.ed, vals.eh);
    G._holCache = null;
    G.refreshView();
  };
  G.actions.holAuto = function (el) { G.game.policies.holidays[el.dataset.k].auto = el.checked; G._holCache = null; G.refreshView(); };
  G.actions.customDel = function (el) {
    G.game.policies.customHolidays = G.game.policies.customHolidays.filter(c => c.id !== el.dataset.id);
    G._holCache = null;
    G.refreshView();
  };
  G.actions.customField = function (el) {
    const c = G.game.policies.customHolidays.find(x => x.id === el.dataset.id);
    if (!c) return;
    const f = el.dataset.f;
    if (f === "name") c.name = el.value;
    else if (f === "enabled") c.enabled = el.checked;
    else c[f] = G.clamp(+el.value || 0, 0, f === "sm" ? 12 : f === "sd" ? 31 : f === "sh" ? 23 : f === "days" ? 60 : 23);
    G._holCache = null;
  };
  G.actions.customAdd = function () {
    const t = G.dateFromDay(G.game.time.day);
    G.modal({
      title: "添加自定义假期",
      html: `<div class="row">
        <label class="fld" style="flex:1"><span>假期名称</span><input type="text" id="ch-name" value="校园文化日" maxlength="20"></label>
      </div>
      <div class="row" style="margin-top:10px">
        <label class="fld"><span>开始</span><div class="row">
          <input type="number" id="ch-sm" value="${t.m}" min="1" max="12" style="width:56px"> 月
          <input type="number" id="ch-sd" value="${t.d}" min="1" max="31" style="width:56px"> 日
          <input type="number" id="ch-sh" value="0" min="0" max="23" style="width:56px"> 时</div></label>
        <label class="fld"><span>时长</span><div class="row">
          <input type="number" id="ch-days" value="1" min="0" max="60" style="width:56px"> 天
          <input type="number" id="ch-hours" value="0" min="0" max="23" style="width:56px"> 时</div></label>
      </div>`,
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "添加", cls: "green", onClick: (body) => {
          G.game.policies.customHolidays = G.game.policies.customHolidays || [];
          G.game.policies.customHolidays.push({
            id: G.uid("ch"),
            name: body.querySelector("#ch-name").value.trim() || "自定义假期",
            enabled: true,
            sm: G.clamp(+body.querySelector("#ch-sm").value, 1, 12),
            sd: G.clamp(+body.querySelector("#ch-sd").value, 1, 31),
            sh: G.clamp(+body.querySelector("#ch-sh").value, 0, 23),
            days: G.clamp(+body.querySelector("#ch-days").value, 0, 60),
            hours: G.clamp(+body.querySelector("#ch-hours").value, 0, 23),
          });
          G._holCache = null;
          G.refreshView();
        } },
      ],
    });
  };

  // 联考
  G.actions.jeEnabled = function (el) { G.game.policies.jointExam.enabled = el.checked; };
  G.actions.jeMonth = function (el) { G.game.policies.jointExam.month = G.clamp(+el.value, 1, 12); };
  G.actions.jeDay = function (el) { G.game.policies.jointExam.day = G.clamp(+el.value, 1, 31); };
  G.actions.jeDiff = function (el) { G.game.policies.jointExam.difficulty = +el.value; };

  // ---------- 事件 ----------
  G.pages.events = {
    title: "校园事件",
    desc: "随机事件与学校日志",
    render() {
      const g = G.game;
      const evs = (g.eventHistory || []).slice(0, 40);
      const logs = g.logs.slice(0, 80);
      return `
        <div class="card">
          <h2>事件记录 <span class="r">${(g.eventHistory || []).length} 条</span></h2>
          ${evs.length ? evs.map(e => `<div class="kv"><span class="k" style="flex:0 0 100px">${G.monthDay(e.day)}</span><span class="v" style="text-align:right;font-weight:400;font-size:12.5px"><b>${G.esc(e.title)}</b> · ${G.esc(e.choice)}<br><span class="mini">${G.esc(e.result)}</span></span></div>`).join("") : `<div class="empty">还没有发生过事件</div>`}
        </div>
        <div class="card">
          <h2>学校日志 <span class="r">最近 ${logs.length} 条</span></h2>
          <div style="max-height:480px;overflow-y:auto">
            ${logs.map(l => `<div class="kv"><span class="k" style="flex:0 0 96px">${G.monthDay(l.t)} ${G.fmtClock(l.m)}</span><span class="v" style="text-align:right;font-weight:400;font-size:12.5px">${G.esc(l.text)}</span></div>`).join("")}
          </div>
        </div>`;
    },
  };

  // ---------- 关于 ----------
  G.UPDATES = [
    {
      v: "1.0.45",
      date: "本次更新",
      items: [
        "厕所出糗事件分为白天与夜间两组，按发生时间严格选用，夜间不会出现课堂内容、白天不会出现熄灯内容",
        "白天、夜间厕所出糗模板各新增 15 条",
      ],
    },
    {
      v: "1.0.44",
      date: "本次更新",
      items: [
        "行为频率调整：白天每 10 分钟一条，夜间（22:30-6:30）每 60~100 分钟一条",
        "严格时间判定：行为描述中的时段词会按当前时间校正，不再出现早上说「下午」的情况",
        "厕所事件强相关：宿舍渴望、课堂被拒持续时间越长越容易出糗，满 8 小时必定出糗",
        "新增 15 条宿舍渴望、15 条课堂如厕请求、15 条厕所出糗模板",
      ],
    },
    {
      v: "1.0.43",
      date: "本次更新",
      items: [
        "夜间（22:30-6:30）只出现夜间内容：就寝、翻身、梦话、查寝、借月光背书、憋尿等",
        "夜间按实际时间判定，休息日、停课日、疫期的深夜同样不会出现白天行为",
        "夜间保留如厕需求表现：熄灯后不能去厕所，需求偏低时更多出现憋尿，并扣减如厕需求",
      ],
    },
    {
      v: "1.0.42",
      date: "本次更新",
      items: [
        "严格校正行为与效果：心理类按正负分组决定心理增减，不再根据文本猜测",
        "生理行为拆分为正向与负向两组，健康、睡眠、休息、饮食的效果与描述一致",
        "学习类行为按描述判断学科增减（走神、瞌睡、抄作业等为减，记笔记、演算等为增）",
        "生活、性格、天气等展示类行为不再附加数值效果，避免出现与描述不符的括注",
      ],
    },
    {
      v: "1.0.41",
      date: "本次更新",
      items: [
        "修正学生行为与括注不符的问题：心理类行为按正/负分组决定增减，并扩充负面词库",
        "0 点后不再产生任何行为动态，避免深夜出现上厕所等与作息不符的内容",
        "高倍速下按 15 分钟步长推进时间再生成行为，消息时间与所处时段保持一致",
        "设施等级改为影响需求供应的「质量」：初级设施供应很少（如厕所数量不足），需升级才能维持饮食、睡眠、休息与如厕需求",
      ],
    },
    {
      v: "1.0.40",
      date: "本次更新",
      items: [
        "新增成就系统：共 30 个成就（普通 18、稀有 8、史诗 4），主页设有入口与进度；达成时右下角浮窗提醒 3 秒，普通浅黄、稀有浅蓝、史诗浅紫，成就名取自成语、俗语与古诗文",
        "公告大屏与公告栏的类别图标（天气、假期、考试、活动、广播等）改为 SVG 图标",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、10 条舆论事件（4 条心理含 1 条严重 + 6 条其他）",
      ],
    },
    {
      v: "1.0.39",
      date: "本次更新",
      items: [
        "广播站改为每日歌单机制：每天早上 8 点将当天要播放的音乐显示在学校大屏上，直到下午大课间结束后撤除",
        "下午大课间结束至次日早上 8 点为编辑时间，可在广播站页面编辑明日歌单；不编写则明天没有音乐，不做改动则沿用当前歌单",
      ],
    },
    {
      v: "1.0.38",
      date: "本次更新",
      items: [
        "删除校园页面的校园平面图，校园页仅保留设施列表",
      ],
    },
    {
      v: "1.0.37",
      date: "本次更新",
      items: [
        "主菜单、设施、事件等图标全部改用 SVG 线性图标绘制，替代原来的文字图标，显示更统一美观",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、10 条舆论事件（4 条心理含 1 条严重 + 6 条其他）",
      ],
    },
    {
      v: "1.0.36",
      date: "本次更新",
      items: [
        "校规新增「早恋」条目：双方各扣 30 分，并按扣分顺序插入到 30 分档中",
      ],
    },
    {
      v: "1.0.35",
      date: "本次更新",
      items: [
        "学生动态窗口从学生形象页移回主页下方，学生形象页仅保留校服照片",
      ],
    },
    {
      v: "1.0.34",
      date: "本次更新",
      items: [
        "新增两张学生形象照片（秋季、冬季），使夏、秋、冬各有两张图片",
        "学生形象改为每年进入各季节时随机选用一张照片，直到该季节结束",
      ],
    },
    {
      v: "1.0.33",
      date: "本次更新",
      items: [
        "学生形象改为真实图片展示：按季节（夏季短袖、秋季长袖、冬季棉服）展示对应校服合影，后续可继续加入更多图片",
        "保留下方实时学生动态窗口",
      ],
    },
    {
      v: "1.0.32",
      date: "本次更新",
      items: [
        "校园平面图绘制更精细：建筑带屋顶、窗户与门，运动场含跑道分道线、球门，并增加篮球场、旗杆与树木",
        "学生形象改为 6 男 6 女全身像，按中国校服样式随季节更换：夏季短袖+短裤/裙、秋季长袖+长裤、冬季棉服+长裤",
      ],
    },
    {
      v: "1.0.31",
      date: "本次更新",
      items: [
        "新增真实昼夜系统：按经纬度计算日出日落时间，日照长短会影响学生心情",
        "新增「校园」页面：以平面图展示教学楼、宿舍、食堂、实验楼、图书馆、体育馆、运动场等设施与在校学生分布",
        "学生页面新增「学生形象」子页：按季节与地区绘制学生形象（夏季短袖、秋季长袖、北方冬季棉服），下方实时展示学生行为；主页的学生动态窗口已迁移至此",
        "调整内蒙古呼伦贝尔、黑龙江大兴安岭、黑河等地冬季气温：平均低于 -30℃，极端寒潮可接近 -50℃",
        "新增极端天气停课：暴雨、暴雪、沙尘暴、台风，或气温低于 -45℃、高于 42℃ 时全天停课，天气好转后恢复",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、10 条舆论事件（4 条心理含 1 条严重 + 6 条其他）",
      ],
    },
    {
      v: "1.0.30",
      date: "本次更新",
      items: [
        "新增天气与气候系统：新增「天气」页面，显示今日天气与未来七日预报（晴、多云、阴、雨、雪、雾、霾、沙尘、冰雹等），并根据所在地区生成合理的温度与湿度（东北、内蒙古冬季寒冷，西北干燥多风沙，南方温暖湿润等）",
        "天气与温湿度会影响学生心情与健康，主页动态会显示学生对天气的反应，公告大屏显示今日天气",
        "新增校服：南方地区为夏季、秋季两套，北方/西北/青藏地区额外增加冬季厚棉服（不含裤装）；高一入学一次性收取校服费并计入学校收入，冬季校服更贵",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、10 条舆论事件（4 条心理含 1 条严重 + 6 条其他）",
      ],
    },
    {
      v: "1.0.29",
      date: "本次更新",
      items: [
        "作息安排新增「作息预设」：可将当前走读/住宿作息保存为预设，下次一键套用、删除；支持导出为文件与导入文件",
      ],
    },
    {
      v: "1.0.28",
      date: "本次更新",
      items: [
        "新增学校收入系统：食堂早中晚餐净收入、住宿费与书本费（每学期一次，2012 年起内蒙古免书本费）、其他杂费，主页新增最近月度收支明细；住宿费与书本费可在招生页调整",
        "学生详情新增“入学中考成绩”，高一刚入学时以中考成绩展示",
        "学生各科成绩统一取整到 0.5（整数或 .5），不再出现其他小数",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、10 条舆论事件（4 条心理含 1 条严重 + 6 条其他）",
      ],
    },
    {
      v: "1.0.27",
      date: "本次更新",
      items: [
        "夜晚（22:30–6:30）学生动态大幅减少；入寝后禁止上厕所，新增 15 条夜间憋尿相关行为",
        "上课时学生也会想上厕所，新增 15 条课堂如厕请求行为：严厉的老师会拒绝、宽容的老师会允许，不同教师严紧程度不同",
        "新增 15 条厕所类出糗事件，课堂被拒绝且如厕需求极低时可能直接引发",
        "修复未开学或 8 月下旬出现课堂类学生动态的问题：新生录取后为「待入学」，9 月 1 日才正式入学并产生行为",
      ],
    },
    {
      v: "1.0.26",
      date: "本次更新",
      items: [
        "调整随机事件触发时机：校园类与学生类事件只在上课日且已开学（有在读学生）时出现，寒暑假、未开学或停课期间不再弹出",
        "舆论事件与节日事件同样需要学校已开学才会触发",
      ],
    },
    {
      v: "1.0.25",
      date: "本次更新",
      items: [
        "修复端午节、中秋节（按农历自动）结束时间显示错误的问题，现按当年农历实际日期计算",
        "修改持续天数/小时后，右侧结束时间会同步更新",
      ],
    },
    {
      v: "1.0.24",
      date: "本次更新",
      items: [
        "课程表按班级选科过滤科目：只排该班实际学习的科目，并把未排满的课时自动补齐到班级科目",
        "高三年级课表改为连堂排列（同一科目连续两节），如「数学 数学 英语 英语……」",
      ],
    },
    {
      v: "1.0.23",
      date: "本次更新",
      items: [
        "修复作息时间表「添加通用时段」被误加到走读专属的问题：现在通用时段会同时加入走读与住宿两套作息，并显示为「通用」",
      ],
    },
    {
      v: "1.0.22",
      date: "本次更新",
      items: [
        "班级师资管理：每个班有且只有一名班主任（只能管本班），每门科目都配有对应教师；一名教师最多带 2 个班或 100 名学生，超出会疲劳并降低教学效果，缺科会拉低整体教学质量",
        "教师临时请假时，系统会从空闲教师中安排临时代课",
        "教师页面新增班级师资一览（班主任与各科教师、缺科标红）与一键分配，教师列表显示任课班级/人数与疲劳状态；教师编制需求改为按班级课时计算",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、10 条舆论事件（4 条心理含 1 条严重 + 6 条其他）",
      ],
    },
    {
      v: "1.0.21",
      date: "本次更新",
      items: [
        "新增重大舆论：心理状态极差的学生可能发生极端不幸事件（概率低于 0.01%），发生时学生数减一，家长到校要求赔偿；选择赔偿可减轻影响，拒绝赔偿将进入司法程序，声誉可能一天损失九成、学校面临罚款",
        "按规则扩充 10 条舆论事件：4 条学生心理类（含 1 条严重重大舆论）、6 条其他类",
      ],
    },
    {
      v: "1.0.20",
      date: "本次更新",
      items: [
        "舆论事件新增「压制消息热度」选项：50% 成功，成功则热度大幅下降、影响变小；失败则热度反弹、影响更大且持续时间延长",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、10 条舆论事件",
      ],
    },
    {
      v: "1.0.19",
      date: "本次更新",
      items: [
        "新增 20 条舆论事件，其中 10 条为学生心理类（如心理休学、自伤、极端倾向、情绪崩溃、心理忽视、宿舍心理霸凌、遗书传闻等），其余覆盖食堂卫生、师德、收费、安全等方向；心理类舆论仅在存在心理状态较差的学生时触发",
      ],
    },
    {
      v: "1.0.18",
      date: "本次更新",
      items: [
        "新增舆论事件：极低概率发生（如学生造谣、极端事件、教师言论、收费质疑等），会在网络上发酵并持续拉低学校声誉",
        "舆论发生后可选择「置之不理」或「出面解释」，两者都会大幅影响声誉，解释可显著减轻后续损失",
        "舆论传播随时代加快：2015 年前传播较慢、影响较小，2015 年后明显加快，2023 年后短时间内迅速发酵、影响大幅上升",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、15 条出糗事件",
      ],
    },
    {
      v: "1.0.17",
      date: "本次更新",
      items: [
        "倍速调整：1x 恢复为每秒推进 1 游戏分钟，0.1x 为每秒推进 1 游戏秒（与现实时间同步），其余档位按倍数递增",
        "校园广播的点歌播放进度改为按游戏时间推进，随倍速变化",
        "修复部分行为与实际影响不符的问题（如肚子饿却显示健康增加），改为饿→饮食下降、困→睡眠下降、累→休息下降，并根据文本判断心理正负",
      ],
    },
    {
      v: "1.0.16",
      date: "本次更新",
      items: [
        "新增学生行为准则与行为分：入学 100 分，违纪按校规扣分（50 记过、30 记大过、10 留校察看、0 进入开除流程），违规者姓名、班级、违纪内容与扣分会在校门口大屏和公告栏公示至少一周；14 条校规长期展示在公告栏",
        "学生成绩越好越守规矩，违纪概率约占全部行为的 0～2%；对学校有贡献的行为可获得加分",
        "学生动态中的行为后以括号标注造成的影响（如“数学 +0.1”“心理 +0.6”）",
        "倍速新增 0.1x、0.25x、0.5x 等档位，1x 即为现实时间（游戏 1 秒 = 现实 1 秒），默认倍速调整",
        "按规则扩充模板：新增 30 条学生行为、20 个随机事件、15 条出糗事件",
      ],
    },
    {
      v: "1.0.15",
      date: "本次更新",
      items: [
        "继续丰富学生行为模板，重点扩充心理活动（正面与负面各增十余条）及课堂、课间等场景",
        "性格新增 8 种：积极向的自信、沉稳、热情、豁达，消极向的焦虑、悲观、自卑、易怒",
        "出糗事件大幅扩充至 100 条，覆盖课堂、操场、食堂、宿舍、考试、演讲等各类场景（触发概率不变）",
      ],
    },
    {
      v: "1.0.14",
      date: "本次更新",
      items: [
        "新增“如厕”需求：长期得不到满足会影响心理与健康，并提高出糗概率；教学楼等级越高越充足",
        "新增「需求」页面：集中查看全校学生的饮食、睡眠、休息、如厕需求，支持筛选需求不足的学生",
      ],
    },
    {
      v: "1.0.13",
      date: "本次更新",
      items: [
        "新增「丢脸（出糗）」行为：如没来得及上厕所、当众摔倒、答非所问等，会使学生心理短暂大幅下降，并在数日内恢复到原水平；恢复时长与性格相关（约一周）",
      ],
    },
    {
      v: "1.0.12",
      date: "本次更新",
      items: [
        "继续扩充学生行为模板：新增生理（吃饭喝水、犯困、生病、体检等）、心理（正面情绪与焦虑、孤独、自我怀疑等）两大类，并补充宿舍、图书馆、运动、社团、社交等场景",
      ],
    },
    {
      v: "1.0.11",
      date: "本次更新",
      items: [
        "扩充姓名模板：新增复姓（欧阳、诸葛等）与更多名字用字",
        "性格扩充到 26 种，并为每种性格加入心理恢复速度、自然下降等参数；部分性格（如阴郁、孤僻、多愁善感）难以自行恢复甚至持续下滑",
        "新增学生生理需求（饮食、睡眠、休息）：需求随时间消耗，长期得不到满足会大幅拉低心理状态；学生详情页新增需求条，行为动态中也会出现挨饿、犯困等表现",
        "继续扩充课堂、课间、食堂、晚自习等学生行为模板",
      ],
    },
    {
      v: "1.0.10",
      date: "本次更新",
      items: [
        "大幅扩充学生行为模板：新增体育、音乐美术、实验、考试等场景，课堂、课间、食堂、宿舍、假期行为更加丰富",
        "新增学生「性格」机制（共 12 种）：性格影响压力累积、心理恢复、学习效率与复读倾向，并会触发专属行为；学生详情页与名单中均可查看",
      ],
    },
    {
      v: "1.0.9",
      date: "本次更新",
      items: [
        "走读生与住宿生作息合并为同一张时间栏，上课、课间等时段共用，住宿生专属时段（如起床、早操、就寝）在右侧单独标注",
      ],
    },
    {
      v: "1.0.8",
      date: "本次更新",
      items: [
        "主页新增「学生动态」窗口，按游戏时间实时滚动展示学生在课堂、课间、食堂、宿舍等场景的行为，并区分学习、生活、健康、心理与纪律",
      ],
    },
    {
      v: "1.0.7",
      date: "本次更新",
      items: [
        "分班规则调整：每个班人数控制在 40～50 人（学生过少时按实际分配），教学楼最高 64 个班，总容量保持 3072 人",
        "随机排课优化：自习尽量安排到每天下午第七～九节，并分散到各天，避免集中",
      ],
    },
    {
      v: "1.0.6",
      date: "本次更新",
      items: [
        "走读生与住宿生的作息时间表合并到「作息安排」页同一处编辑，并明确标注哪一套是住宿生专用作息",
      ],
    },
    {
      v: "1.0.5",
      date: "本次更新",
      items: [
        "修复地图学校点位落到海里或境外的问题（点位限制在本行政区边界内），学校名称统一使用中文数字；优化快速滚动时的文字显示",
        "节假日改为同时显示开始与结束时间，可直接编辑结束时间，自定义假期同样支持",
        "新增研学活动：可自定义研学日期、总时长与范围（本县/地级市/本省），规模越大成本越高，可缓解学生压力",
        "每周课时要求按高一、高二、高三分别设置并分别生成课表，下方可展开查看每个班级的具体课表",
      ],
    },
    {
      v: "1.0.4",
      date: "本次更新",
      items: [
        "修复地图只显示点位、看不到行政区划的问题（调整陆地与水域配色对比），并新增地图放大、缩小、复位以及滚轮/双指缩放与拖拽平移",
        "走读生与住宿生的作息时间表拆分到「作息安排」页分别编辑，住宿制度单独管理，避免混淆",
        "界面图标由 emoji 改为文字/常用符号，避免部分设备缺字导致图标不显示",
      ],
    },
    {
      v: "1.0.3",
      date: "本次更新",
      items: [
        "运动会报名人数完善：系统会自动补足，确保至少 100 名学生参赛（学生不足 100 时全员参加），并在报名名单中显示总人数",
        "扩大办学规模：教学楼最高 48 个班、每班 64 人，宿舍楼最高 3072 个床位，三个年段合计上限 3072 人；学位不足时，超出部分学生触发“转校”事件",
        "新增学校住宿制度：可选全走读、走宿混校、全住宿；住宿生拥有独立作息表（含起床、早操、就寝），只有周末和节假日可以离校",
      ],
    },
    {
      v: "1.0.2",
      date: "本次更新",
      items: [
        "新增休假安排：可选择每周双休/单休、每两周双休/单休，可设置每月月假（精确到小时），支持自由调整所有法定节假日与寒暑假时间，并可添加自定义假期；放假前一天不上晚自习，通知显示在教学楼大屏与学校公告栏",
        "新增校园广播站（2005 年起）：每学期招聘 6 名高一广播员，下午大课间可点歌，底部悬浮显示歌名、点歌人与播放进度，每首间隔 3 秒，上课前 2 分钟截断",
        "新增校园艺术节（2005 年起）：自由编辑节目、顺序与主持人，不设比赛，结束当晚不上晚自习；2015 年后可网络直播提升声誉",
        "新增校运动会（2005 年起）：14 个项目自由选择，赛前一个月各班报名，前三名获金银铜牌与证书，4-8 名获证书，破校记录获特别证书；按年段生成奖牌榜与班级奖，并评选体育道德风尚奖",
      ],
    },
    {
      v: "1.0.1",
      date: "本次更新",
      items: [
        "新增校内排名：每次考试（高考除外）结束 3 天后公布各年段排名，可按总分或任意单科排序",
        "课程表支持按「每周课时要求」随机生成：可自定义每科每周节数与每天节数，课程随机分布且不重复堆叠，生成后仍可逐格手动修改",
        "修正重要事件时间：非典持续 2002-11-16 至 2003-07-05（停课 2003-03-01 至 05-01）；新冠持续 2019-12-30 至 2023-01-08（停课 2020-03-01 至 06-01，期间在家网课、效率下降）",
        "2003 年起高考提前至 6 月 7 日；2003 年与 2022 年使用备用卷，难度最高，考生分数相应降低",
        "新增复读机制：高考后部分学生会选择复读，回到同科的高三班级再读一年，成绩可能上升也可能下降",
        "整体界面改为浅黄色书本暖色调",
      ],
    },
    {
      v: "1.0.0",
      date: "初版",
      items: [
        "从全国县级行政区中选择立校地点，自定义校名（可选地名前缀）",
        "2000 年 7 月 1 日开局，2050 年 6 月 30 日结束，时间自动推进，可 2 的幂次倍速",
        "完整的设施建设与校园管理：教学楼、宿舍、食堂、实验楼、图书馆、体育馆、运动场、艺术楼、医务室、心理咨询室",
        "完整的学生名单与管理系统：成绩、选科、心理与健康状态、休学与请假",
        "完整的教师、后勤与领导班子系统，支持一键招齐与岗位指派",
        "地图功能：本县、地级市、本省、全国四级地图，展示其他学校分布",
        "分省高考分数线（2001-2050，已补齐与预测），2025 年起区分历史/物理类",
        "多类型随机事件，结合历年重大时事与节日，影响后续发展",
        "高考报考结果：展示全部 985 录取学生（姓名、性别、选科、大学、专业），并汇总一本与本科人数",
        "县级、市级、省级、国家级排行榜，按一本率排名",
        "自定义作息时间、课程表、考试时间与难度、校园活动、节假日与校外联考",
        "招生由中考分数线决定生源质量与数量，新学校需多年积累口碑",
        "2003 年非典与 2020 年新冠疫情期间春夏停课；2020 年高考推迟至 7 月 7-9 日",
        "2012 年起内蒙古自治区公办高中免收学费",
      ],
    },
  ];

  G.pages.about = {
    title: "关于与更新",
    desc: "版本、公告与存档",
    render() {
      const g = G.game;
      return `
        <div class="card">
          <h2>${G.esc(g.cfg.name)} <span class="r">版本 v${G.VERSION}</span></h2>
          <div class="kv"><span class="k">校址</span><span class="v">${g.cfg.prov} ${g.cfg.city === g.cfg.prov ? "" : g.cfg.city + " "}${g.cfg.county}</span></div>
          <div class="kv"><span class="k">办学时间</span><span class="v">${G.fmtDate(g.time.day)}</span></div>
          <div class="kv"><span class="k">学校声誉</span><span class="v">${Math.round(g.reputation)} · ${G.reputationLabel(g.reputation)}</span></div>
          <div class="kv"><span class="k">资金</span><span class="v">${G.fmtMoney(g.money * 10000)} 元</span></div>
        </div>
        <div class="card">
          <h2>存档管理</h2>
          <div class="btn-row">
            <button class="btn" data-act="saveGame">保存游戏</button>
            <button class="btn ghost" data-act="exportSave">导出存档</button>
            <button class="btn ghost" data-act="importSave">导入存档</button>
            <button class="btn red" data-act="resetGame">重新开始</button>
          </div>
          <div class="hint" style="margin-top:8px">游戏会自动保存到本地浏览器。导出存档可备份为文件。</div>
          <input type="file" id="import-file" accept=".json" style="display:none">
        </div>
        <div class="card">
          <h2>更新公告</h2>
          ${G.UPDATES.map(u => `<div style="margin-bottom:14px">
            <div class="row between" style="margin-bottom:6px">
              <b>v${u.v}</b><span class="mini">${u.date}</span>
            </div>
            <ul style="margin:0;padding-left:18px;color:var(--muted);font-size:12.5px;line-height:1.8">
              ${u.items.map(i => `<li>${G.esc(i)}</li>`).join("")}
            </ul>
          </div>`).join("")}
        </div>
        <div class="card">
          <h2>玩法提示</h2>
          <ul style="margin:0;padding-left:18px;color:var(--muted);font-size:12.5px;line-height:1.9">
            <li>开局时学校空无一人，请先到「教师」「后勤」一键招齐，再到「领导」指派管理岗位。</li>
            <li>每年 7 月 1 日招生放线，7 月 15 日统计录取。分数线决定生源质量与数量。</li>
            <li>高一第一学期九科同考，学期结束后选六科（语数英 + 3 门选考）。</li>
            <li>学生学习压力过大会导致心理与健康恶化，心理抑郁后极难恢复，甚至休学。</li>
            <li>每年 6 月 30 日高考放榜（2020 年为 7 月 23 日），同时展示排行榜。</li>
            <li>新学校声誉低，生源与成绩需要多年积累，请耐心经营。</li>
          </ul>
        </div>`;
    },
  };

  G.actions.exportSave = function () {
    const data = JSON.stringify(G.game);
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = G.game.cfg.name + "_存档.json";
    a.click();
  };
  G.actions.importSave = function () {
    const input = document.getElementById("import-file");
    if (!input) return;
    input.value = "";
    input.onchange = () => {
      const f = input.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const obj = JSON.parse(reader.result);
          if (!obj.cfg || !obj.time) throw new Error("存档格式不正确");
          G.game = obj;
          G.saveGame(true);
          G.refreshView();
          G.toast("存档已导入");
        } catch (e) {
          G.toast("导入失败：" + e.message);
        }
      };
      reader.readAsText(f);
    };
    input.click();
  };
  G.actions.resetGame = function () {
    G.confirm("重新开始将删除当前进度，确定吗？", () => {
      G.clearSave();
      location.reload();
    });
  };
})();
