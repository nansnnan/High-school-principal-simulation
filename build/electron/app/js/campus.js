/* 校园：通知公告、广播站、艺术节、运动会 */
(function () {
  const G = window.G;

  // ---------- 课间时段 ----------
  function breakWindow(name, day) {
    const sch = (G.game.policies.schedule || []);
    const idx = sch.findIndex((s) => s.name.includes(name));
    if (idx < 0) return null;
    const prev = sch[idx - 1];
    const next = sch[idx + 1];
    return {
      start: prev ? prev.end : sch[idx].start,
      end: next ? next.start : sch[idx].end,
    };
  }
  G.breakWindow = breakWindow;

  // 下午大课间音乐窗口：前一节下课后 2 分钟开始，下一节上课前 2 分钟截断
  G.musicWindow = function () {
    const w = breakWindow("下午大课间");
    if (!w) return null;
    return { start: w.start + 2, end: w.end - 2 };
  };
  G.broadcastWindow = function () {
    return breakWindow("上午大课间");
  };

  // ---------- 通知 ----------
  G.buildNotices = function (day) {
    const g = G.game;
    const t = G.dateFromDay(day);
    const out = [];
    const push = (type, icon, title, text, urgent) => out.push({ type, icon, title, text, urgent: !!urgent });
    // 今日天气
    if (G.todayWeather) {
      const w = G.todayWeather();
      push("weather", "weather", "今日天气", `${w.n}，${w.lo} ~ ${w.hi}°C，湿度 ${w.humid}%。`);
      if (G.isWeatherStop && G.isWeatherStop(day)) {
        push("notice", "stop", "极端天气停课", `受${w.n}影响，今日全天停课，极端天气过后恢复上课。`, true);
      }
    }
    // 今日广播歌单：早上 8 点至下午大课间结束
    const mw = G.musicWindow ? G.musicWindow() : null;
    const bw = G.breakWindow ? G.breakWindow("下午大课间") : null;
    const nowMin = (G.game && G.game.time) ? G.game.time.minute : 0;
    if (g.radio && g.radio.today && g.radio.today.length && nowMin >= 480 && bw && nowMin <= bw.end) {
      const songs = g.radio.today;
      const list = songs.map((s, i) => `${i + 1}.《${s.song}》（${s.name}）`).join("；");
      push("radio", "radio", "今日广播歌单", list);
    }

    if (G.isNightBeforeRest(day)) {
      const tm = G.dateFromDay(day + 1);
      push("notice", "notice", "晚自习取消", `明天（${tm.m}月${tm.d}日）放假，今晚不上晚自习。`, true);
    }
    const ranges = G.holidayRanges(t.y);
    for (const r of ranges) {
      const delta = r.startDay - day;
      if (delta >= 0 && delta <= 6) {
        const days = Math.round((r.endAbs - r.startAbs) / 1440);
        const st = G.dateFromDay(r.startDay);
        push("holiday", "holiday", r.name + "放假安排",
          `${st.y}年${st.m}月${st.d}日${r.startHour ? " " + r.startHour + "时" : ""}起放假，共约 ${days} 天。`, delta <= 1);
      }
    }
    const ml = G.monthlyLeaveRange(t.y, t.m);
    if (ml) {
      const delta = ml.startDay - day;
      if (delta >= 0 && delta <= 3) {
        const st = G.dateFromDay(ml.startDay);
        push("holiday", "holiday", "月假通知", `${st.m}月${st.d}日起放月假。`, delta <= 1);
      }
    }
    for (const e of (g.policies.exams || [])) {
      if (!e.enabled) continue;
      const ed = G.dayFromDate(t.y, e.month, e.day);
      if (ed - day >= 0 && ed - day <= 7) push("exam", "exam", e.name, `${e.month}月${e.day}日举行，请做好准备。`);
    }
    const af = g.policies.artFestival;
    if (af && af.enabled) {
      const ad = G.dayFromDate(t.y, af.sm, af.sd);
      if (ad - day >= 0 && ad - day <= 10) push("activity", "activity", "校园艺术节", `${af.sm}月${af.sd}日举行，共 ${af.items.length} 个节目。`, ad === day);
    }
    const sp = g.policies.sportsMeet;
    if (sp && sp.enabled) {
      const sd = G.dayFromDate(t.y, sp.sm, sp.sd);
      if (sd - day >= 0 && sd - day <= 10) push("activity", "activity", "校运动会", `${sp.sm}月${sp.sd}日起举行，为期 ${sp.days} 天。`, sd === day);
      if (sd - day === 30) push("activity", "activity", "运动会报名", "运动会开始前一个月，各班开始报名。");
    }
    const je = g.policies.jointExam;
    if (je && je.enabled) {
      const jd = G.dayFromDate(t.y, je.month, je.day);
      if (jd - day >= 0 && jd - day <= 7) push("exam", "exam", "校外联考", `${je.month}月${je.day}日参加联考。`);
    }
    // 今日广播
    if (t.y >= 2005 && g.radio.staff.length) {
      const songs = (g.radio.today || []);
      if (songs.length) push("radio", "radio", "校园广播", `下午大课间将播放 ${songs.length} 首歌曲。`);
      push("radio", "radio", "广播站播音", "上午大课间由广播站播报校园新闻与通知。");
    }
    // 最近事件公告
    for (const a of (g.announcements || []).slice(0, 8)) {
      if (day - a.day >= 0 && day - a.day <= (a.showDays || 14)) push("activity", "notice", a.t, a.c, a.violation);
    }
    return out;
  };

  // ---------- 广播站 ----------
  G.radioEligible = function () {
    return G.game.students.filter((s) => s.grade === 1 && s.status === "在读");
  };

  G.hireRadioStaff = function () {
    const g = G.game;
    if (G.dateFromDay(g.time.day).y < 2005) { G.toast("广播站将于 2005 年成立"); return; }
    const year = G.dateFromDay(g.time.day).y;
    const sem = G.dateFromDay(g.time.day).m >= 9 || G.dateFromDay(g.time.day).m <= 1 ? "秋" : "春";
    if (g.radio.lastHire === year + sem) { G.toast("本学期已招聘过广播员"); return; }
    const pool = G.radioEligible().filter((s) => !g.radio.staff.includes(s.id));
    if (pool.length < 6) { G.toast("高一学生不足，至少需要 6 人"); return; }
    const picked = G.shuffle(pool).slice(0, 6);
    g.radio.staff = picked.map((s) => s.id);
    g.radio.lastHire = year + sem;
    for (const s of picked) {
      s.notes.push({ y: year, m: G.dateFromDay(g.time.day).m, t: "加入广播站" });
      s.psych = G.clamp(s.psych + 2, 0, 100);
    }
    G.addLog(`广播站招聘：${picked.map((s) => s.name).join("、")}`, "success");
    G.toast("已招聘 6 名广播员");
    G.refreshView();
  };

  G.radioStaffNames = function () {
    const g = G.game;
    return (g.radio.staff || []).map((id) => {
      const s = g.students.find((x) => x.id === id);
      return s ? s.name : null;
    }).filter(Boolean);
  };

  G.addSong = function (song, cls, studentId, durSec) {
    const g = G.game;
    g.radio.next = g.radio.next || [];
    g.radio.next.push({ id: G.uid("song"), song, cls, name: studentId, dur: Math.max(10, durSec) });
    G.toast("已加入明日歌单");
    G.refreshView();
  };

  // 当前播放状态
  G.radioPlayState = function (day, minute) {
    const g = G.game;
    if (G.dateFromDay(day).y < 2005) return null;
    const w = G.musicWindow();
    if (!w) return null;
    if (minute < w.start || minute >= w.end) return null;
    const t = G.dateFromDay(day);
    if (G.isRestDay(day) || G.isEpidemicStop(day)) return null;
    const songs = (g.radio.today || []);
    if (!songs.length) return null;
    let pos = (minute - w.start) * 60;
    for (let i = 0; i < songs.length; i++) {
      const s = songs[i];
      const dur = s.dur || 180;
      const maxDur = Math.max(10, Math.min(dur, (w.end - w.start) * 60));
      if (pos < Math.min(dur, maxDur)) return { songs, index: i, song: s, played: pos, total: Math.min(dur, maxDur) };
      pos -= Math.min(dur, maxDur);
      if (i < songs.length - 1) {
        if (pos < 3) return { songs, index: i, gap: true, next: songs[i + 1], remain: 3 - pos };
        pos -= 3;
      }
    }
    return null;
  };

  // ---------- 艺术节 ----------
  G.holdArtFestival = function (day) {
    const g = G.game;
    const af = g.policies.artFestival;
    const t = G.dateFromDay(day);
    g._artDone = g._artDone || {};
    if (g._artDone[t.y]) return;
    g._artDone[t.y] = true;
    const live = af.live && t.y >= 2015;
    let msg = `${t.y}年校园艺术节举行，共 ${af.items.length} 个节目`;
    if (live) {
      g.reputation = G.clamp(g.reputation + 3, 0, 100);
      msg += "，并在网络平台直播";
    }
    for (const s of g.students) {
      if (s.status === "在读") { s.psych = G.clamp(s.psych + 5, 0, 100); s.stress = G.clamp(s.stress - 6, 0, 100); }
    }
    G.addLog(msg, "success");
    g.announcements = g.announcements || [];
    g.announcements.unshift({ day, t: "校园艺术节", c: msg + "。" });
    if (g.announcements.length > 20) g.announcements.length = 20;
    // 当天晚自习取消
    g._noEveningStudyDay = day;
  };

  // ---------- 运动会 ----------
  function perfOf(ev, stu, year) {
    const t = G.clamp(stu.health / 100 * 0.7 + Math.random() * 0.3, 0, 1);
    let v;
    if (ev.lower) v = ev.lo + (ev.hi - ev.lo) * (1 - t);
    else v = ev.lo + (ev.hi - ev.lo) * t;
    const boost = Math.max(0, year - 2000) * 0.0006; // 2027 后为推测的稳步提升
    v = ev.lower ? v * (1 - boost) : v * (1 + boost);
    v *= 1 + G.rand(-0.02, 0.02);
    return Math.round(v * 100) / 100;
  }

  G.sportsSignup = function (year) {
    const g = G.game;
    const sp = g.policies.sportsMeet;
    if (sp.signups && sp.signups.year === year) return;
    const data = {};
    for (const evk of sp.events) {
      data[evk] = [];
      for (let grade = 1; grade <= 3; grade++) {
        const classes = Array.from(new Set(g.students.filter((s) => s.grade === grade && s.status === "在读").map((s) => s.cls))).filter(Boolean);
        for (const cls of classes) {
          const pool = g.students.filter((s) => s.grade === grade && s.cls === cls && s.status === "在读");
          if (!pool.length) continue;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          data[evk].push({ id: pick.id, name: pick.name, cls, grade });
        }
      }
    }
    // 保证至少 100 名不同学生报名（学生不足时全员参加）
    const active = g.students.filter((s) => s.status === "在读");
    const target = Math.min(100, active.length);
    const signed = new Set();
    for (const evk in data) for (const p of data[evk]) signed.add(p.id);
    if (signed.size < target) {
      const rest = G.shuffle(active.filter((s) => !signed.has(s.id)));
      let ri = 0;
      for (const evk of sp.events) {
        while (signed.size < target && ri < rest.length) {
          const stu = rest[ri++];
          if (!data[evk].some((p) => p.id === stu.id)) {
            data[evk].push({ id: stu.id, name: stu.name, cls: stu.cls, grade: stu.grade });
            signed.add(stu.id);
          }
        }
        if (signed.size >= target) break;
      }
      // 仍不足时允许同一学生兼报
      let guard = 0;
      while (signed.size < target && guard < 2000) {
        guard++;
        const stu = active[Math.floor(Math.random() * active.length)];
        if (!stu) break;
        const evk = sp.events[Math.floor(Math.random() * sp.events.length)];
        if (evk && !data[evk].some((p) => p.id === stu.id)) {
          data[evk].push({ id: stu.id, name: stu.name, cls: stu.cls, grade: stu.grade });
          signed.add(stu.id);
        }
      }
    }
    sp.signups = { year, data, total: signed.size };
    G.addLog(`${year}年运动会报名完成，共 ${signed.size} 名学生参赛`, "info");
  };

  G.holdSportsMeet = function (year) {
    const g = G.game;
    const sp = g.policies.sportsMeet;
    if (sp.results && sp.results.year === year) return;
    if (!sp.signups || sp.signups.year !== year) G.sportsSignup(year);
    const eventDefs = {};
    for (const e of G.SPORTS_EVENTS) eventDefs[e.k] = e;
    const results = { year, events: {}, medals: {}, awards: {}, records: [] };
    for (let grade = 1; grade <= 3; grade++) results.medals[grade] = {};
    const winners = [];

    for (const evk of sp.events) {
      const ev = eventDefs[evk];
      if (!ev) continue;
      const list = (sp.signups.data[evk] || []).slice();
      if (!list.length) continue;
      for (const p of list) {
        const stu = g.students.find((s) => s.id === p.id);
        p.score = perfOf(ev, stu || { health: 70 }, year);
      }
      list.sort((a, b) => (ev.lower ? a.score - b.score : b.score - a.score));
      const rows = list.map((p, i) => {
        const medal = i === 0 ? "金" : i === 1 ? "银" : i === 2 ? "铜" : null;
        if (i < 3) {
          const m = results.medals[p.grade][p.cls] = results.medals[p.grade][p.cls] || { g: 0, s: 0, b: 0 };
          if (i === 0) m.g++; else if (i === 1) m.s++; else m.b++;
        }
        return { rank: i + 1, id: p.id, name: p.name, cls: p.cls, grade: p.grade, score: p.score, medal, cert: i < 8, record: false };
      });
      // 破校记录
      const rec = g.sportsRecords[evk];
      if (rec) {
        const best = rows[0];
        const better = ev.lower ? best.score < rec.value : best.score > rec.value;
        if (better) {
          best.record = true;
          results.records.push({ ev: ev.n, name: best.name, cls: best.cls, value: best.score, old: rec.value, oldYear: rec.year });
          g.sportsRecords[evk] = { value: best.score, year, name: best.name };
        }
      } else if (rows.length) {
        g.sportsRecords[evk] = { value: rows[0].score, year, name: rows[0].name };
      }
      results.events[evk] = rows;
      for (const r of rows) winners.push(r);
    }
    // 学生状态加成
    for (const r of winners) {
      const stu = g.students.find((s) => s.id === r.id);
      if (!stu) continue;
      if (r.rank <= 3) { stu.psych = G.clamp(stu.psych + 8, 0, 100); stu.health = G.clamp(stu.health + 4, 0, 100); }
      else if (r.rank <= 8) { stu.psych = G.clamp(stu.psych + 4, 0, 100); stu.health = G.clamp(stu.health + 2, 0, 100); }
      if (r.record) { stu.psych = G.clamp(stu.psych + 12, 0, 100); stu.reputation = (stu.reputation || 0) + 1; }
    }
    // 班级奖与道德风尚奖
    for (let grade = 1; grade <= 3; grade++) {
      const arr = Object.keys(results.medals[grade]).map((cls) => ({ cls, ...results.medals[grade][cls] }));
      arr.sort((a, b) => b.g - a.g || b.s - a.s || b.b - a.b);
      results.awards[grade] = arr.slice(0, 3).map((x) => x.cls);
    }
    const allCls = [];
    for (let grade = 1; grade <= 3; grade++) {
      const clsSet = new Set(g.students.filter((s) => s.grade === grade && s.status === "在读").map((s) => s.cls));
      for (const c of clsSet) allCls.push({ grade, cls: c });
    }
    results.sportsmanship = G.shuffle(allCls).slice(0, 2).map((x) => x.grade + "年" + x.cls + "班");
    sp.results = results;
    sp.awardedYear = year;
    g.stats.activities = (g.stats.activities || 0) + 1;
    G.addLog(`${year}年校运动会圆满结束，共产生 ${winners.filter((w) => w.medal).length} 枚奖牌`, "success");
    g.announcements = g.announcements || [];
    g.announcements.unshift({ day: g.time.day, t: "校运动会", c: `${year}年校运动会结束，奖牌榜已更新。` });
    if (g.announcements.length > 20) g.announcements.length = 20;
  };

  // ---------- 研学 ----------
  G.tourCostPerStudent = function (scope) {
    return scope === "county" ? 0.003 : scope === "city" ? 0.012 : scope === "prov" ? 0.035 : 0.008; // 万元/人
  };
  G.tourPlan = function () {
    const g = G.game;
    const st = g.policies.studyTour || {};
    const active = g.students.filter((s) => s.status === "在读").length;
    const per = G.tourCostPerStudent(st.scope);
    return { students: active, per, total: active * per };
  };
  G.holdStudyTour = function (day) {
    const g = G.game;
    const st = g.policies.studyTour;
    if (!st || !st.enabled) return;
    const plan = G.tourPlan();
    if (plan.students < 1) return;
    if (g.money < plan.total) {
      G.addLog("研学活动因经费不足取消", "warn");
      return;
    }
    g.money -= plan.total;
    const scopeName = st.scope === "county" ? "本县" : st.scope === "city" ? "地级市" : "本省";
    for (const s of g.students) {
      if (s.status !== "在读") continue;
      s.psych = G.clamp(s.psych + 6, 0, 100);
      s.health = G.clamp(s.health + 2, 0, 100);
      s.stress = G.clamp(s.stress - 8, 0, 100);
    }
    g.stats.activities = (g.stats.activities || 0) + 1;
    g._tourDay = day;
    G.addLog(`${scopeName}研学活动举行，共 ${plan.students} 人参加，花费 ${plan.total.toFixed(2)} 万元`, "success");
    g.announcements = g.announcements || [];
    g.announcements.unshift({ day, t: "研学活动", c: `组织学生前往${scopeName}开展研学，共 ${plan.students} 人参加。` });
    if (g.announcements.length > 20) g.announcements.length = 20;
  };

  // ---------- 每日校园事件 ----------
  G.campusDaily = function (day) {
    const g = G.game;
    const t = G.dateFromDay(day);
    if (t.y < 2005) return;
    // 清理离职广播员
    if (g.radio.staff && g.radio.staff.length) {
      g.radio.staff = g.radio.staff.filter((id) => g.students.some((s) => s.id === id && s.status === "在读"));
    }
    // 广播员招聘提醒
    if ((t.m === 2 && t.d === 1) || (t.m === 9 && t.d === 1)) {
      G.addLog("新学期开始，可以前往「活动」招聘广播站人员", "info");
    }
    // 研学
    const st = g.policies.studyTour;
    if (st && st.enabled && t.m === st.sm && t.d === st.sd) G.holdStudyTour(day);
    // 艺术节
    const af = g.policies.artFestival;
    if (af && af.enabled && t.m === af.sm && t.d === af.sd) G.holdArtFestival(day);
    // 运动会
    const sp = g.policies.sportsMeet;
    if (sp && sp.enabled) {
      const startDay = G.dayFromDate(t.y, sp.sm, sp.sd);
      if (day === startDay - 30) G.sportsSignup(t.y);
      if (day === startDay) G.holdSportsMeet(t.y);
    }

  };
})();
