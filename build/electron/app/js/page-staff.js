/* 页面：教师 / 后勤 / 领导 */
(function () {
  const G = window.G;

  function staffSummary() {
    const g = G.game;
    const tAvg = g.teachers.length ? g.teachers.reduce((a, t) => a + t.quality, 0) / g.teachers.length : 0;
    const mAvg = g.teachers.length ? g.teachers.reduce((a, t) => a + t.morale, 0) / g.teachers.length : 0;
    const salary = G.monthlySalaryCost(G.dateFromDay(g.time.day).y);
    return { tAvg, mAvg, salary };
  }

  G.pages.teachers = {
    title: "教师队伍",
    desc: "招聘、培训与管理教师",
    render() {
      const g = G.game;
      const year = G.dateFromDay(g.time.day).y;
      const need = G.teacherNeed();
      const s = staffSummary();
      const bySubj = {};
      for (const t of g.teachers) bySubj[t.subject] = (bySubj[t.subject] || 0) + 1;
      const list = g.teachers.slice().sort((a, b) => b.quality - a.quality);
      const classes = G.allClasses();
      const cstaff = g.policies.classStaff || {};
      let covered = 0, slotted = 0;
      for (const cls of classes) { const e = cstaff[cls]; if (!e) continue; slotted += G.SUBJECTS.length; covered += G.SUBJECTS.length - (e.missing || []).length; }
      const coverRate = slotted ? Math.round(covered / slotted * 100) : 100;
      const overloadedCount = g.teachers.filter(t => t.overloaded).length;
      return `
        <div class="grid g4" style="margin-bottom:14px">
          <div class="stat-box"><div class="v">${g.teachers.length}<span style="font-size:12px;color:var(--muted)">/${need}</span></div><div class="l">教师（实/需）</div></div>
          <div class="stat-box"><div class="v">${s.tAvg.toFixed(0)}</div><div class="l">平均教学质量</div></div>
          <div class="stat-box"><div class="v">${s.mAvg.toFixed(0)}</div><div class="l">平均满意度</div></div>
          <div class="stat-box"><div class="v">${s.salary.toFixed(1)}<span style="font-size:12px">万</span></div><div class="l">月工资支出</div></div>
          <div class="stat-box"><div class="v" style="color:${coverRate < 100 ? "var(--red)" : "var(--green)"}">${coverRate}%</div><div class="l">班级师资覆盖率</div><div class="sub">${overloadedCount} 名教师疲劳</div></div>
        </div>
        <div class="card">
          <h2>招聘 <span class="r">教师需求随学生人数增长</span></h2>
          <div class="row" style="margin-bottom:10px">
            <label class="fld"><span>招聘标准</span>
              <select id="hire-standard">
                <option value="0.5">宽松（薪资低，质量一般）</option>
                <option value="0.7" selected>普通（均衡）</option>
                <option value="0.9">严格（薪资高，质量好）</option>
              </select>
            </label>
            <button class="btn" data-act="fillTeachers">一键招齐（补齐 ${Math.max(0, need - g.teachers.length)} 人）</button>
            <button class="btn ghost" data-act="hireTeacher">按科目招聘</button>
          </div>
          <div class="tag-line">
            ${G.SUBJECTS.map(sub => `<span class="pill ${(bySubj[sub] || 0) >= 1 ? "blue" : "red"}">${sub} ${bySubj[sub] || 0}</span>`).join("")}
          </div>
          ${g.teachers.length < need ? `<div class="hint" style="margin-top:8px;color:var(--orange)">教师不足会降低教学效率，影响学生成绩成长。</div>` : ""}
        </div>
        <div class="card">
          <h2>班级师资 <span class="r">班主任唯一，每科须有任课教师</span></h2>
          <div class="row between" style="margin-bottom:10px">
            <span class="hint">每名教师最多带 2 个班或 100 名学生，超出将疲劳并降低教学效果。</span>
            <button class="btn sm" data-act="assignStaff">一键分配师资</button>
          </div>
          ${classes.length ? `<div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>班级</th><th>班主任</th>${G.SUBJECTS.map(x => `<th>${x}</th>`).join("")}</tr></thead>
            <tbody>${classes.map(cls => {
              const e = cstaff[cls] || { subject: {}, missing: G.SUBJECTS, head: null };
              const nm = (id) => { const t = g.teachers.find(x => x.id === id); return t ? G.esc(t.name) : `<span class="pill red">缺</span>`; };
              return `<tr><td><b>${cls}</b></td><td>${e.head ? nm(e.head) : `<span class="pill red">缺</span>`}</td>${G.SUBJECTS.map(sub => `<td>${e.subject[sub] ? nm(e.subject[sub]) : `<span class="pill red">缺</span>`}</td>`).join("")}</tr>`;
            }).join("")}</tbody>
          </table></div>` : `<div class="empty">还没有班级，招生分班后可分配师资</div>`}
        </div>
        <div class="card">
          <h2>教师名单 <span class="r">${list.length} 人</span></h2>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>姓名</th><th>性别</th><th>科目</th><th>学历</th><th>职称</th><th>任课</th><th>教学质量</th><th>满意度</th><th>年薪(万)</th><th>职务</th><th>操作</th></tr></thead>
              <tbody>
                ${list.length ? list.map(t => {
                  const roleName = t.role ? (G.LEADER_ROLES.find(r => r.key === t.role) || {}).name || "—" : "—";
                  return `<tr>
                    <td><b>${G.esc(t.name)}</b></td>
                    <td>${t.gender}</td>
                    <td>${t.subject}</td>
                    <td>${t.edu}</td>
                    <td>${t.title}</td>
                    <td class="mini">${t.classCount || 0} 班/${t.studentCount || 0} 人${t.overloaded ? ' <span class="pill red">疲劳</span>' : ""}${t.isHead ? ' <span class="pill gold">班主任</span>' : ""}</td>
                    <td><span class="mono">${t.quality}</span></td>
                    <td><span class="pill ${t.morale > 60 ? "green" : t.morale > 40 ? "orange" : "red"}">${Math.round(t.morale)}</span></td>
                    <td class="mono">${G.teacherSalary(t, year)}</td>
                    <td>${roleName}</td>
                    <td>
                      <button class="btn sm ghost" data-act="trainTeacher" data-id="${t.id}">培训</button>
                      <button class="btn sm red" data-act="fireTeacher" data-id="${t.id}">解聘</button>
                    </td>
                  </tr>`;
                }).join("") : `<tr><td colspan="11" class="empty">还没有教师，请先招聘。</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>`;
    },
  };

  G.actions.fillTeachers = function (el) {
    const std = +(document.getElementById("hire-standard") || {}).value || 0.7;
    const g = G.game;
    const need = G.teacherNeed();
    const add = Math.max(0, need - g.teachers.length);
    if (!add) { G.toast("教师已满足需求"); return; }
    G.hireTeachers(add, std, G.dateFromDay(g.time.day).y);
    g._qualityBias = std;
    G.addLog(`招聘教师 ${add} 人`, "success");
    G.refreshView();
  };

  G.actions.hireTeacher = function () {
    const subjOpts = G.SUBJECTS.map(s => `<option value="${s}">${s}</option>`).join("");
    G.modal({
      title: "按科目招聘教师",
      html: `
        <div class="row" style="margin-bottom:10px">
          <label class="fld"><span>科目</span><select id="ht-subj">${subjOpts}</select></label>
          <label class="fld"><span>人数</span><input type="number" id="ht-num" value="1" min="1" max="20"></label>
          <label class="fld"><span>标准</span><select id="ht-std"><option value="0.5">宽松</option><option value="0.7" selected>普通</option><option value="0.9">严格</option></select></label>
        </div>
        <div class="hint">师资质量越高，学生成绩成长越好，但薪资支出也更高。</div>`,
      buttons: [
        { label: "取消", cls: "ghost" },
        { label: "招聘", cls: "green", onClick: (body) => {
          const subj = body.querySelector("#ht-subj").value;
          const n = Math.max(1, Math.min(20, +body.querySelector("#ht-num").value || 1));
          const std = +body.querySelector("#ht-std").value;
          for (let i = 0; i < n; i++) G.game.teachers.push(G.createTeacher(subj, G.dateFromDay(G.game.time.day).y, std));
          G.addLog(`招聘${subj}教师 ${n} 人`, "success");
          G.refreshView();
        } },
      ],
    });
  };

  G.actions.assignStaff = function () {
    G.assignClassStaff();
    const staff = G.game.policies.classStaff || {};
    let miss = 0;
    for (const cls in staff) miss += (staff[cls].missing || []).length;
    if (miss) G.toast(`师资已分配，仍有 ${miss} 个科目缺教师，请继续招聘`);
    else G.toast("师资已分配，各班科目齐全");
    G.refreshView();
  };

  G.actions.trainTeacher = function (el) {
    const g = G.game;
    const t = g.teachers.find(x => x.id === el.dataset.id);
    if (!t) return;
    if (t.quality >= 97) { G.toast("该教师已达很高水平"); return; }
    G.confirm(`花费 5 万元送 ${t.name} 参加培训？教学质量将提升。`, () => {
      if (g.money < 5) { G.toast("资金不足"); return; }
      g.money -= 5;
      t.quality = Math.min(97, t.quality + G.randInt(3, 9));
      t.morale = G.clamp(t.morale + 3, 0, 100);
      G.toast(`${t.name} 教学质量提升至 ${t.quality}`);
      G.refreshView();
    });
  };

  G.actions.fireTeacher = function (el) {
    const g = G.game;
    const t = g.teachers.find(x => x.id === el.dataset.id);
    if (!t) return;
    G.confirm(`确定解聘 ${t.name}？`, () => {
      if (t.role) G.assignLeader(t.role, null);
      g.teachers = g.teachers.filter(x => x.id !== t.id);
      for (const x of g.teachers) x.morale = G.clamp(x.morale - 1, 0, 100);
      G.toast("已解聘");
      G.refreshView();
    });
  };

  // ---------- 后勤 ----------
  G.pages.logistics = {
    title: "后勤保障",
    desc: "食堂、宿舍、安保与校园维护",
    render() {
      const g = G.game;
      const need = G.logisticsNeed();
      const byRole = {};
      for (const l of g.logistics) byRole[l.role] = (byRole[l.role] || 0) + 1;
      const totalNeed = Object.values(need).reduce((a, b) => a + b, 0);
      const avg = g.logistics.length ? g.logistics.reduce((a, l) => a + l.quality, 0) / g.logistics.length : 0;
      return `
        <div class="grid g4" style="margin-bottom:14px">
          <div class="stat-box"><div class="v">${g.logistics.length}<span style="font-size:12px;color:var(--muted)">/${totalNeed}</span></div><div class="l">后勤（实/需）</div></div>
          <div class="stat-box"><div class="v">${avg.toFixed(0)}</div><div class="l">平均服务质量</div></div>
          <div class="stat-box"><div class="v">${(g.logistics.reduce((a, l) => a + G.logiSalary(l, G.dateFromDay(g.time.day).y), 0) / 12).toFixed(1)}万</div><div class="l">月工资支出</div></div>
          <div class="stat-box"><div class="v">${g.money >= 0 ? "正常" : "赤字"}</div><div class="l">财务状况</div></div>
        </div>
        <div class="card">
          <h2>岗位配置 <span class="r">后勤人员影响学生健康与校园运转</span></h2>
          <div class="row" style="margin-bottom:10px">
            <label class="fld"><span>招聘标准</span>
              <select id="logi-standard"><option value="0.5">宽松</option><option value="0.7" selected>普通</option><option value="0.9">严格</option></select>
            </label>
            <button class="btn" data-act="fillLogistics">一键招齐</button>
          </div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>岗位</th><th>现有人数</th><th>需求</th><th>平均素质</th><th></th></tr></thead>
              <tbody>
                ${Object.keys(G.STAFF_ROLES).filter(k => k !== "teacher").map(k => {
                  const have = byRole[k] || 0, nd = need[k] || 0;
                  const q = g.logistics.filter(l => l.role === k);
                  const aq = q.length ? q.reduce((a, l) => a + l.quality, 0) / q.length : 0;
                  return `<tr>
                    <td>${G.STAFF_ROLES[k].name}</td>
                    <td><span class="pill ${have >= nd ? "green" : "orange"}">${have}</span></td>
                    <td>${nd}</td>
                    <td>${aq ? Math.round(aq) : "—"}</td>
                    <td><button class="btn sm ghost" data-act="hireLogi" data-role="${k}">招聘</button></td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <h2>后勤人员名单 <span class="r">${g.logistics.length} 人</span></h2>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>姓名</th><th>性别</th><th>年龄</th><th>岗位</th><th>素质</th><th>满意度</th><th>年薪(万)</th><th>操作</th></tr></thead>
              <tbody>
                ${g.logistics.length ? g.logistics.slice().sort((a, b) => a.role.localeCompare(b.role)).map(l => `
                  <tr>
                    <td><b>${G.esc(l.name)}</b></td><td>${l.gender}</td><td>${Math.round(l.age)}</td>
                    <td>${G.STAFF_ROLES[l.role] ? G.STAFF_ROLES[l.role].name : l.role}</td>
                    <td>${l.quality}</td>
                    <td><span class="pill ${l.morale > 60 ? "green" : "orange"}">${Math.round(l.morale)}</span></td>
                    <td class="mono">${G.logiSalary(l, G.dateFromDay(g.time.day).y)}</td>
                    <td><button class="btn sm red" data-act="fireLogi" data-id="${l.id}">辞退</button></td>
                  </tr>`).join("") : `<tr><td colspan="8" class="empty">暂无后勤人员。</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>`;
    },
  };

  G.actions.fillLogistics = function () {
    const std = +(document.getElementById("logi-standard") || {}).value || 0.7;
    const g = G.game;
    const need = G.logisticsNeed();
    let added = 0;
    for (const role in need) {
      const cur = g.logistics.filter(l => l.role === role).length;
      if (cur < need[role]) {
        for (let i = 0; i < need[role] - cur; i++) g.logistics.push(G.createLogi(role, G.dateFromDay(g.time.day).y));
        added += need[role] - cur;
      }
    }
    if (added) { G.addLog(`招聘后勤人员 ${added} 人`, "success"); G.toast(`招聘后勤 ${added} 人`); }
    else G.toast("后勤人员已满足需求");
    G.refreshView();
  };

  G.actions.hireLogi = function (el) {
    const role = el.dataset.role;
    const g = G.game;
    const std = +(document.getElementById("logi-standard") || {}).value || 0.7;
    const l = G.createLogi(role, G.dateFromDay(g.time.day).y);
    if (std > 0.8) l.quality = Math.min(95, l.quality + 8);
    g.logistics.push(l);
    G.toast(`已招聘 1 名${G.STAFF_ROLES[role].name}`);
    G.refreshView();
  };

  G.actions.fireLogi = function (el) {
    const g = G.game;
    g.logistics = g.logistics.filter(l => l.id !== el.dataset.id);
    G.refreshView();
  };

  // ---------- 领导 ----------
  G.pages.leaders = {
    title: "领导班子",
    desc: "从教师中指派管理岗位",
    render() {
      const g = G.game;
      const teachers = g.teachers.slice().sort((a, b) => b.quality - a.quality);
      const assigned = new Set(Object.values(g.leaders));
      return `
        <div class="card">
          <h2>校长 <span class="r">由你担任</span></h2>
          <div class="kv"><span class="k">校长</span><span class="v">你（玩家）</span></div>
          <div class="hint" style="margin-top:6px">校长负责统筹全局，各项政策由你决定。</div>
        </div>
        <div class="card">
          <h2>管理岗位 <span class="r">${G.LEADER_ROLES.length} 个岗位</span></h2>
          <div class="hint" style="margin-bottom:10px">从教师中指派管理人员，岗位加成与管理者的教学质量相关。一人只能担任一个职务。</div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th>岗位</th><th>职责加成</th><th>当前担任</th><th>指派</th></tr></thead>
              <tbody>
                ${G.LEADER_ROLES.map(r => {
                  const cur = g.leaders[r.key];
                  const curT = cur ? g.teachers.find(t => t.id === cur) : null;
                  return `<tr>
                    <td><b>${r.name}</b></td>
                    <td class="mini">${r.bonus}</td>
                    <td>${curT ? G.esc(curT.name) + ` <span class="mini">(教学 ${curT.quality})</span>` : `<span class="pill red">空缺</span>`}</td>
                    <td>
                      <select data-change="assignLeader" data-role="${r.key}">
                        <option value="">— 空缺 —</option>
                        ${teachers.map(t => `<option value="${t.id}" ${t.role === r.key ? "selected" : ""} ${assigned.has(t.id) && t.role !== r.key ? "disabled" : ""}>${G.esc(t.name)}（${t.subject}，${t.quality}）</option>`).join("")}
                      </select>
                    </td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <h2>管理团队现状</h2>
          <div class="grid g3">
            ${G.LEADER_ROLES.map(r => {
              const has = !!g.leaders[r.key];
              return `<div class="stat-box"><div class="v" style="font-size:15px;color:${has ? "var(--green)" : "var(--red)"}">${has ? G.esc(G.leaderName(r.key)) : "空缺"}</div><div class="l">${r.name}</div></div>`;
            }).join("")}
          </div>
        </div>`;
    },
  };

  G.actions.assignLeader = function (el) {
    G.assignLeader(el.dataset.role, el.value || null);
    G.refreshView();
  };
})();
