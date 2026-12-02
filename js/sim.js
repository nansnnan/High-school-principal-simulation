/* 模拟引擎：时间推进、日程调度、月度结算、财务 */
(function () {
  const G = window.G;
  const DAY_MIN = 1440;
  const SPEEDS = [0.1, 0.25, 0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072];
  // 每现实秒推进的游戏分钟数：0.1x = 每秒 1 游戏秒，1x = 每秒 1 游戏分钟，其余按档位线性
  const SPEED_MULT = [1 / 60, 0.25, 0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072];
  G.SPEED_MULT = SPEED_MULT;
  G.SPEEDS = SPEEDS;

  G.speedMul = function () {
    return SPEED_MULT[G.game.time.speedIndex] || 1;
  };

  // ---------- 假期 ----------
  function lunarDate(year, key) {
    const row = window.CAL_DATA.lunar.find((r) => r.y === year);
    if (!row) return null;
    const v = row[key];
    if (!v) return null;
    const [y, m, d] = v.split("-").map(Number);
    return { y, m, d };
  }
  G.lunarDate = lunarDate;

  G.holidayRanges = function (year) {
    if (G._holCache && G._holCache.year === year) return G._holCache.list;
    const p = G.game.policies;
    const list = [];
    const push = (key, name, sm, sd, sh, days, hours, auto) => {
      if (sm == null || sd == null) return;
      const sDay = G.dayFromDate(year, sm, sd);
      const startAbs = sDay * 1440 + (sh || 0) * 60;
      const endAbs = startAbs + Math.max(0, (days || 0) * 1440 + (hours || 0) * 60);
      if (endAbs <= startAbs) return;
      list.push({ key, name, startDay: sDay, startHour: sh || 0, startAbs, endAbs, auto: !!auto });
    };
    const cfgMap = p.holidays || {};
    for (const tpl of G.HOLIDAY_TEMPLATES) {
      const c = cfgMap[tpl.key];
      if (!c || !c.enabled) continue;
      let sm = c.sm, sd = c.sd, sh = c.sh || 0;
      if (c.auto) {
        const l = lunarDate(year, tpl.key);
        if (l) { sm = l.m; sd = l.d; }
      }
      push(tpl.key, tpl.name, sm, sd, sh, c.days, c.hours || 0, c.auto);
    }
    for (const c of (p.customHolidays || [])) {
      if (!c.enabled || !c.name) continue;
      push("custom_" + c.id, c.name, c.sm, c.sd, c.sh || 0, c.days, c.hours || 0, false);
    }
    G._holCache = { year, list };
    return list;
  };

  G.monthlyLeaveRange = function (year, month) {
    const m = (G.game.policies.monthlyLeave) || {};
    if (!m.enabled) return null;
    const dim = G.daysInMonth(year, month);
    const day = G.dayFromDate(year, month, Math.min(m.md || 28, dim));
    const startAbs = day * 1440 + (m.mh || 0) * 60;
    const endAbs = startAbs + Math.max(0, (m.days || 0) * 1440 + (m.hours || 0) * 60);
    if (endAbs <= startAbs) return null;
    return { key: "monthly", name: "月假", startDay: day, startAbs, endAbs };
  };

  // 周末休息制度
  G.isWeekendRest = function (day) {
    const type = ((G.game.policies.weekSchedule || {}).type) || "weekly_double";
    const wd = G.weekday(day);
    if (wd !== 0 && wd !== 6) return false;
    const t = G.dateFromDay(day);
    const week = Math.floor((day - G.dayFromDate(t.y, 1, 1)) / 7);
    const even = week % 2 === 0;
    if (type === "weekly_double") return true;
    if (type === "weekly_single") return wd === 0;
    if (type === "biweekly_double") return wd === 6 ? even : true;
    if (type === "biweekly_single") return wd === 0 && even;
    return wd === 0;
  };

  G.isRestDay = function (day) {
    if (G.isHoliday(day)) return true;
    return G.isWeekendRest(day);
  };

  G.isHoliday = function (day) {
    const t = G.dateFromDay(day);
    const noon = day * 1440 + 720;
    const ranges = G.holidayRanges(t.y);
    for (const r of ranges) {
      if (noon >= r.startAbs && noon < r.endAbs) return r;
    }
    const ml = G.monthlyLeaveRange(t.y, t.m);
    if (ml && noon >= ml.startAbs && noon < ml.endAbs) return ml;
    return null;
  };

  G.isHolidayAt = function (day, minute) {
    const t = G.dateFromDay(day);
    const abs = day * 1440 + minute;
    const ranges = G.holidayRanges(t.y);
    for (const r of ranges) if (abs >= r.startAbs && abs < r.endAbs) return r;
    const ml = G.monthlyLeaveRange(t.y, t.m);
    if (ml && abs >= ml.startAbs && abs < ml.endAbs) return ml;
    return null;
  };

  // 次日放假则今晚不上晚自习
  G.isNightBeforeRest = function (day) {
    return G.isRestDay(day + 1) && !G.isRestDay(day);
  };

  // 疫情停课：2003 非典 3/1-5/1，2020 新冠 3/1-6/1
  G.isEpidemicStop = function (day) {
    if (day >= G.dayFromDate(2003, 3, 1) && day < G.dayFromDate(2003, 5, 1)) return "非典";
    if (day >= G.dayFromDate(2020, 3, 1) && day < G.dayFromDate(2020, 6, 1)) return "新冠";
    return null;
  };
  // 疫情持续期（用于氛围与事件）
  G.epidemicPeriod = function (day) {
    if (day >= G.dayFromDate(2002, 11, 16) && day <= G.dayFromDate(2003, 7, 5)) return "非典";
    if (day >= G.dayFromDate(2019, 12, 30) && day <= G.dayFromDate(2023, 1, 8)) return "新冠";
    return null;
  };

  // 当月在校天数比例（估算，用于月度结算）
  G.inClassRatio = function (year, month) {
    const dim = G.daysInMonth(year, month);
    let holiday = 0, epi = 0;
    for (let d = 1; d <= dim; d++) {
      const day = G.dayFromDate(year, month, d);
      if (G.isEpidemicStop(day)) epi++;
      else if (G.isRestDay(day) || (G.isWeatherStop && G.isWeatherStop(day))) holiday++;
    }
    if (epi > 0) {
      // 2020 年停课期间在家上网课，效率下降但并非完全停摆
      const ratio = year === 2020 ? 0.45 : 0.05;
      return Math.max(0, (dim - epi - holiday) / dim + (epi / dim) * ratio);
    }
    return (dim - holiday) / dim;
  };

  G.scheduleStudyMinutes = function (sch) {
    let m = 0;
    for (const s of (sch || [])) {
      if (/课|节|早读|自习|辅导/.test(s.name)) m += Math.max(0, s.end - s.start);
    }
    return m || 480;
  };
  G.studyMinutes = function () {
    return G.scheduleStudyMinutes(G.game.policies.schedule);
  };

  // ---------- 月度结算 ----------
  G.settleMonth = function (year, month) {
    const g = G.game;
    const day = G.dayFromDate(year, month, 1);
    const inClass = G.inClassRatio(year, month);
    let tSum = 0, tN = 0;
    for (const t of g.teachers) { tSum += t.quality * (0.7 + t.morale / 300); tN++; }
    const tAvg = tN ? tSum / tN : 28;
    const leaderVice = G.leaderBonus("vice");
    const leaderDean = G.leaderBonus("dean");
    let teacherFactor = (0.42 + tAvg / 100 * 1.05) * (1 + leaderDean * 0.07 + (g._teachBoost || 0));
    // 班级师资覆盖率与教师疲劳
    const cstaff = g.policies.classStaff || {};
    let covered = 0, totalSlots = 0;
    for (const cls in cstaff) {
      totalSlots += G.SUBJECTS.length;
      covered += G.SUBJECTS.length - (cstaff[cls].missing || []).length;
    }
    const coverRate = totalSlots ? covered / totalSlots : 1;
    const overloadRate = g.teachers.length ? g.teachers.filter((t) => t.overloaded).length / g.teachers.length : 0;
    teacherFactor *= (0.65 + 0.35 * coverRate) * (1 - overloadRate * 0.2);
    const fac = g.facilities;
    const facilityFactor = 1 + ((fac.library || 0) + (fac.lab || 0)) / 10 * 0.06 + leaderVice * 0.02;
    let studyMin = G.studyMinutes();
    const studyMinBoard = G.scheduleStudyMinutes(g.policies.boardingSchedule || g.policies.schedule);
    // 放假前一天取消晚自习
    const schList = g.policies.schedule || [];
    const evening = schList.find((x) => x.name.includes("晚自习"));
    if (evening) {
      let offNights = 0;
      const dimM = G.daysInMonth(year, month);
      for (let dd = 1; dd <= dimM; dd++) {
        const dday = G.dayFromDate(year, month, dd);
        if (G.isNightBeforeRest(dday)) offNights++;
      }
      studyMin -= (evening.end - evening.start) * offNights / Math.max(1, dimM);
    }
    const classSize = g.policies.classSize || 45;
    const hasExam = (g.policies.exams || []).some((e) => e.enabled && e.month === month);
    const actBoost = g._activityBoost || 0;
    const ctx = {
      year, month, day, inClassRatio: inClass,
      teacherFactor, facilityFactor,
      studyMinutes: studyMin,
      studyMinBoard,
      classSize,
      examPressure: hasExam ? 7 : 0,
      psychBonus: (fac.psych || 0) * 2.2 + G.leaderBonus("moral") * 5 + (G.buffSum ? G.buffSum("psych") : 0),
      canteenBonus: (fac.canteen || 0) * 2.2 + (G.buffSum ? G.buffSum("health") : 0),
      clinicBonus: (fac.clinic || 0) * 2.5,
      dormOk: (G.dormCapacity() >= g.students.filter((s) => s.status === "在读").length * 0.7),
      relaxBonus: (fac.gym || 0) * 1.2 + (fac.art || 0) * 0.8 + actBoost,
      activityBoost: 1 + actBoost * 0.01 + (fac.psych || 0) * 0.005,
    };
    g._activityBoost = 0;

    for (const s of g.students) {
      if (s.status === "毕业") continue;
      G.settleStudentMonth(s, ctx);
    }

    // 教师成长与流失
    for (const t of g.teachers) {
      t.yearsHere += 1 / 12;
      t.age += 1 / 12;
      t.morale = G.clamp(t.morale + (t.salary > 0 ? 0 : 0) * 0 + G.rand(-1.2, 1.2), 20, 98);
      if (t.age > 60 && Math.random() < 0.08) t._retire = true;
    }
    g.teachers = g.teachers.filter((t) => {
      if (t._retire) {
        if (t.role) G.assignLeader(t.role, null);
        G.addLog(`教师 ${t.name} 退休`, "info");
        return false;
      }
      return true;
    });
    for (const l of g.logistics) {
      l.yearsHere += 1 / 12;
      l.age += 1 / 12;
    }

    G.financeMonth(year, month);
  };

  G.financeMonth = function (year, month) {
    const g = G.game;
    const active = g.students.filter((s) => s.status === "在读" || s.status === "休学").length;
    const boarding = g.students.filter((s) => (s.status === "在读" || s.status === "休学") && s.boarding).length;
    const prov = g.cfg.prov;
    const exemptTuition = prov === "内蒙古自治区" && year >= 2012;
    const exemptBooks = prov === "内蒙古自治区" && year >= 2012;
    const fees = g.fees || { lodging: 600, books: 500 };

    const tuitionIncome = exemptTuition ? 0 : (active * (g.tuition || 0) * 2) / 12 / 10000;
    // 食堂净收入：早中晚三餐，按学生数与食堂等级估算
    const canteenLv = g.facilities.canteen || 0;
    const mealPer = 0.015 * (1 + canteenLv * 0.08);
    const canteenIncome = active * mealPer;
    // 住宿费、书本费：每学期一次（2 月、9 月）
    let dormIncome = 0, bookIncome = 0;
    if (month === 9 || month === 2) {
      dormIncome = (boarding * (fees.lodging || 0)) / 10000;
      if (!exemptBooks) bookIncome = (active * (fees.books || 0)) / 10000;
    }
    // 其他费用（杂费等）
    const otherIncome = active * 0.002;
    // 高一入学一次性校服费（9 月）
    let uniformIncome = 0;
    if (month === 9 && G.uniformInfo) {
      const fresh = g.students.filter((s) => s.enroll === year && (s.status === "在读" || s.status === "待入学")).length;
      uniformIncome = (fresh * G.uniformInfo().fee) / 10000;
    }
    const fiscal = (active * 0.5 * G.inflation(year)) / 12 * (g._fiscalCut || 1);
    const donation = Math.max(0, (g.reputation - 30)) * 0.006 * (g.reputation / 100);
    const expense = G.monthlySalaryCost(year) + G.monthlyUpkeep();
    const income = tuitionIncome + canteenIncome + dormIncome + bookIncome + otherIncome + uniformIncome + fiscal + donation;
    g.money += income - expense;
    g.history.finance.push({
      y: year, m: month,
      income: Math.round(income * 100) / 100, expense: Math.round(expense * 100) / 100,
      bal: Math.round(g.money * 100) / 100,
      tuition: Math.round(tuitionIncome * 100) / 100,
      canteen: Math.round(canteenIncome * 100) / 100,
      dorm: Math.round(dormIncome * 100) / 100,
      books: Math.round(bookIncome * 100) / 100,
      other: Math.round(otherIncome * 100) / 100,
      uniform: Math.round(uniformIncome * 100) / 100,
      fiscal: Math.round(fiscal * 100) / 100,
      donation: Math.round(donation * 100) / 100,
    });
    if (g.history.finance.length > 200) g.history.finance.shift();
    if (g.money < 0) {
      g._debtMonths = (g._debtMonths || 0) + 1;
      if (g._debtMonths === 3) G.addLog("学校资金持续赤字，教职工士气受影响", "danger");
      for (const t of g.teachers) t.morale = G.clamp(t.morale - 2, 10, 100);
    } else {
      g._debtMonths = 0;
    }
  };

  // ---------- 日程 ----------
  G.onNewDay = function (day) {
    const g = G.game;
    // 丢脸事件的心理恢复（数日内回到原水平）
    if (g.shameIds && g.shameIds.length) {
      const remain = [];
      for (const id of g.shameIds) {
        const s = g.students.find((x) => x.id === id);
        if (!s || !s.shame) continue;
        if (day >= s.shame.until) {
          s.shame = null;
          continue;
        }
        s.psych = G.clamp(s.psych + s.shame.amount / Math.max(1, s.shame.until - s.shame.start), 0, 100);
        remain.push(id);
      }
      g.shameIds = remain;
    }
    // 开除流程执行
    if (g.students && g.students.some((x) => x.expelAt != null && x.expelAt <= day)) {
      const out = g.students.filter((x) => x.expelAt != null && x.expelAt <= day);
      for (const s of out) {
        G.addLog(`${s.name}（${s.cls || "—"} 班）因严重违纪被开除学籍`, "danger");
        g.announcements = g.announcements || [];
        g.announcements.unshift({ day, t: "开除决定", c: `${s.name} 因严重违纪，被学校开除学籍。`, showDays: 30 });
      }
      const ids = new Set(out.map((x) => x.id));
      g.students = g.students.filter((x) => !ids.has(x.id));
    }
    const t = G.dateFromDay(day);
    const year = t.y, m = t.m, d = t.d;

    // 每月结算（结算上个月）
    if (d === 1) {
      let py = year, pm = m - 1;
      if (pm === 0) { pm = 12; py--; }
      if (py >= 2000 && !(py === 2000 && pm < 7)) G.settleMonth(py, pm);
    }

    // 学年开学/升级
    if (m === 9 && d === 1) G.newSchoolYear(year);

    // 选科：高一第一学期结束
    if (m === 1 && d === 25) G.triggerSubjectChoice(year);

    // 招生
    if (m === 7 && d === 1) G.openRecruitment(year);
    if (m === 7 && d === 15) G.confirmRecruitment(year);

    // 高考
    const dates = G.gaokaoDates(year);
    if (m === dates[0] && d === dates[1]) {
      G.addLog(`${year}年高考开始`, "info");
    }
    if (day === G.releaseDay(year)) {
      G.processGaokao(year);
      G.uiRefreshBadge && G.uiRefreshBadge();
    }

    // 考试与活动
    G.checkExamsAndActivities(day, year, m, d);

    if (d === 1 && G.checkAchievements) G.checkAchievements();

    // 考试排名公布
    if (g.pendingRanks && g.pendingRanks.length) {
      const due = g.pendingRanks.filter((r) => r.due <= day);
      if (due.length) {
        for (const r of due) G.generateExamRank(r);
        g.pendingRanks = g.pendingRanks.filter((r) => r.due > day);
      }
    }

    // 重大舆论：概率低于 0.01%，需存在心理状态极差的学生
    const lowPsyMajor = g.students.filter((s) => s.status === "在读" && s.psych < 25).length;
    if (lowPsyMajor > 0 && Math.random() < 0.00006) G.triggerMajorOpinion(day);

    // 舆论事件：触发（概率极低）与每日发酵结算
    const hasActiveStudents = g.students.some((s) => s.status === "在读");
    const unresolvedOpinions = (g.publicOpinions || []).filter((o) => o.response && !o.finished).length;
    if (hasActiveStudents && unresolvedOpinions < 2) {
      const lowPsyCount = g.students.filter((s) => s.status === "在读" && s.psych < 12).length;
      const p = 0.00025 + Math.min(0.0012, lowPsyCount * 0.0003);
      if (Math.random() < p) G.triggerPublicOpinion(day);
    }
    G.settlePublicOpinions(day);

    // 教师临时请假与代课
    if (g.teachers.length > 1 && g._subDay !== day && Math.random() < 0.25) {
      const absent = g.teachers[Math.floor(Math.random() * g.teachers.length)];
      const cands = g.teachers.filter((t) => t.id !== absent.id && !t.overloaded);
      const sub = cands.length ? cands[Math.floor(Math.random() * cands.length)] : g.teachers.filter((t) => t.id !== absent.id)[0];
      if (sub) {
        G.addLog(`${absent.name}老师因事请假，${sub.name}老师临时顶替代课`, "info");
        g._subDay = day;
      }
    }

    // 每日确定当天广播歌单（早上 8 点生效显示）
    if (g.radio) {
      g.radio.today = (g.radio.next || []).map((x) => ({ ...x }));
    }

    // 校园活动（广播、艺术节、运动会）
    if (G.campusDaily) G.campusDaily(day);

    // 随机事件
    if (G.tickEvents) G.tickEvents(day, year, m, d);

    // 自动存档（每年 1 次）
    if (m === 9 && d === 1) G.saveGame(true);
    g.dirty++;
  };

  G.newSchoolYear = function (year) {
    const g = G.game;
    let promoted = 0;
    for (const s of g.students) {
      if (s.status === "毕业" || s.status === "退学") continue;
      if (s.status === "待入学") {
        s.status = "在读";
        s.grade = 1;
        promoted++;
        continue;
      }
      if (s.repeat) {
        // 复读生回到现今高三
        s.grade = 3;
        if (s.status === "休学") s.status = "在读";
        promoted++;
        continue;
      }
      const gr = year - s.enroll + 1;
      if (gr > 3) {
        // 未参加高考的（如长期休学）直接毕业
        s.status = "毕业";
        continue;
      }
      s.grade = gr;
      if (s.status === "休学") {
        s.status = "在读";
        s.psych = G.clamp(s.psych + 8, 10, 60);
        s.notes.push({ y: year, m: 9, t: "新学年复学" });
      }
      promoted++;
    }
    // 新生分班
    G.assignClasses();
    G.assignClassStaff();
    G.enforceCapacity();
    G.addLog(`${year}学年开始，在校学生 ${promoted} 人`, "info");
    // 清理过早毕业生
    g.students = g.students.filter((s) => !(s.status === "毕业" && (year - (s.graduatedYear || year)) >= 2));
  };

  G.triggerSubjectChoice = function (year) {
    const g = G.game;
    let n = 0;
    const strategy = g._subjectStrategy || "auto";
    for (const s of g.students) {
      if (s.grade === 1 && !s.subj && s.status !== "毕业") {
        G.chooseSubjects(s, strategy);
        n++;
      }
    }
    if (n) G.addLog(`高一学生完成选科，共 ${n} 人`, "info");
  };

  // ---------- 招生 ----------
  G.openRecruitment = function (year) {
    const g = G.game;
    if (g.recruit && g.recruit.year === year) return;
    const county = G.findCounty(g.cfg.countyCode);
    const rnd = G.seeded("rec" + g.cfg.countyCode + year);
    const popBase = county ? 3000 + (G.hashStr(county.code) % 6000) : 5000;
    const growth = 1 - Math.max(0, year - 2000) * 0.012; // 出生率下降
    const N = Math.max(800, Math.round(popBase * growth * (0.9 + rnd() * 0.2)));
    const localEdu = g.cfg.localEdu || 1;
    let mu = (380 + (localEdu - 0.85) * 160) * (0.98 + (year - 2000) * 0.0025);
    // 让生源水平与所在省份的分数线水平相匹配
    let natAvg = 0, pn = 0;
    for (const p in window.SCORE_DATA.data) {
      const d = window.SCORE_DATA.data[p];
      const idx = G.clamp(year - 2001, 0, 49);
      natAvg += d.h[idx][0]; pn++;
    }
    if (pn) {
      natAvg /= pn;
      mu += (G.scoreLine(g.cfg.prov, year, "h")[0] - natAvg) * 0.55;
    }
    g.recruit = {
      year, N, mu, sd: 72,
      line: g.midLine,
      opened: true,
      result: null,
    };
    G.addLog(`${year}年招生开始，本县中考考生约 ${N} 人，请设定录取分数线`, "info");
  };

  G.recruitPreview = function (line) {
    const r = G.game.recruit;
    if (!r) return { pass: 0, admitted: 0, capacity: 0, attract: 0 };
    const z = (line - r.mu) / r.sd;
    const pass = Math.round(r.N * (1 - G.normCdf(z)));
    // 招生时即将毕业的高三不再占用名额
    const nowY = G.dateFromDay(G.game.time.day).y;
    const active = G.game.students.filter((s) =>
      s.status !== "毕业" && s.status !== "退学" && !(s.enroll + 2 < nowY)).length;
    const capTotal = G.studentCapacity();
    const perGrade = Math.ceil(capTotal / 3);
    const cap = Math.max(0, Math.min(perGrade, capTotal - active));
    const rep = G.game.reputation;
    let attract = 0.06 + rep / 160 + (r.mu + 40 - line) / 900 + (G.game._recruitBoost || 0);
    attract = G.clamp(attract, 0.02, 0.92);
    const admitted = Math.min(cap, Math.round(pass * attract));
    return { pass, admitted, capacity: cap, attract };
  };

  G.confirmRecruitment = function (year) {
    const g = G.game;
    const r = g.recruit;
    if (!r || r.year !== year || r.result) return;
    r.line = g.midLine;
    const pv = G.recruitPreview(r.line);
    const rnd = G.seeded("adm" + g.cfg.countyCode + year + r.line);
    // 录取者分数：截断正态，均值高于线
    const truncMean = r.line + Math.max(8, (r.mu + r.sd - r.line) * 0.45) + Math.max(0, g.reputation - 25) * 0.35;
    const n = pv.admitted;
    const list = [];
    for (let i = 0; i < n; i++) {
      let sc = G.gauss(truncMean, r.sd * 0.7);
      if (sc < r.line) sc = r.line + Math.abs(G.gauss(0, 12));
      if (sc > 720) sc = 720;
      const stu = G.createStudent(sc, year);
      stu.grade = 1;
      stu.status = "待入学";
      list.push(stu);
    }
    // 分配住宿
    const mode = g.policies.boarding || "mixed";
    let beds = G.boardingRoom();
    for (const stu of list) {
      if (mode === "full") stu.boarding = true;
      else if (mode === "mixed") {
        if (beds > 0 && Math.random() < 0.7) { stu.boarding = true; beds--; }
        else stu.boarding = false;
      } else stu.boarding = false;
    }
    g.stats.enrolled = (g.stats.enrolled || 0) + list.length;
    g.students.push(...list);
    G.assignClasses();
    r.result = { line: r.line, count: n, pass: pv.pass, capacity: pv.capacity, attract: pv.attract };
    g.history.recruit = g.history.recruit || [];
    g.history.recruit.push({ year, line: r.line, count: n, pass: pv.pass, attract: pv.attract, capacity: pv.capacity });
    G.addLog(`${year}年录取完成：达线 ${pv.pass} 人，实际录取 ${n} 人（分数线 ${r.line}）`, "success");
    if (n === 0) G.addLog("今年没有招到学生，学校将难以为继", "danger");
    // 学位不足导致达线学生转校
    const cap = G.studentCapacity();
    if (pv.pass > n && n >= cap) {
      const over = pv.pass - n;
      G.addLog(`学位有限，约 ${over} 名达线学生转入其他学校`, "warn");
      g.announcements.unshift({ day: g.time.day, t: "学位紧张", c: `今年达线 ${pv.pass} 人，受容量限制仅录取 ${n} 人，其余学生转入其他学校。` });
      if (g.announcements.length > 20) g.announcements.length = 20;
    }
  };

  // 在校人数超过容量时触发转校
  // 为每个班级分配班主任与各科教师（班主任唯一，教师最多带 2 个班/100 人）
  G.assignClassStaff = function () {
    const g = G.game;
    const classes = G.allClasses();
    const staff = {};
    const load = {};
    const headUsed = new Set();
    for (const cls of classes) {
      const stuCount = g.students.filter((s) => s.cls === cls && s.status !== "毕业" && s.status !== "退学").length;
      const entry = { head: null, subject: {}, missing: [] };
      for (const sub of G.SUBJECTS) {
        const pool = g.teachers.filter((t) => t.subject === sub);
        let best = null, bestLoad = 1e9;
        for (const t of pool) {
          const l = load[t.id] || (load[t.id] = { classes: new Set(), students: 0 });
          if (l.classes.size >= 2) continue;
          if (l.students + stuCount > 100) continue;
          if (l.classes.size < bestLoad) { best = t; bestLoad = l.classes.size; }
        }
        if (!best) { entry.missing.push(sub); continue; }
        const l = load[best.id] || (load[best.id] = { classes: new Set(), students: 0 });
        l.classes.add(cls);
        l.students += stuCount;
        entry.subject[sub] = best.id;
      }
      const assigned = Object.values(entry.subject);
      let head = g.teachers.find((t) => assigned.includes(t.id) && !headUsed.has(t.id));
      if (!head) head = g.teachers.find((t) => !headUsed.has(t.id));
      if (head) { entry.head = head.id; headUsed.add(head.id); }
      staff[cls] = entry;
    }
    g.policies.classStaff = staff;
    for (const t of g.teachers) {
      const l = load[t.id];
      t.classCount = l ? l.classes.size : 0;
      t.studentCount = l ? l.students : 0;
      t.overloaded = t.classCount > 2 || t.studentCount > 100;
      t.isHead = false;
    }
    for (const cls in staff) {
      const h = staff[cls].head;
      if (h) { const t = g.teachers.find((x) => x.id === h); if (t) t.isHead = true; }
    }
    return staff;
  };

  G.enforceCapacity = function () {
    const g = G.game;
    const cap = G.studentCapacity();
    const active = g.students.filter((s) => s.status !== "毕业" && s.status !== "退学" && s.status !== "转校");
    if (active.length <= cap) return;
    const over = active.length - cap;
    active.sort((a, b) => (a.total || 0) - (b.total || 0));
    const removed = active.slice(0, over);
    const ids = new Set(removed.map((s) => s.id));
    g.students = g.students.filter((s) => !ids.has(s.id));
    G.addLog(`学位与床位不足，${over} 名学生转入其他学校`, "warn");
    g.announcements.unshift({ day: g.time.day, t: "转校通知", c: `因容量限制，${over} 名学生办理转校。` });
    if (g.announcements.length > 20) g.announcements.length = 20;
  };

  G.assignClasses = function () {
    const g = G.game;
    const cap = G.classCapacity();
    if (cap <= 0) return;
    const targetSize = g.policies.classSize || 48;
    // 只给在读/休学/请假的学生分班，按年级；每班控制在 40~50 人
    for (let grade = 1; grade <= 3; grade++) {
      const stu = g.students.filter((s) => s.grade === grade && s.status !== "毕业" && s.status !== "退学");
      const maxCls = Math.max(1, Math.floor(cap / 3));
      // 以每班不超过 50 人确定班级数，人数足够时自然落在 40~50 之间
      let nCls = Math.ceil(stu.length / 50);
      nCls = Math.min(nCls, maxCls);
      nCls = Math.max(1, nCls);
      stu.sort((a, b) => b.total - a.total);
      for (let i = 0; i < stu.length; i++) {
        const ci = Math.min(nCls - 1, Math.floor((i / stu.length) * nCls));
        stu[i].cls = grade * 100 + ci + 1;
      }
    }
  };

  // ---------- 考试与活动 ----------
  G.checkExamsAndActivities = function (day, year, m, d) {
    const g = G.game;
    for (const e of g.policies.exams || []) {
      if (!e.enabled) continue;
      if (e.month === m && e.day === d) G.runExam(e, year, m, d);
    }
    if (g.policies.jointExam && g.policies.jointExam.enabled) {
      const je = g.policies.jointExam;
      if (je.month === m && je.day === d) G.runJointExam(je, year);
    }
    for (const a of g.policies.activities || []) {
      if (a.startDay === day || (a.day === m + "-" + d)) {
        g._activityBoost = (g._activityBoost || 0) + (a.boost || 8);
        G.addLog(`校园活动「${a.name}」开始`, "success");
        g.announcements.unshift({ day, t: `校园活动：${a.name}`, c: a.desc || "全校师生共同参与，氛围热烈。" });
      }
    }
  };

  G.runExam = function (exam, year, m, d) {
    const g = G.game;
    const active = g.students.filter((s) => s.status === "在读");
    let sum = 0;
    for (const s of active) {
      const noise = G.gauss(0, 0.03 * (exam.difficulty || 1));
      sum += s.total * (1 + noise) * (s.psych < 30 ? 0.95 : 1);
    }
    const avg = active.length ? sum / active.length : 0;
    g.history.exams = g.history.exams || [];
    g.history.exams.push({ year, month: m, day: d, name: exam.name, avg: Math.round(avg), count: active.length, difficulty: exam.difficulty });
    if (g.history.exams.length > 80) g.history.exams.shift();
    for (const s of active) s.stress = G.clamp(s.stress + (exam.difficulty || 1) * 3, 0, 100);
    G.addLog(`${exam.name}结束，全校平均 ${Math.round(avg)} 分`, "info");
    // 3 天后公布各年段排名
    g.pendingRanks = g.pendingRanks || [];
    g.pendingRanks.push({ due: d + 3 > G.daysInMonth(year, m) ? G.dayFromDate(year, m, d) + 3 : G.dayFromDate(year, m, d + 3), year, month: m, day: d, name: exam.name });
  };

  G.generateExamRank = function (rec) {
    const g = G.game;
    const data = { year: rec.year, month: rec.month, day: rec.day, name: rec.name, grades: {} };
    for (let grade = 1; grade <= 3; grade++) {
      const list = g.students
        .filter((s) => s.grade === grade && s.status !== "毕业" && s.status !== "退学")
        .map((s) => {
          const scores = {};
          for (const sub of (s.subj || G.SUBJECTS)) scores[sub] = Math.round((s.sc[sub] || 0) * 10) / 10;
          return { id: s.id, name: s.name, cls: s.cls, total: Math.round(s.total * 10) / 10, scores };
        })
        .sort((a, b) => b.total - a.total);
      data.grades[grade] = list;
    }
    g.history.examRanks = g.history.examRanks || [];
    g.history.examRanks.push(data);
    if (g.history.examRanks.length > 6) g.history.examRanks.shift();
    G.addLog(`${rec.name}成绩公布，各年段排名已生成`, "info");
  };

  G.runJointExam = function (je, year) {
    const g = G.game;
    const active = g.students.filter((s) => s.status === "在读");
    if (!active.length) return;
    const avg = active.reduce((a, s) => a + s.total, 0) / active.length;
    // 估算省级排名
    const provScale = 500000;
    const est = G.clamp(avg / 750, 0, 1);
    const rank = Math.max(1, Math.round(provScale * (1 - Math.pow(est, 0.6))));
    g.history.joint = g.history.joint || [];
    g.history.joint.push({ year, avg: Math.round(avg), rank, outOf: provScale });
    if (g.history.joint.length > 30) g.history.joint.shift();
    for (const s of active) s.stress = G.clamp(s.stress + 5, 0, 100);
    G.addLog(`${year}年校外联考结束，平均 ${Math.round(avg)} 分，省内约第 ${rank} 名`, "info");
  };

  // ---------- 舆论事件 ----------
  G.eraFactor = function (year) {
    if (year < 2015) return 0.6;
    if (year < 2023) return 1.3;
    return 2.2;
  };
  G.eraDays = function (year) {
    if (year < 2015) return 30;
    if (year < 2023) return 14;
    return 7;
  };

  G.triggerPublicOpinion = function (day) {
    const g = G.game;
    const t = G.dateFromDay(day);
    const active = g.students.filter((s) => s.status === "在读");
    const lowPsy = active.filter((s) => s.psych < 12);
    const pool = G.PUBLIC_OPINIONS.filter((o) => !o.requiresLowPsy || lowPsy.length);
    if (!pool.length) return;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const era = G.eraFactor(t.y);
    const days = G.eraDays(t.y);
    const severity = Math.round(tpl.base * (0.85 + Math.random() * 0.4));
    const op = {
      id: G.uid("po"), startDay: day, year: t.y, k: tpl.k, n: tpl.n,
      title: tpl.title, desc: tpl.desc, severity, era, days, elapsed: 0,
      response: null, finished: false,
      totalLoss: Math.round(severity * era),
      dailyLoss: Math.round((severity * era) / days * 10) / 10,
      immediate: Math.round(severity * era * 0.45),
    };
    g.publicOpinions.push(op);
    G.addLog(`舆论事件：${op.title}`, "danger");
    g.announcements = g.announcements || [];
    g.announcements.unshift({ day, t: "舆论关注", c: `${op.title}。${op.desc}`, showDays: 7 });
    if (g.announcements.length > 60) g.announcements.length = 60;
    if (G.showPublicOpinion) G.showPublicOpinion(op);
  };

  // 重大舆论：学生在校不幸身亡，概率极低但影响极大
  G.triggerMajorOpinion = function (day) {
    const g = G.game;
    const t = G.dateFromDay(day);
    const active = g.students.filter((s) => s.status === "在读");
    if (!active.length) return false;
    const stu = active.slice().sort((a, b) => a.psych - b.psych)[0];
    const tpl = G.PUBLIC_OPINIONS.find((o) => o.major);
    if (!tpl) return false;
    const name = stu.name, cls = stu.cls;
    g.students = g.students.filter((s) => s.id !== stu.id);
    g.shameIds = (g.shameIds || []).filter((id) => id !== stu.id);
    g.time.paused = true;
    const op = {
      id: G.uid("po"), startDay: day, year: t.y, k: tpl.k, n: tpl.n, major: true,
      title: tpl.title,
      desc: `你校一名学生（${name}，${cls || "—"} 班）因长期压力过大，在校期间突发异常，紧急送医后经抢救无效不幸离世。家长悲痛欲绝，已来到学校要求给出说法，事件迅速在网络传开，引发轩然大波。`,
      severity: 100, era: G.eraFactor(t.y), days: 1, elapsed: 0,
      response: null, finished: false, studentName: name,
      totalLoss: 90,
      dailyLoss: Math.max(10, Math.round(g.reputation * 0.9)),
      immediate: Math.round(g.reputation * 0.35),
    };
    g.publicOpinions.push(op);
    G.addLog(`重大事件：${name} 在校期间不幸离世，舆论持续发酵`, "danger");
    g.announcements = g.announcements || [];
    g.announcements.unshift({ day, t: "重大事件", c: `${name}（${cls || "—"} 班）在校期间发生不幸，事件引发广泛关注，家长已到校。`, showDays: 30, violation: true });
    if (g.announcements.length > 60) g.announcements.length = 60;
    if (G.showPublicOpinion) G.showPublicOpinion(op);
    return true;
  };

  G.settlePublicOpinions = function (day) {
    const g = G.game;
    if (!g.publicOpinions || !g.publicOpinions.length) return;
    for (const op of g.publicOpinions) {
      if (op.finished || !op.response) continue;
      if (op.elapsed >= op.days) { op.finished = true; continue; }
      if (op.response === "ignore") {
        g.reputation = G.clamp(g.reputation - op.dailyLoss, 0, 100);
      } else {
        g.reputation = G.clamp(g.reputation - op.dailyLoss * 0.12, 0, 100);
      }
      op.elapsed++;
      if (op.elapsed >= op.days) {
        op.finished = true;
        G.addLog(`舆论「${op.title}」逐渐平息`, "info");
      }
    }
    if (g.publicOpinions.length > 8) g.publicOpinions = g.publicOpinions.slice(-8);
  };

  // ---------- 学生行为动态 ----------
  G.currentPeriod = function (day, minute) {
    const g = G.game;
    const t0 = G.dateFromDay(day);
    if (G.isEpidemicStop(day)) return { k: "online" };
    if (G.isRestDay(day)) return { k: "holiday" };
    // 8 月下旬入学前，学生尚未开学
    if (t0.m === 8 && t0.d >= 24) return { k: "holiday" };
    if (G.isWeatherStop && G.isWeatherStop(day)) return { k: "holiday", name: "极端天气停课" };
    if (minute < 360 || minute >= 1350) return { k: "night" };
    const sch = g.policies.schedule || [];
    let idx = 0;
    for (const x of sch) {
      if (minute >= x.start && minute < x.end) {
        if (/^第.+节$/.test(x.name)) {
          const wd = G.weekday(day);
          const tt = g.policies.timetable;
          const arr = wd === 0 ? tt.sunday : wd === 6 ? tt.saturday : tt.week[wd - 1];
          return { k: "class", name: x.name, idx, subject: (arr && arr[idx]) || "自习" };
        }
        if (/大课间/.test(x.name)) return { k: "break", name: x.name };
        if (/午休/.test(x.name)) return { k: "lunch" };
        if (/晚自习/.test(x.name)) return { k: "evening" };
        if (/早读/.test(x.name)) return { k: "morning" };
        return { k: "break" };
      }
      if (/^第.+节$/.test(x.name)) idx++;
    }
    return { k: "break" };
  };

  const FEED_TEMPLATES = {
    class: [
      (n, p) => `${n}在${p.subject}课上认真记笔记`,
      (n, p) => `${n}在${p.subject}课上举手回答问题`,
      (n, p) => `${n}在${p.subject}课上打了会儿瞌睡`,
      (n, p) => `${n}盯着${p.subject}课本发呆`,
      (n, p) => `${n}和同桌小声讨论${p.subject}题`,
      (n, p) => `${n}被老师点名回答问题，答对了`,
      (n) => `${n}在课上偷偷看课外书`,
      (n) => `${n}把老师讲的要点抄在便签上`,
      (n) => `${n}和同桌传了一张纸条`,
      (n) => `${n}举手提出一个让老师称赞的问题`,
      (n) => `${n}在草稿纸上反复演算`,
      (n) => `${n}望着黑板走神了好一会儿`,
      (n) => `${n}把新学的公式抄在课本扉页`,
      (n) => `${n}被窗外的鸟吸引，回神时笔记空了一页`,
      (n) => `${n}和同桌互相抽查单词`,
      (n) => `${n}主动上讲台演算了一道题`,
      (n) => `${n}把课桌收拾得整整齐齐`,
      (n) => `${n}在课本空白处画了个小表情`,
      (n) => `${n}主动帮老师发了作业本`,
      (n) => `${n}把重要公式贴在了铅笔盒上`,
      (n) => `${n}跟着老师把例题重新推了一遍`,
      (n) => `${n}把不懂的知识点圈出来准备去问`,
      (n) => `${n}和同桌分工整理了一份复习提纲`,
      (n) => `${n}在课堂上做了一次小实验演示`,
      (n) => `${n}记下老师强调的易错点`,
      (n) => `${n}把黑板上的板书完整抄了下来`,
      (n) => `${n}在课堂上做了满满一页推导`,
      (n) => `${n}主动回答了老师抛出的思考题`,
      (n) => `${n}和同桌合作完成了课堂小测`,
      (n) => `${n}用红笔圈出了不懂的地方`,
      (n) => `${n}在笔记本上画了思维导图`,
      (n) => `${n}把老师讲的解题技巧记了下来`,
      (n) => `${n}在课后主动留下来擦黑板`,
      (n) => `${n}和同学一起核对了一道压轴题`,
      (n) => `${n}把重点单词抄在了小卡片上`,
      (n) => `${n}向老师请教了一个语法难点`,
      (n) => `${n}把课堂笔记借给了请假同学`,
      (n) => `${n}在课堂上提出了一种新解法`,
      (n) => `${n}把老师强调的考点用荧光笔标了出来`,
      (n) => `${n}和同桌互相批改了作业`,
      (n) => `${n}在课堂上完整复述了一段课文`,
      (n) => `${n}主动帮老师整理了讲台上的教具`,
      (n) => `${n}把一道错题讲给同学听`,
      (n) => `${n}在笔记本上补充了老师没讲的推导`,
      (n) => `${n}把一道题用两种方法解了出来`,
      (n) => `${n}和同桌互相检查了课堂练习`,
      (n) => `${n}向老师请教了一个超纲的问题`,
      (n) => `${n}把重点内容整理成了一张思维导图`,
      (n) => `${n}在课堂上完整地推导出了一个公式`,
      (n) => `${n}主动帮老师分发了一次试卷`,
      (n) => `${n}把一道难题拆成了几个小步骤`,
      (n) => `${n}在课堂上和同学一起完成了小组讨论`,
      (n) => `${n}用不同颜色的笔标注了重点`,
      (n) => `${n}向老师确认了一个模糊的知识点`,
      (n) => `${n}把黑板上的例题抄进了错题本`,
      (n) => `${n}在课堂上主动提出了自己的疑问`,
      (n) => `${n}把老师强调的步骤重新演算了一遍`,
      (n) => `${n}和小组同学一起完成了课堂任务`,
      (n) => `${n}把新学的方法记录在了便签上`,
      (n) => `${n}向老师确认了一道题的细节`,
      (n) => `${n}在课堂上和同学分享了自己的思路`,
      (n) => `${n}把黑板上的重点用手机拍了下来`,
      (n) => `${n}在课堂上完整复述了老师的推导`,
      (n) => `${n}主动帮同学讲解了难点`,
      (n) => `${n}把新学的单词抄在了手心`,
      (n) => `${n}在课堂上和同桌互相提问`,
      (n) => `${n}把老师留的思考题记了下来`,
      (n) => `${n}在课堂上提出一个新颖的观点`,
      (n) => `${n}把一道例题重新推导了一遍`,
      (n) => `${n}和同桌交换了课堂笔记`,
      (n) => `${n}向老师请教了写作技巧`,
      (n) => `${n}把实验步骤记在实验报告上`,
      (n) => `${n}在课堂上主动板书了一道题`,
      (n) => `${n}把老师补充的公式记了下来`,
    ],
    pe: [
      (n) => `${n}在体育课上绕操场跑圈`,
      (n) => `${n}和同学打了一场篮球`,
      (n) => `${n}练习立定跳远`,
      (n) => `${n}在树荫下休息喝水`,
      (n) => `${n}被体育老师表扬动作标准`,
      (n) => `${n}踢了一场足球，满头大汗`,
      (n) => `${n}在跳绳测试中拿了满分`,
    ],
    art: [
      (n) => `${n}在音乐课上跟着伴奏唱歌`,
      (n) => `${n}在美术课上画了一幅素描`,
      (n) => `${n}认真练习合唱的声部`,
      (n) => `${n}把画作拿给同学看，得到夸奖`,
      (n) => `${n}在琴房练了一会儿琴`,
    ],
    lab: [
      (n) => `${n}在实验室小心地做着滴定实验`,
      (n) => `${n}观察显微镜下的细胞`,
      (n) => `${n}和组员一起连接电路`,
      (n) => `${n}记录下实验数据`,
      (n) => `${n}不小心打翻了一支试管，尴尬地笑了`,
    ],
    exam: [
      (n) => `${n}在考场上埋头答题`,
      (n) => `${n}做完试卷后仔细检查`,
      (n) => `${n}被一道大题难住，咬着笔杆`,
      (n) => `${n}提前交卷走出了考场`,
      (n) => `${n}考试时有点紧张，手心出汗`,
      (n) => `${n}考完后和同学对答案`,
    ],
    break: [
      (n) => `${n}和同学在走廊聊天`,
      (n) => `${n}去小卖部买了瓶水`,
      (n) => `${n}在座位上补作业`,
      (n) => `${n}趴在桌上休息了一会儿`,
      (n) => `${n}在教室门口晒太阳`,
      (n) => `${n}去老师办公室问了道题`,
      (n) => `${n}和同桌分享了一包零食`,
      (n) => `${n}在走廊上看远处的操场`,
      (n) => `${n}擦黑板时弄得满手粉笔灰`,
      (n) => `${n}在课桌上刻下了一句励志的话`,
      (n) => `${n}去接了一杯热水`,
      (n) => `${n}在和同学争论一道题的解法`,
      (n) => `${n}跑到办公室看刚出的成绩单`,
      (n) => `${n}把校服外套搭在椅子上`,
      (n) => `${n}在走廊边跳绳边笑`,
      (n) => `${n}趴在窗边看操场上的人`,
      (n) => `${n}和同学比赛谁先跑到楼梯口`,
      (n) => `${n}把外套挂在椅背上`,
      (n) => `${n}去走廊的饮水机接水`,
      (n) => `${n}和同学比赛背单词`,
      (n) => `${n}趴在课桌上补了会儿笔记`,
      (n) => `${n}帮老师把实验器材搬回办公室`,
      (n) => `${n}在走廊读了一会儿课文`,
      (n) => `${n}和同学一起做了几道选择题`,
      (n) => `${n}把教室的灯关掉又打开，玩得开心`,
      (n) => `${n}趴在栏杆上看楼下打球`,
      (n) => `${n}和同学比谁先背完课文`,
      (n) => `${n}在走廊上活动了一下筋骨`,
      (n) => `${n}去饮水机旁排队接水`,
      (n) => `${n}和同学分享了一包饼干`,
      (n) => `${n}趴在窗台上晒太阳`,
      (n) => `${n}和同学交换了课外书`,
      (n) => `${n}在走廊上背了一会儿单词`,
      (n) => `${n}去公告栏看新的通知`,
      (n) => `${n}和同学讨论周末的作业`,
      (n) => `${n}在栏杆边吹了会儿风`,
      (n) => `${n}帮同学捡起了掉落的文具`,
      (n) => `${n}在走廊上默背了一遍古诗`,
      (n) => `${n}和同学比谁先跑到操场`,
      (n) => `${n}去办公室交了一次作业`,
      (n) => `${n}在窗边伸了个懒腰`,
      (n) => `${n}和同学分享了一颗糖`,
      (n) => `${n}去走廊尽头的窗前看了看天气`,
      (n) => `${n}和同学一起擦了黑板`,
      (n) => `${n}帮老师把作业本送到了办公室`,
      (n) => `${n}趴在桌上小憩了几分钟`,
      (n) => `${n}去走廊上看了会儿远处的风景`,
      (n) => `${n}和同学猜起了下午的天气`,
      (n) => `${n}把课桌里的书整理了一遍`,
      (n) => `${n}帮同学把掉落的课本捡了起来`,
      (n) => `${n}在走廊上伸了个大大的懒腰`,
      (n) => `${n}去教室后面接了杯水`,
      (n) => `${n}和同学猜起了月考的题目`,
      (n) => `${n}把桌面的文具摆得整整齐齐`,
      (n) => `${n}趴在桌上闭目养神`,
      (n) => `${n}和同学在走廊玩了一会儿手势游戏`,
      (n) => `${n}去走廊看了看课表`,
      (n) => `${n}和同桌比谁先背完古诗`,
      (n) => `${n}趴在桌上打了一会儿盹`,
      (n) => `${n}帮同学把椅子摆整齐`,
      (n) => `${n}在走廊和同学聊起了周末计划`,
    ],
    lunch: [
      (n) => `${n}在食堂吃饭`,
      (n) => `${n}回宿舍午休`,
      (n) => `${n}在操场边散步`,
      (n) => `${n}在教室趴着睡午觉`,
      (n) => `${n}排队打了一份红烧肉`,
      (n) => `${n}和同学边吃边聊`,
      (n) => `${n}饭后在校园里走了两圈`,
      (n) => `${n}端着餐盘找了好久的座位`,
      (n) => `${n}在食堂排队时背单词`,
      (n) => `${n}买了一根冰棍慢慢吃`,
      (n) => `${n}和同学拼桌吃饭聊着八卦`,
      (n) => `${n}把不爱吃的菜夹给了同桌`,
      (n) => `${n}吃完饭在教室看了会儿书`,
      (n) => `${n}和同学比赛谁先吃完`,
      (n) => `${n}帮食堂阿姨收拾了餐具`,
      (n) => `${n}吃完饭去操场散了会儿步`,
      (n) => `${n}把餐盘擦干净放回了回收处`,
      (n) => `${n}和同学边吃边聊周末计划`,
      (n) => `${n}吃完饭后去小卖部转了转`,
      (n) => `${n}把没吃完的饭菜倒进了泔水桶`,
      (n) => `${n}帮生病的同学带了份饭`,
      (n) => `${n}和同学拼桌分享了小菜`,
      (n) => `${n}吃完饭后在走廊消食`,
      (n) => `${n}把餐具整齐地放回了回收处`,
      (n) => `${n}和同学边吃边分享今天的新鲜事`,
      (n) => `${n}在食堂帮同学占了个座位`,
      (n) => `${n}打完饭发现忘带饭卡，借了同学的`,
      (n) => `${n}吃完饭后把餐盘擦得干干净净`,
      (n) => `${n}和同学拼桌吃了一份小炒`,
      (n) => `${n}吃饭时聊起了周末的球赛`,
      (n) => `${n}把饭菜吃得干干净净`,
      (n) => `${n}帮同学端了一份汤`,
      (n) => `${n}和同学边吃边商量着下午的活动`,
      (n) => `${n}把没吃完的饭分给了同学`,
      (n) => `${n}吃完饭在走廊上晒了会儿太阳`,
      (n) => `${n}和同学比拼谁吃得快`,
      (n) => `${n}把饭后的餐具摆放得整整齐齐`,
      (n) => `${n}和同学边吃边聊着周末的安排`,
      (n) => `${n}吃饭时给同桌夹了一筷子菜`,
      (n) => `${n}饭后去操场走了两圈消食`,
      (n) => `${n}把没吃完的饭打包带回了宿舍`,
      (n) => `${n}和同学边吃边聊起了成绩`,
      (n) => `${n}吃完饭去洗手池洗了把脸`,
      (n) => `${n}帮同学占了个靠窗的位置`,
      (n) => `${n}饭后在教室外的花坛边坐了会儿`,
    ],
    evening: [
      (n) => `${n}在晚自习复习数学`,
      (n) => `${n}在晚自习背英语单词`,
      (n) => `${n}在晚自习整理错题本`,
      (n) => `${n}在晚自习刷理综卷`,
      (n) => `${n}在晚自习看小说，被值班老师提醒`,
      (n) => `${n}在晚自习向同学请教一道物理题`,
      (n) => `${n}在晚自习写完了当天的作业`,
      (n) => `${n}晚自习时困得直点头`,
      (n) => `${n}在晚自习默写古诗`,
      (n) => `${n}在晚自习结束后还留在教室`,
      (n) => `${n}和同学讨论数学压轴题到很晚`,
      (n) => `${n}把当天的错题重新做了一遍`,
      (n) => `${n}在草稿纸上画了幅小漫画`,
      (n) => `${n}在晚自习偷偷听了一会儿歌`,
      (n) => `${n}把明天的课预习了一遍`,
      (n) => `${n}和同学互相抽背知识点`,
      (n) => `${n}晚自习时忍不住和同桌聊了几句`,
      (n) => `${n}在晚自习完成了当天的错题整理`,
      (n) => `${n}晚自习时向老师请教了问题`,
      (n) => `${n}在晚自习默写了一遍英语单词`,
      (n) => `${n}晚自习时把明天的文具准备好了`,
      (n) => `${n}在晚自习把当天的错题重做了一遍`,
      (n) => `${n}晚自习时和同桌交换了笔记`,
      (n) => `${n}晚自习时向老师请教了难题`,
      (n) => `${n}晚自习时归纳了一类题的解法`,
      (n) => `${n}在晚自习把英语作文改了两遍`,
      (n) => `${n}晚自习时帮同学讲解了物理题`,
      (n) => `${n}在晚自习把本周的笔记整理成册`,
      (n) => `${n}晚自习时把台灯的亮度调亮了一档`,
      (n) => `${n}晚自习时和同桌互相抽背了单词`,
      (n) => `${n}在晚自习整理了一份错题清单`,
      (n) => `${n}晚自习时把明天要交的作业检查了一遍`,
      (n) => `${n}在晚自习默写了一遍化学方程式`,
      (n) => `${n}晚自习时把不懂的题圈了出来`,
      (n) => `${n}在晚自习和同桌互相抽背了知识点`,
      (n) => `${n}晚自习时把今天的笔记补全了`,
      (n) => `${n}在晚自习默写了一遍古诗`,
      (n) => `${n}晚自习时把错题又看了一遍`,
      (n) => `${n}在晚自习向同学请教了数学题`,
      (n) => `${n}晚自习时把明天的课本装进了书包`,
      (n) => `${n}在晚自习把当天学的内容复述了一遍`,
      (n) => `${n}晚自习时把错题按类型重新整理`,
      (n) => `${n}在晚自习默写了英语范文`,
      (n) => `${n}晚自习时向老师问了道压轴题`,
      (n) => `${n}晚自习时把计划表重新排了一遍`,
      (n) => `${n}在晚自习默写了一遍元素周期表`,
      (n) => `${n}晚自习时向同桌请教了作文思路`,
      (n) => `${n}在晚自习把错题本上的题重做了一遍`,
      (n) => `${n}晚自习时把明天的课程预习了一遍`,
    ],
    morning: [
      (n) => `${n}在早读大声朗读课文`,
      (n) => `${n}在早读背古文`,
      (n) => `${n}早读来迟了，匆匆坐下`,
      (n) => `${n}领着全班一起早读`,
      (n) => `${n}在早读时偷偷补觉`,
      (n) => `${n}在早读默写单词`,
    ],
    holiday: [
      (n) => `${n}放假在家休息`,
      (n) => `${n}和家人出门逛街`,
      (n) => `${n}在图书馆自习`,
      (n) => `${n}约同学打球`,
      (n) => `${n}在家帮父母做家务`,
      (n) => `${n}补看了落下的网课`,
      (n) => `${n}和朋友去看了场电影`,
      (n) => `${n}一觉睡到了中午`,
    ],
    online: [
      (n) => `${n}在家上网课，认真听讲`,
      (n) => `${n}上网课时悄悄摸鱼`,
      (n) => `${n}网络卡顿，反复重连`,
      (n) => `${n}把网课投屏到电视上`,
      (n) => `${n}边上网课边吃早饭`,
      (n) => `${n}在评论区回答了老师的问题`,
    ],
    night: [
      (n) => `${n}已经就寝`,
      (n) => `${n}在宿舍刷题到很晚`,
      (n) => `${n}翻来覆去睡不着`,
      (n) => `${n}打着手电筒看小说`,
      (n) => `${n}和室友小声聊着天`,
      (n) => `${n}在阳台上吹风`,
      (n) => `${n}借着月光默背单词`,
    ],
    physiologicalPos: [
      (n) => `${n}去食堂加了顿餐，吃了碗热面`,
      (n) => `${n}课间去接了杯热水`,
      (n) => `${n}上课时偷偷吃了颗糖`,
      (n) => `${n}去洗了把脸，精神了不少`,
      (n) => `${n}在宿舍洗了个澡，清爽了不少`,
      (n) => `${n}换了件厚外套，说天气转凉了`,
      (n) => `${n}体检时量了身高，又长高了一点`,
      (n) => `${n}趴在桌上眯了一会儿`,
      (n) => `${n}喝了口凉水，缩了缩脖子`,
      (n) => `${n}眼睛干涩，闭眼休息了几分钟`,
      (n) => `${n}去洗手间洗了把脸提神`,
      (n) => `${n}嗓子有点干，喝了半瓶水`,
      (n) => `${n}活动了一下久坐发僵的腰`,
      (n) => `${n}喝了一杯温水，胃舒服了些`,
      (n, st) => `${n}${st.gender === "女" ? "跑完操出了一身汗，去擦了擦" : "跑完操出了一身汗，去擦了擦"}`,
    ],
    physiologicalNeg: [
      (n) => `${n}肚子不太舒服，去了趟厕所`,
      (n) => `${n}流了鼻血，仰着头止了好一会儿`,
      (n) => `${n}感冒了，一直擤鼻涕`,
      (n) => `${n}排队时打了个大大的哈欠`,
      (n) => `${n}揉了揉发酸的肩膀`,
      (n) => `${n}胃有点不舒服，喝了点热水`,
      (n) => `${n}中午没吃饱，肚子一直响`,
      (n) => `${n}打了个哈欠，揉了揉眼睛`,
      (n) => `${n}肩膀上贴了块膏药`,
      (n) => `${n}困得揉了揉太阳穴`,
      (n) => `${n}去校医室量了体温`,
      (n) => `${n}去医务室贴了块创可贴`,
      (n) => `${n}揉了揉有些酸胀的眼睛`,
      (n, st) => `${n}${st.gender === "女" ? "生理期不太舒服，趴在桌上休息" : "肚子有点受凉，蜷在座位上"}`,
    ],
    mentalPos: [
      (n) => `${n}和好朋友分享了一件开心事`,
      (n) => `${n}被老师表扬后笑了一路`,
      (n) => `${n}想到理想的大学，干劲十足`,
      (n) => `${n}在日记里写下了今天的收获`,
      (n) => `${n}听了一首喜欢的歌，心情好了很多`,
      (n) => `${n}和同桌约定要一起努力`,
      (n) => `${n}看到雨后的彩虹，心情舒畅`,
      (n) => `${n}收到家里关心的消息，心里暖暖的`,
      (n) => `${n}帮同学解决了难题，很有成就感`,
      (n) => `${n}在操场上跑了几圈，压力小了很多`,
      (n) => `${n}给自己写了一句鼓励的话贴在桌角`,
      (n) => `${n}梦到考上了理想的大学，笑着醒来`,
      (n) => `${n}主动帮低年级同学搬了一摞书`,
      (n) => `${n}被选为小组长，干劲十足`,
      (n) => `${n}拿到进步奖状，笑得合不拢嘴`,
      (n) => `${n}和父母通电话聊了很久，心情很好`,
      (n) => `${n}在运动会上为班级拼命加油`,
      (n) => `${n}收到老师写的鼓励便签`,
      (n) => `${n}把座位收拾得整整齐齐，心情舒畅`,
      (n) => `${n}在班会课上分享了自己的学习方法`,
      (n) => `${n}终于弄懂了一道困扰很久的题`,
      (n) => `${n}和好朋友一起规划了假期`,
      (n) => `${n}收到一张同学写的祝福卡片`,
      (n) => `${n}在跑操时被同学拉着一起坚持下来`,
      (n) => `${n}看到班级合照，笑得很开心`,
      (n) => `${n}被同学夸字写得好看`,
      (n) => `${n}把攒下的零花钱捐给了公益箱`,
      (n) => `${n}在走廊上帮陌生人捡起了东西`,
      (n) => `${n}和同学约好一起进步`,
      (n) => `${n}被老师单独表扬了一句`,
      (n) => `${n}在运动后感到格外轻松`,
      (n) => `${n}收到了好友的加油短信`,
      (n) => `${n}看到自己的字被贴在班级展示栏`,
      (n) => `${n}在课堂上被老师叫了一声“好样的”`,
      (n) => `${n}和室友一起把宿舍打扫得干干净净`,
      (n) => `${n}收到家里寄来的包裹，笑得很开心`,
      (n) => `${n}被同学拜托帮忙讲题，很有成就感`,
      (n) => `${n}在走廊上看到晚霞，心情很好`,
      (n) => `${n}收到了同学分享的小零食`,
      (n) => `${n}被老师夸了一句“进步很大”`,
      (n) => `${n}和好友在操场上跑了步，心情舒畅`,
      (n) => `${n}看到窗外的阳光，心情明朗了许多`,
      (n) => `${n}收到同桌递来的一颗糖`,
      (n) => `${n}看到自己进步的成绩，笑了出来`,
      (n) => `${n}被同学拉着一起参加社团活动`,
      (n) => `${n}在操场上跑完步神清气爽`,
      (n) => `${n}看到老师对自己竖了个大拇指`,
      (n) => `${n}和同学一起在操场放了会儿风`,
      (n) => `${n}收到父母的鼓励短信`,
      (n) => `${n}看到自己整理的笔记被同学借阅`,
    ],
    mentalNeg: [
      (n) => `${n}担心考不好，晚上翻来覆去睡不着`,
      (n) => `${n}觉得被同学孤立，一个人吃了饭`,
      (n) => `${n}和好朋友闹了别扭，闷闷不乐`,
      (n) => `${n}觉得怎么努力都赶不上别人`,
      (n) => `${n}躲在厕所里偷偷哭了一会儿`,
      (n) => `${n}想到未来，感到有些迷茫`,
      (n) => `${n}被家里的事烦得静不下心`,
      (n) => `${n}考试失利后一整天没怎么说话`,
      (n) => `${n}被老师批评后低着头`,
      (n) => `${n}明明很困，却怎么也睡不着`,
      (n) => `${n}觉得自己让家里失望了`,
      (n) => `${n}看到别人进步，心里有点发慌`,
      (n) => `${n}在走廊上发呆，眼眶有些发红`,
      (n) => `${n}反复想着别人那句伤人的话`,
      (n) => `${n}因为排名下滑偷偷抹眼泪`,
      (n) => `${n}和父母打电话时语气不好，事后很懊悔`,
      (n) => `${n}总觉得同桌在背后议论自己`,
      (n) => `${n}把错题本撕了一页又默默粘回去`,
      (n) => `${n}深夜看着天花板发呆`,
      (n) => `${n}担心家里负担不起学费`,
      (n) => `${n}被同学起了不喜欢的外号`,
      (n) => `${n}觉得自己怎么学都没用`,
      (n) => `${n}在厕所隔间里待了很久才出来`,
      (n) => `${n}和曾经的好朋友渐渐疏远了`,
      (n) => `${n}看到别人被表扬，心里有点酸`,
      (n) => `${n}因为一次失误被全班责怪`,
      (n) => `${n}写了很多话又全都删掉了`,
      (n) => `${n}觉得自己被大家忘记了`,
      (n) => `${n}在厕所里待了很久才出来`,
      (n) => `${n}把卷子揉成一团又展开`,
      (n) => `${n}觉得自己不被任何人理解`,
      (n) => `${n}在草稿纸上写满了乱七八糟的字`,
      (n) => `${n}盯着班级群里的消息看了很久`,
      (n) => `${n}担心自己又会被落下`,
      (n) => `${n}把成绩单藏进了书包最底层`,
      (n) => `${n}一个人在操场边坐了很久`,
      (n) => `${n}觉得自己的努力没人看见`,
      (n) => `${n}把想说的话咽了回去`,
      (n) => `${n}在深夜反复刷着手机睡不着`,
      (n) => `${n}担心自己会因为成绩被分到普通班`,
      (n) => `${n}一个人坐在楼梯口发呆`,
      (n) => `${n}把心事写在纸条上又撕掉了`,
      (n) => `${n}觉得自己和同学越来越疏远`,
      (n) => `${n}盯着窗外的乌云发了很久的呆`,
      (n) => `${n}把耳机音量调到最大，不想说话`,
      (n) => `${n}觉得今天提不起一点精神`,
      (n) => `${n}盯着雨天发呆，心情有些低落`,
      (n) => `${n}觉得自己被大家遗忘了`,
      (n) => `${n}把手机屏幕按灭，长长叹了口气`,
      (n) => `${n}在教室里坐了很久没说话`,
      (n) => `${n}把成绩单揉皱又展开`,
      (n) => `${n}深夜翻来覆去想着分数`,
      (n) => `${n}一个人待在空教室里发呆`,
      (n) => `${n}觉得自己怎么努力都不够`,
    ],
    dorm: [
      (n) => `${n}在宿舍把被子叠成了方块`,
      (n) => `${n}和室友打闹了一阵`,
      (n) => `${n}熄灯后还和室友小声聊天`,
      (n) => `${n}在阳台晾晒洗好的衣服`,
      (n) => `${n}排队洗漱`,
      (n) => `${n}用热水泡了泡脚`,
      (n) => `${n}宿舍检查被扣了分，有点郁闷`,
      (n) => `${n}在宿舍偷偷泡了碗面`,
    ],
    library: [
      (n) => `${n}在图书馆借了一本小说`,
      (n) => `${n}在自习室刷题到闭馆`,
      (n) => `${n}翻看杂志放松了一会儿`,
      (n) => `${n}在图书馆安静地背书`,
      (n) => `${n}占了个靠窗的座位自习`,
    ],
    sport: [
      (n) => `${n}傍晚在操场上跑了步`,
      (n) => `${n}和同学打了一场羽毛球`,
      (n) => `${n}在篮球场投了几个球`,
      (n) => `${n}在角落里跳绳锻炼`,
      (n) => `${n}做了一组俯卧撑`,
    ],
    club: [
      (n) => `${n}参加文学社的活动`,
      (n) => `${n}在机器人社调试模型`,
      (n) => `${n}参加合唱团排练`,
      (n) => `${n}做了志愿者，帮社区发传单`,
      (n) => `${n}在美术社画了一下午`,
    ],
    social: [
      (n) => `${n}在走廊和同学聊天`,
      (n) => `${n}帮同学带了份饭`,
      (n) => `${n}和同学一起打扫卫生`,
      (n) => `${n}收到了同学的小礼物`,
      (n) => `${n}组织同学一起讨论了难题`,
      (n) => `${n}陪生病的同学去了医务室`,
    ],
  };

  const FEED_TYPE = {
    class: "study", break: "none", lunch: "none", evening: "study",
    morning: "study", holiday: "none", online: "study", night: "none",
    pe: "life", art: "life", lab: "study", exam: "study",
    physiologicalPos: "health", physiologicalNeg: "health", mentalPos: "mind", mentalNeg: "mind",
    dorm: "none", library: "study", sport: "none", club: "none", social: "none",
  };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  G.commitViolation = function (s, rule, day) {
    const g = G.game;
    if (!s.records) s.records = [];
    if (rule.penalty > 0) s.behaviorScore = Math.max(0, (s.behaviorScore || 100) - rule.penalty);
    if (rule.warn) s.warnings = (s.warnings || 0) + 1;
    s.records.push({ day, k: rule.k, n: rule.n, text: rule.text, delta: -rule.penalty });
    if (rule.cheat) {
      const subs = s.subj || G.CORE3;
      const sub = subs[Math.floor(Math.random() * subs.length)];
      s.sc[sub] = Math.round(s.sc[sub] * 0.5 * 10) / 10;
    }
    if (rule.immediateExpel || s.behaviorScore <= 0) {
      s.expelAt = day + (rule.immediateExpel ? 0 : 7);
    }
    s.psych = G.clamp(s.psych - Math.min(20, rule.penalty * 0.3 + 3), 0, 100);
    // 双方违规（如早恋、同学冲突）：另一名学生同样扣分
    if (rule.both) {
      const others = g.students.filter((x) => x.id !== s.id && x.status === "在读" && x.cls === s.cls);
      if (others.length) {
        const o = others[Math.floor(Math.random() * others.length)];
        o.behaviorScore = Math.max(0, (o.behaviorScore || 100) - rule.penalty);
        o.records = o.records || [];
        o.records.push({ day, k: rule.k, n: rule.n, text: rule.text, delta: -rule.penalty });
        o.psych = G.clamp(o.psych - Math.min(20, rule.penalty * 0.3 + 3), 0, 100);
        if (o.behaviorScore <= 0) o.expelAt = day + 7;
        const ol = G.disciplineLabel(o.behaviorScore);
        g.announcements.unshift({ day, t: "违规公示", c: `${o.name}（${o.cls || "—"} 班）${rule.text}（与他人），扣 ${rule.penalty} 分${ol ? `，当前${ol.n}` : ""}。`, showDays: 7, violation: true });
      }
    }
    const label = G.disciplineLabel(s.behaviorScore);
    g.announcements = g.announcements || [];
    g.announcements.unshift({
      day, t: "违规公示",
      c: `${s.name}（${s.cls || "—"} 班）${rule.text}，${rule.penalty ? `扣 ${rule.penalty} 分` : "予以警告"}${rule.confiscate ? `，${rule.confiscate}` : ""}${label ? `，当前${label.n}` : ""}。`,
      showDays: 7, violation: true,
    });
    if (g.announcements.length > 60) g.announcements.length = 60;
    return rule;
  };

  G.grantMerit = function (s, merit, day) {
    const g = G.game;
    if (!s.records) s.records = [];
    s.behaviorScore = Math.min(100, (s.behaviorScore || 100) + merit.score);
    s.records.push({ day, k: "merit", n: "表扬", text: merit.text, delta: merit.score });
    s.psych = G.clamp(s.psych + 3, 0, 100);
    g.announcements = g.announcements || [];
    g.announcements.unshift({ day, t: "表彰", c: `${s.name}（${s.cls || "—"} 班）${merit.text}，行为分 +${merit.score}。`, showDays: 7 });
    if (g.announcements.length > 60) g.announcements.length = 60;
  };

  function weightedRule() {
    let total = 0;
    for (const r of G.RULES) total += r.weight;
    let x = Math.random() * total;
    for (const r of G.RULES) { x -= r.weight; if (x <= 0) return r; }
    return G.RULES[0];
  }

  const NIGHT_FEED = [
    (n) => `${n}已经就寝`,
    (n) => `${n}翻来覆去睡不着`,
    (n) => `${n}打着手电筒看小说`,
    (n) => `${n}和室友小声聊着天`,
    (n) => `${n}在阳台上吹风`,
    (n) => `${n}借着月光默背单词`,
    (n) => `${n}说了句梦话，把室友逗笑了`,
    (n) => `${n}踢掉了被子，又迷迷糊糊盖好`,
    (n) => `${n}看着窗外的月亮发呆`,
    (n) => `${n}数着羊努力入睡`,
    (n) => `${n}想起家，悄悄红了眼`,
    (n) => `${n}听着室友的呼噜声叹气`,
    (n) => `${n}被蚊子吵醒，摸黑拍了好一会儿`,
    (n) => `${n}起夜喝了杯水`,
    (n) => `${n}摸黑整理书包`,
    (n) => `${n}睡前把错题又看了一遍`,
    (n) => `${n}给家人发了条晚安短信`,
    (n) => `${n}戴着耳机听歌`,
    (n) => `${n}被查寝老师提醒早点睡`,
    (n) => `${n}望着天花板发呆`,
    (n) => `${n}把闹钟又调早了十分钟`,
    (n) => `${n}把被子裹紧，慢慢睡去`,
  ];

  const NIGHT_TOILET = [
    (n) => `${n}熄灯后想上厕所，但宿舍规定不允许，只能忍着`,
    (n) => `${n}躺在床上翻来覆去，憋得睡不着`,
    (n) => `${n}悄悄数着还有几个小时才能起床去厕所`,
    (n) => `${n}把被子裹紧，努力忽略膀胱的抗议`,
    (n) => `${n}小声问室友能不能一起去厕所，被拒绝了`,
    (n) => `${n}望着天花板，盼着天快点亮`,
    (n) => `${n}实在憋不住，偷偷溜到门口又被宿管劝回`,
    (n) => `${n}在床上蜷成一团，憋得满头大汗`,
    (n) => `${n}用手机定了个凌晨的闹钟，想偷偷去厕所`,
    (n) => `${n}越想越憋，索性坐起来深呼吸`,
    (n) => `${n}看着窗外发愣，只希望夜快点过去`,
    (n) => `${n}憋得直跺脚，却不敢下床`,
    (n) => `${n}把想上厕所的念头写进日记里`,
    (n) => `${n}翻出半瓶水又放了回去，怕更想上厕所`,
    (n) => `${n}迷迷糊糊睡去，梦里都在找厕所`,
    (n) => `${n}熄灯后想去厕所，只能数着时间熬`,
    (n) => `${n}在床上翻来覆去，越想越急`,
    (n) => `${n}听见水声更想上厕所，赶紧捂住耳朵`,
    (n) => `${n}憋得蜷成一团，不敢翻身`,
    (n) => `${n}悄悄问室友能不能陪他去厕所`,
    (n) => `${n}盯着宿舍门，盼着宿管走开`,
    (n) => `${n}把腿夹紧，默默计算离起床还有多久`,
    (n) => `${n}想去厕所又怕被发现，犹豫了很久`,
    (n) => `${n}憋得睡不着，只能一遍遍看时间`,
    (n) => `${n}把水杯推到一边，免得更想上厕所`,
    (n) => `${n}悄悄坐起来又躺下，反复好几次`,
    (n) => `${n}憋得后背冒汗，把被子掀开一角`,
    (n) => `${n}听见走廊有脚步声，以为能去厕所`,
    (n) => `${n}想上厕所又怕吵醒室友`,
    (n) => `${n}在心里默默数秒，盼着天亮`,
  ];
  const CLASS_TOILET = [
    (n, ok) => ok ? `${n}举手想去厕所，老师点头同意了` : `${n}举手想去厕所，被严厉的老师拒绝了`,
    (n, ok) => ok ? `${n}小声说明情况后获准去厕所` : `${n}想上厕所却不敢再举手，只能忍着`,
    (n, ok) => ok ? `${n}飞快地跑去厕所又跑回来` : `${n}被老师要求“下课再去”，憋得坐立不安`,
    (n, ok) => ok ? `${n}征得老师同意后去了趟厕所` : `${n}举手被老师瞪了一眼，只好放下手`,
    (n, ok) => ok ? `${n}请假去厕所，回来时轻快了许多` : `${n}夹着腿坐在座位上，一节课都没听进去`,
    (n, ok) => ok ? `${n}和同桌一起请假去厕所` : `${n}被老师说“就你事多”，脸都红了`,
    (n, ok) => ok ? `${n}趁老师写板书时悄悄去了一趟` : `${n}憋得额头冒汗，只能硬撑到下課`,
    (n, ok) => ok ? `${n}得到允许后匆匆去了厕所` : `${n}举手三次都被无视，越发难受`,
    (n, ok) => ok ? `${n}向老师说明后顺利去了厕所` : `${n}想忍到下课，结果越忍越急`,
    (n, ok) => ok ? `${n}被老师笑着放行去了厕所` : `${n}被老师当众批评“上课不专心”`,
    (n, ok) => ok ? `${n}请假去了厕所，回来继续认真听课` : `${n}只能靠变换坐姿缓解，十分煎熬`,
    (n, ok) => ok ? `${n}举手后老师挥手让他快去快回` : `${n}老师冷冷地说“憋着”`,
    (n, ok) => ok ? `${n}去厕所时还顺便接了杯水` : `${n}被拒绝后一整节课都心神不宁`,
    (n, ok) => ok ? `${n}得到了同桌的掩护，顺利去了厕所` : `${n}想偷偷溜出去，被老师叫住了`,
    (n, ok) => ok ? `${n}经老师同意后去了厕所` : `${n}憋得直冒冷汗，快撑不住了`,
    (n, ok) => ok ? `${n}举手获准，快步去了厕所` : `${n}举手被老师摇头拒绝`,
    (n, ok) => ok ? `${n}老师点头示意他快去` : `${n}老师说等下课再去`,
    (n, ok) => ok ? `${n}说明情况后获准离开` : `${n}被要求再忍一忍`,
    (n, ok) => ok ? `${n}同桌帮忙打掩护，溜去了厕所` : `${n}举手被老师无视了`,
    (n, ok) => ok ? `${n}老师同意后赶紧跑去` : `${n}被批评上课不专心`,
    (n, ok) => ok ? `${n}趁小组讨论时去了趟厕所` : `${n}只能夹紧腿硬撑`,
    (n, ok) => ok ? `${n}得到允许后轻快跑开` : `${n}被要求憋到下课`,
    (n, ok) => ok ? `${n}举手后老师示意快去快回` : `${n}被同学嘲笑事多`,
    (n, ok) => ok ? `${n}请假去了趟厕所` : `${n}再次举手又被拒绝`,
    (n, ok) => ok ? `${n}老师批准并让他慢点` : `${n}憋得额头冒汗`,
    (n, ok) => ok ? `${n}获准后一路小跑` : `${n}被要求坐好别乱动`,
    (n, ok) => ok ? `${n}向老师说明后获准` : `${n}老师没理会他的请求`,
    (n, ok) => ok ? `${n}老师笑着让他快去` : `${n}只能靠换姿势缓解`,
    (n, ok) => ok ? `${n}和同学一起请假去厕所` : `${n}被拒绝后一节课心神不宁`,
    (n, ok) => ok ? `${n}得到允许后匆匆离开` : `${n}憋得直冒冷汗`,
  ];

  const SHAME_TEMPLATES = [
    (n) => `${n}没来得及上厕所，弄脏了裤子，红着脸跑回宿舍`,
    (n) => `${n}上课想上厕所不敢举手，憋得坐立不安`,
    (n) => `${n}课间厕所排长队，最后没赶上，狼狈了一上午`,
    (n) => `${n}憋了一整天，最后跑厕所时撞到了同学`,
    (n) => `${n}在讲台前绊了一跤，全班哄堂大笑`,
    (n) => `${n}上课回答问题时答非所问，被同学笑了好久`,
    (n) => `${n}衣服穿反了，一上午都没人提醒`,
    (n) => `${n}打饭时把汤洒了一身`,
    (n) => `${n}在操场上摔了个四脚朝天`,
    (n) => `${n}紧张之下把老师叫成了“妈妈”`,
    (n) => `${n}上台演讲到一半忘词了，尴尬地站着`,
    (n) => `${n}书包拉链没拉，东西撒了一地`,
    (n) => `${n}被老师当众批评，脸红到了脖子根`,
    (n) => `${n}体育课上裤子撕裂了，捂着跑回教室`,
    (n) => `${n}走错了教室，发现后尴尬地退了出来`,
    (n) => `${n}在走廊撞到人，把对方的书撞了一地`,
    (n) => `${n}唱歌跑调被全班听见，恨不得钻地缝`,
    (n) => `${n}点名时喊了同桌的名字，自己站了起来`,
    (n) => `${n}把同桌的水杯碰倒，弄湿了人家的作业`,
    (n) => `${n}考试时忘了带笔，红着脸向监考老师借`,
    (n) => `${n}在食堂端着餐盘滑了一下，饭菜扣了一地`,
    (n) => `${n}上课偷偷吃零食，被老师抓了个正着`,
    (n) => `${n}在宿舍说梦话，被室友笑了好几天`,
    (n) => `${n}起晚了冲进教室，头发还翘着`,
    (n) => `${n}把校服穿成了睡衣出门`,
    (n) => `${n}在黑板前写错字，擦了又写还是错`,
    (n) => `${n}模拟考时把答题卡涂错位，急得直冒汗`,
    (n) => `${n}在楼梯上踩空，扶着栏杆才没摔`,
    (n) => `${n}被老师叫起来背课文，一句都想不起来`,
    (n) => `${n}在走廊大声唱歌，回头发现校长就站在身后`,
    (n) => `${n}把洗衣液当成饮料，喝了一口才发觉`,
    (n) => `${n}在宿舍打闹撞翻了脸盆，水泼了一地`,
    (n) => `${n}排队打饭时一脚踩进了水坑`,
    (n) => `${n}在操场做操时动作完全跟不上，被领操点名`,
    (n) => `${n}把作业本交成了同桌的，被老师当堂退回`,
    (n) => `${n}在教室里大声抱怨，正说着老师走了进来`,
    (n) => `${n}课间趴在桌上睡过了头，上课铃响了才惊醒`,
    (n) => `${n}在走廊滑倒，手里的书飞了出去`,
    (n) => `${n}把手机铃声忘关，在安静的自习课上响了`,
    (n) => `${n}在运动会上报错了项目，硬着头皮跑完`,
    (n) => `${n}把老师布置的作业记错了日期，全班就自己没写`,
    (n) => `${n}在课堂上打了个超响的喷嚏，全班憋笑`,
    (n) => `${n}在食堂排错窗口，端着饭站了半天`,
    (n) => `${n}在教室门口被门槛绊了个趔趄`,
    (n) => `${n}把校牌戴反了，被值周生拦下`,
    (n) => `${n}在走廊和同学追逐，被老师当众喝止`,
    (n) => `${n}在课堂上忍不住打了个哈欠，被老师点名`,
    (n) => `${n}把垃圾扔进了错误的桶，被同学指出来`,
    (n) => `${n}在升旗仪式上站错了队列`,
    (n) => `${n}把课本借给同学，自己上课没书看`,
    (n) => `${n}在黑板报上把自己的名字写错了`,
    (n) => `${n}被同学恶作剧绑了鞋带，走路时摔了一跤`,
    (n) => `${n}在宿舍熄灯后唱歌，被宿管抓个正着`,
    (n) => `${n}把校服外套落在食堂，回去找时已经不见了`,
    (n) => `${n}在课堂上突然肚子叫得整间教室都听见`,
    (n) => `${n}把老师说的“下课”听成“下课留一下”，白站了半天`,
    (n) => `${n}在走廊模仿老师说话，被本人听到`,
    (n) => `${n}在班会自我介绍时紧张到口吃`,
    (n) => `${n}把日记落在课桌上，被同学念了出来`,
    (n) => `${n}在操场捡球时一头撞上了围栏`,
    (n) => `${n}在食堂把饭卡刷成了别人的`,
    (n) => `${n}把闹钟设错了时间，半夜爬起来去教室`,
    (n) => `${n}在走廊被风吹翻了手里的试卷，捡了半天`,
    (n) => `${n}上课睡得正香，被老师敲了桌子才惊醒`,
    (n) => `${n}在试卷上写错了自己的名字`,
    (n) => `${n}跑步时踩到鞋带，摔了个大马趴`,
    (n) => `${n}演讲时把“谢谢大家”说成了“大家好”`,
    (n) => `${n}班会上唱歌忘了词，只能干笑`,
    (n) => `${n}美术课上打翻了颜料，弄花了新校服`,
    (n) => `${n}实验课上失手打碎了一支烧杯`,
    (n) => `${n}值日倒垃圾时洒了一路`,
    (n) => `${n}家长会上把别人的家长认成了自己妈妈`,
    (n) => `${n}穿错了同桌的校服，半天没发觉`,
    (n) => `${n}放学被大雨淋成了落汤鸡`,
    (n) => `${n}上网课时忘了关麦，被全班听到在哼歌`,
    (n) => `${n}体育测试不及格，被同学看了成绩`,
    (n) => `${n}打篮球时把球砸到了路过的老师`,
    (n) => `${n}跳远时一头栽进了沙坑`,
    (n) => `${n}广播站播音时念错了一个字，全校都听见了`,
    (n) => `${n}合唱时跑调跑得特别明显`,
    (n) => `${n}诗朗诵到一半忘了下一句`,
    (n) => `${n}辩论时把观点说反了，被对手抓住`,
    (n) => `${n}被老师罚站在教室后面一节课`,
    (n) => `${n}抄作业时连名字一起抄了`,
    (n) => `${n}把答案抄到了题目上，交卷才发现`,
    (n) => `${n}在图书馆打翻了水杯，弄湿了一排书`,
    (n) => `${n}被反锁在厕所里，喊了半天才有人来`,
    (n) => `${n}坐校车坐过了站，跑了两公里才回学校`,
    (n) => `${n}没带钥匙，翻墙进宿舍被宿管撞见`,
    (n) => `${n}在食堂插队，被后面的同学当场指出`,
    (n) => `${n}在操场被飞来的足球砸中了后脑勺`,
    (n) => `${n}把同桌的书当成自己的拿回了家`,
    (n) => `${n}家长会结束后在走廊哭了出来`,
    (n) => `${n}被低年级学弟学妹认成了老师`,
    (n) => `${n}演讲超时，被主持人请下了台`,
    (n) => `${n}紧张之下把班主任叫成了“同学”`,
    (n) => `${n}考试时传纸条被监考老师当场抓住`,
    (n) => `${n}被提问后站了半天说不出一句话`,
    (n) => `${n}鞋带开了绊了一跤，书本散落一地`,
    (n) => `${n}被教室门夹到了手，疼得直甩`,
    (n) => `${n}打伞进教室撞到了门框，伞骨都歪了`,
    (n) => `${n}端水时不小心泼到了老师身上`,
    (n) => `${n}在走廊喊人外号，喊错了人`,
    (n) => `${n}把午饭钱弄丢了，饿着肚子过了一天`,
    (n) => `${n}被老师点名读课文，却读错了行`,
    (n) => `${n}在课堂上回答问题声音小得像蚊子`,
    (n) => `${n}把板擦扔给同学，结果砸中了黑板`,
    (n) => `${n}在操场上追球时摔进了泥坑`,
    (n) => `${n}做课间操时同手同脚，被同学指出来`,
    (n) => `${n}在操场边喝水呛到，咳得满脸通红`,
    (n) => `${n}在食堂把饭卡掉进了汤里`,
    (n) => `${n}打饭时喊错了菜名，被阿姨笑`,
    (n) => `${n}端着饭找座位时撞到了桌角`,
    (n) => `${n}在宿舍半夜说梦话被录了下来`,
    (n) => `${n}洗漱时把牙膏挤到了手上`,
    (n) => `${n}去厕所没带纸，只能向隔壁求助`,
    (n) => `${n}上厕所时把校牌掉进了便池`,
    (n) => `${n}在走廊喊同学，结果认错了人`,
    (n) => `${n}和同学击掌没击上，一巴掌拍空了`,
    (n) => `${n}在课堂上把笔袋碰掉，笔撒了一地`,
    (n) => `${n}被点名念自己的作文，读到一半卡壳`,
    (n) => `${n}在走廊被同学撞得转了个圈`,
    (n) => `${n}跑步时鞋底打滑，一屁股坐在跑道上`,
    (n) => `${n}在操场边上系鞋带，被球砸中了背`,
    (n) => `${n}打饭时把托盘端歪，汤洒了一桌`,
    (n) => `${n}在食堂大声喊人，结果认错了背影`,
    (n) => `${n}把饭卡放进洗衣机里洗了`,
    (n) => `${n}在宿舍晒被子时被风吹走了一只拖鞋`,
    (n) => `${n}半夜起夜撞到了床架，疼得不敢出声`,
    (n) => `${n}在厕所唱歌被隔壁同学听出来`,
    (n) => `${n}上厕所忘带纸，只能发消息求救`,
    (n) => `${n}在走廊叫错了同学的名字，对方一脸茫然`,
    (n) => `${n}想和同学握手，对方却给了个拥抱`,
    (n) => `${n}上课憋不住，弄湿了裤子，被同桌发现了`,
    (n) => `${n}在课堂上没能忍住，狼狈地跑出了教室`,
    (n) => `${n}憋到下课冲去厕所，还是在走廊上失禁了`,
    (n) => `${n}被老师拒绝后实在憋不住，座位上留下了一滩水渍`,
    (n) => `${n}熄灯后偷偷去厕所，半路没忍住`,
    (n) => `${n}在宿舍床上没憋住，只能偷偷换了床单`,
    (n) => `${n}半夜跑厕所时在走廊绊倒，裤子湿了一片`,
    (n) => `${n}考试时想上厕所被拒，最后没忍住`,
    (n) => `${n}在升旗仪式上突然憋不住，尴尬地离队`,
    (n) => `${n}排队时没忍住，被后面的同学发现了`,
    (n) => `${n}在食堂排队时突然失控，慌忙跑开`,
    (n) => `${n}课堂上失禁后一直坐着不敢起身`,
    (n) => `${n}被同学发现裤子湿了，红着脸请假回宿舍`,
    (n) => `${n}憋了一上午，终于在讲台边没忍住`,
    (n) => `${n}课间没来得及，上课铃响时尴尬地站在门口`,
    (n) => `${n}憋了太久，起身时裤子已经湿了`,
    (n) => `${n}在座位上实在忍不住，只能趴着装睡`,
    (n) => `${n}冲向厕所的路上没撑住`,
    (n) => `${n}被同桌发现椅子上的水渍`,
    (n) => `${n}课堂上突然失控，全班都闻到了`,
    (n) => `${n}课间想去厕所，刚起身就来不及了`,
    (n) => `${n}在宿舍楼梯口没忍住`,
    (n) => `${n}憋到体育课解散，跑向厕所时失禁`,
    (n) => `${n}晚自习时没忍住，悄悄换了座位`,
    (n) => `${n}在厕所门口排队太久，最后没撑住`,
    (n) => `${n}老师拖堂，他在座位上失禁了`,
    (n) => `${n}被拒绝后回到座位，没一会儿就憋不住了`,
    (n) => `${n}半夜憋醒跑去厕所，半路没忍住`,
    (n) => `${n}在走廊被同学撞了一下，彻底没憋住`,
    (n) => `${n}憋了一整天，放学时在门口失控`,
  ];

  // 厕所类出糗：白天与夜间分开，避免时段与内容不符
  const TOILET_SHAME_DAY = [
    (n) => `${n}上课憋不住，弄湿了裤子，被同桌发现了`,
    (n) => `${n}在课堂上没能忍住，狼狈地跑出了教室`,
    (n) => `${n}憋到下课冲去厕所，还是在走廊上失禁了`,
    (n) => `${n}被老师拒绝后实在憋不住，座位上留下了一滩水渍`,
    (n) => `${n}考试时想上厕所被拒，最后没忍住`,
    (n) => `${n}在升旗仪式上突然憋不住，尴尬地离队`,
    (n) => `${n}排队时没忍住，被后面的同学发现了`,
    (n) => `${n}在食堂排队时突然失控，慌忙跑开`,
    (n) => `${n}课堂上失禁后一直坐着不敢起身`,
    (n) => `${n}被同学发现裤子湿了，红着脸请假回宿舍`,
    (n) => `${n}憋了一上午，终于在讲台边没忍住`,
    (n) => `${n}课间没来得及，上课铃响时尴尬地站在门口`,
    (n) => `${n}憋了太久，起身时裤子已经湿了`,
    (n) => `${n}在座位上实在忍不住，只能趴着装睡`,
    (n) => `${n}冲向厕所的路上没撑住`,
    (n) => `${n}被同桌发现椅子上的水渍`,
    (n) => `${n}课堂上突然失控，全班都闻到了`,
    (n) => `${n}课间想去厕所，刚起身就来不及了`,
    (n) => `${n}憋到体育课解散，跑向厕所时失禁`,
    (n) => `${n}晚自习时没忍住，悄悄换了座位`,
    (n) => `${n}在厕所门口排队太久，最后没撑住`,
    (n) => `${n}老师拖堂，他在座位上失禁了`,
    (n) => `${n}被拒绝后回到座位，没一会儿就憋不住了`,
    (n) => `${n}在走廊被同学撞了一下，彻底没憋住`,
    (n) => `${n}在课堂上忍不住，赶紧趴在桌上掩饰`,
    (n) => `${n}老师转身写板书时，他在座位上失禁了`,
    (n) => `${n}课间跑向厕所，在楼梯口没撑住`,
    (n) => `${n}在实验室做实验时突然失控`,
    (n) => `${n}早读时没忍住，只能假装系鞋带`,
    (n) => `${n}午休时憋醒，起身时已经来不及`,
    (n) => `${n}在体育课上跑着跑着没憋住`,
    (n) => `${n}考试中途举手被拒，最后弄湿了裤子`,
    (n) => `${n}被老师叫到讲台前，站着站着就失控了`,
    (n) => `${n}在食堂排队打饭时突然憋不住`,
    (n) => `${n}课间操时没忍住，慌忙退到队伍后面`,
    (n) => `${n}在图书馆自习时失禁，悄悄跑回宿舍`,
    (n) => `${n}班会课上没忍住，被同桌发现了`,
    (n) => `${n}在走廊和老师说话时突然失控`,
    (n) => `${n}放学排队时没憋住，红着脸跑开`,
  ];
  const TOILET_SHAME_NIGHT = [
    (n) => `${n}熄灯后偷偷去厕所，半路没忍住`,
    (n) => `${n}在宿舍床上没憋住，只能偷偷换了床单`,
    (n) => `${n}半夜跑厕所时在走廊绊倒，裤子湿了一片`,
    (n) => `${n}在宿舍楼梯口没忍住`,
    (n) => `${n}半夜憋醒跑去厕所，半路没忍住`,
    (n) => `${n}熄灯后憋得难受，在床上翻来覆去`,
    (n) => `${n}半夜想去厕所，刚下床就没忍住`,
    (n) => `${n}在宿舍床上失禁，只能摸黑换床单`,
    (n) => `${n}悄悄溜去厕所，在门口没撑住`,
    (n) => `${n}被室友发现床单湿了，尴尬得说不出话`,
    (n) => `${n}半夜憋醒，跑到走廊就失控了`,
    (n) => `${n}熄灯后躺在床上，最后还是没憋住`,
    (n) => `${n}偷偷下床去厕所，在楼梯上失足失禁`,
    (n) => `${n}被查寝老师发现裤子湿了`,
    (n) => `${n}半夜起来换裤子，惊醒了室友`,
    (n) => `${n}在宿舍厕所排队，最后没撑住`,
    (n) => `${n}熄灯后憋得哭出来，还是没忍住`,
    (n) => `${n}半夜失禁后，躲在被子里不敢出声`,
    (n) => `${n}起夜时在宿舍门口没憋住`,
    (n) => `${n}凌晨憋醒，冲向厕所的路上失控了`,
  ];

  G.pushStudentFeed = function () {
    const g = G.game;
    const active = g.students.filter((s) => s.status === "在读");
    if (!active.length) return;
    const day = g.time.day, minute = g.time.minute;
    const p = G.currentPeriod(day, minute);
    let s = active[Math.floor(Math.random() * active.length)];
    const scoreNorm = G.clamp(((s.total || 0) - 300) / 350, 0, 1);
    const nowMin = day * 1440 + minute;
    const isNight = minute < 360 || minute >= 1350;

    // 厕所强相关：憋尿、被拒持续时间越长越容易出糗，满 8 小时必定出糗
    const waiting = active.filter((x) => x.toiletSince != null && x.status === "在读");
    if (waiting.length) {
      let longest = waiting[0];
      for (const x of waiting) if (x.toiletSince < longest.toiletSince) longest = x;
      const elapsed = nowMin - longest.toiletSince;
      const must = elapsed >= 480;
      const p = Math.min(0.08, 0.004 + (elapsed / 480) * 0.06);
      if (must || Math.random() < p) {
        const pool = isNight ? TOILET_SHAME_NIGHT : TOILET_SHAME_DAY;
        const msg = pick(pool)(longest.name);
        longest.psych = G.clamp(longest.psych - 18, 0, 100);
        longest.notes.push({ y: G.dateFromDay(day).y, m: G.dateFromDay(day).m, t: msg + "（出糗）" });
        longest.needs.toilet = 0;
        longest.toiletSince = null;
        g.feed = g.feed || [];
        g.feed.unshift({ day, minute, name: longest.name, text: msg, type: "shame" });
        if (g.feed.length > 120) g.feed.length = 120;
        return;
      }
    }

    // 夜间（22:30-6:30）只产生夜间的事情：睡眠、宿舍、憋尿等，绝不出现白天行为。
    // 按实际时间判断，休息日、停课日、疫期的深夜同样只出夜间内容
    if (minute < 360 || minute >= 1350) {
      g.feed = g.feed || [];
      if (s.needs && s.needs.toilet < 55 && Math.random() < 0.5) {
        const txt = pick(NIGHT_TOILET)(s.name);
        s.needs.toilet = G.clamp(s.needs.toilet - 4, 0, 100);
        s.psych = G.clamp(s.psych - 0.5, 0, 100);
        const nowMin = day * 1440 + minute;
        if (s.toiletSince == null) s.toiletSince = nowMin;
        g.feed.unshift({ day, minute, name: s.name, text: txt + "（如厕 -4）", type: "health" });
      } else {
        const txt = pick(NIGHT_FEED)(s.name);
        g.feed.unshift({ day, minute, name: s.name, text: txt, type: "none" });
      }
      if (g.feed.length > 120) g.feed.length = 120;
      return;
    }

    // 违规：成绩越好越守规矩，占全部行为的 0~2%
    if (Math.random() < 0.002 + (1 - scoreNorm) * 0.018) {
      const rule = weightedRule();
      G.commitViolation(s, rule, day);
      const txt = `${s.name}${rule.text}${rule.penalty ? `，扣 ${rule.penalty} 分` : "，被警告"}`;
      g.feed = g.feed || [];
      g.feed.unshift({ day, minute, name: s.name, text: txt, type: "discipline" });
      if (g.feed.length > 120) g.feed.length = 120;
      return;
    }
    // 表彰：对学校有贡献
    if (Math.random() < 0.004) {
      const merit = G.MERITS[Math.floor(Math.random() * G.MERITS.length)];
      G.grantMerit(s, merit, day);
      g.feed = g.feed || [];
      g.feed.unshift({ day, minute, name: s.name, text: `${s.name}${merit.text}，行为分 +${merit.score}`, type: "merit" });
      if (g.feed.length > 120) g.feed.length = 120;
      return;
    }

    // 天气相关行为：学生对天气的反应
    if (Math.random() < 0.08 && G.todayWeather) {
      const w = G.todayWeather();
      const hot = w.hi >= 34, cold = w.lo <= -8;
      let txt = "";
      if (w.type === "sunny") txt = hot ? `${s.name}顶着烈日走进教室，满头大汗` : cold ? `${s.name}裹紧外套，快步走进温暖的教室` : `${s.name}在阳光下心情不错地走去上课`;
      else if (w.type === "cloudy") txt = `${s.name}抬头看了看多云的天空，继续往前走`;
      else if (w.type === "overcast") txt = `${s.name}看着阴沉的天空，有些提不起精神`;
      else if (/rain|thunder/.test(w.type)) txt = `${s.name}撑着伞快步走进教学楼，裤脚有些湿`;
      else if (/snow|freezing/.test(w.type)) txt = `${s.name}踩着积雪走进校园，冻得直搓手`;
      else if (w.type === "fog") txt = `${s.name}在雾中小心地走着`;
      else if (w.type === "haze") txt = `${s.name}戴着口罩，皱着眉走进教室`;
      else if (w.type === "dust") txt = `${s.name}捂着口鼻躲避风沙`;
      else if (w.type === "wind") txt = `${s.name}顶着大风艰难地走向教室`;
      else if (w.type === "hail") txt = `${s.name}躲在屋檐下等冰雹过去`;
      if (txt) {
        g.feed = g.feed || [];
        g.feed.unshift({ day, minute, name: s.name, text: txt, type: "none" });
        if (g.feed.length > 120) g.feed.length = 120;
        return;
      }
    }

    // 上课时想上厕所：严厉老师拒绝、宽容老师允许，可能导致厕所类出糗
    if (p.k === "class" && s.needs && s.needs.toilet < 45 && Math.random() < 0.5) {
      const staffMap = g.policies.classStaff || {};
      const entry = staffMap[s.cls];
      const tid = entry && p.subject ? entry.subject[p.subject] : null;
      const teacher = g.teachers.find((t) => t.id === tid);
      const lenient = teacher && teacher.strict === "lenient";
      const strict = teacher && teacher.strict === "strict";
      const allowed = lenient || (!strict && Math.random() < 0.5);
      if (!allowed && s.needs.toilet < 20 && Math.random() < 0.35) {
        // 从厕所类出糗中选取
        const msg = pick(TOILET_SHAME_DAY)(s.name);
        s.psych = G.clamp(s.psych - 18, 0, 100);
        s.notes.push({ y: G.dateFromDay(day).y, m: G.dateFromDay(day).m, t: msg + "（出糗）" });
        s.needs.toilet = 0;
        g.feed = g.feed || [];
        g.feed.unshift({ day, minute, name: s.name, text: msg, type: "shame" });
        if (g.feed.length > 120) g.feed.length = 120;
        return;
      }
      const txt = pick(CLASS_TOILET)(s.name, allowed);
      if (allowed) {
        s.needs.toilet = G.clamp(s.needs.toilet + 25, 0, 100);
        g.feed = g.feed || [];
        g.feed.unshift({ day, minute, name: s.name, text: txt + "（如厕 +25）", type: "health" });
      } else {
        const nowMin = day * 1440 + minute;
        if (s.toiletSince == null) s.toiletSince = nowMin;
        s.needs.toilet = G.clamp(s.needs.toilet - 3, 0, 100);
        s.psych = G.clamp(s.psych - 0.8, 0, 100);
        g.feed = g.feed || [];
        g.feed.unshift({ day, minute, name: s.name, text: txt + "（如厕 -3）", type: "health" });
      }
      if (g.feed.length > 120) g.feed.length = 120;
      return;
    }

    // 丢脸（出糗）：心理短暂大幅下降，数日内恢复；如厕需求低时更容易出糗
    const lowToilet = active.some((x) => x.needs && x.needs.toilet < 25);
    if (Math.random() < (lowToilet ? 0.011 : 0.006)) {
      const pool = active.filter((x) => !x.shame);
      if (pool.length) {
        const s = pool[Math.floor(Math.random() * pool.length)];
        const person = G.personalityOf(s);
        const days = G.clamp(Math.round(7 * (1.2 - person.psy * 0.4)), 5, 9);
        const pen = (10 + Math.random() * 10) * (person.vuln || 1);
        s.shame = { start: day, until: day + days, base: s.psych, amount: pen };
        s.psych = G.clamp(s.psych - pen, 0, 100);
        g.shameIds = g.shameIds || [];
        if (!g.shameIds.includes(s.id)) g.shameIds.push(s.id);
        const text = pick(SHAME_TEMPLATES)(s.name);
        s.notes.push({ y: G.dateFromDay(day).y, m: G.dateFromDay(day).m, t: text + "（出糗）" });
        g.feed = g.feed || [];
        g.feed.unshift({ day, minute, name: s.name, text, type: "shame" });
        if (g.feed.length > 120) g.feed.length = 120;
        return;
      }
    }

    const person = G.personalityOf(s);
    let text = "";
    let type = FEED_TYPE[p.k] || "life";
    let dir = null;
    const rand = Math.random();

    // 特殊状态优先
    const sick = active.filter((x) => x.health < 50);
    const sad = active.filter((x) => x.psych < 30);
    if (sick.length && rand < 0.12) {
      s = sick[Math.floor(Math.random() * sick.length)];
      text = `${s.name}身体不适，去医务室看了看`;
      type = "health";
      dir = "down";
    } else if (sad.length && rand < 0.22) {
      s = sad[Math.floor(Math.random() * sad.length)];
      text = `${s.name}情绪低落，一个人坐在角落里`;
      type = "mind";
      dir = "down";
    } else if (s.needs && (s.needs.food < 25 || s.needs.sleep < 25 || s.needs.rest < 25) && Math.random() < 0.45) {
      // 生理需求未满足
      if (s.needs.food < 25) { text = `${s.name}饿得肚子咕咕叫，趴在桌上没力气`; type = "health"; }
      else if (s.needs.sleep < 25) { text = `${s.name}困得直打哈欠，眼皮直打架`; type = "health"; }
      else { text = `${s.name}累得不想动弹，靠着墙缓了好一会儿`; type = "health"; }
    } else if (rand < 0.28) {
      // 日常生理行为：正负两组分开，效果与描述一致
      const pos = Math.random() < 0.45;
      text = pick(pos ? FEED_TEMPLATES.physiologicalPos : FEED_TEMPLATES.physiologicalNeg)(s.name, s);
      type = "health";
      dir = pos ? "up" : "down";
    } else if (rand < 0.46) {
      // 心理活动：压力大或情绪低落时偏向负面
      const neg = s.stress > 55 || s.psych < 45;
      const pool = neg ? FEED_TEMPLATES.mentalNeg : FEED_TEMPLATES.mentalPos;
      text = pick(pool)(s.name, s);
      type = "mind";
      dir = neg ? "down" : "up";
    } else if (rand < 0.62) {
      // 性格专属行为
      const pool = (G.PERSON_FEED[s.personality] || []);
      if (pool.length && p.k !== "night") {
        text = `${s.name}${pick(pool)}`;
        type = "none";
      }
    }

    if (!text) {
      // 考试日
      const t = G.dateFromDay(day);
      const examToday = (g.policies.exams || []).some((e) => e.enabled && e.month === t.m && e.day === t.d);
      if (examToday && minute >= 540 && minute <= 1020 && Math.random() < 0.6) {
        text = pick(FEED_TEMPLATES.exam)(s.name);
        type = "study";
      }
    }

    if (!text) {
      let key = p.k;
      if (p.k === "class") {
        if (/体育/.test(p.subject)) key = "pe";
        else if (/音乐|美术/.test(p.subject)) key = "art";
        else if (/物理|化学|生物/.test(p.subject) && Math.random() < 0.45) key = "lab";
      }
      const pool = FEED_TEMPLATES[key] || FEED_TEMPLATES.break;
      text = pick(pool)(s.name, p);
      type = FEED_TYPE[key] || type;
      if (p.k === "class" && Math.random() < 0.05) {
        text = `${s.name}在${p.subject}课上说话，被老师批评`;
        type = "discipline";
      }
    }

    // 严格时间判定：文本中的时段词必须与当前时间一致
    const timeWord = (m) => m < 300 ? "深夜" : m < 480 ? "早上" : m < 690 ? "上午" : m < 780 ? "中午" : m < 1050 ? "下午" : m < 1140 ? "傍晚" : m < 1350 ? "晚上" : "深夜";
    if (/早上|上午|中午|下午|傍晚|晚上|深夜|凌晨|夜里/.test(text)) {
      text = text.replace(/早上|上午|中午|下午|傍晚|晚上|深夜|凌晨|夜里/g, timeWord(minute));
    }
    const eff = G.applyFeedEffect(s, type, day, text, dir);
    if (eff) text += `（${eff.label}）`;
    g.feed = g.feed || [];
    g.feed.unshift({ day, minute, name: s.name, text, type });
    if (g.feed.length > 120) g.feed.length = 120;
  };

  // 单条行为带来的即时影响（每名学生每天最多 3 次）
  G.applyFeedEffect = function (s, type, day, text, dir) {
    if (!s.feedEff || s.feedEff.day !== day) s.feedEff = { day, n: 0 };
    if (s.feedEff.n >= 3) return null;
    const t = text || "";
    if (type === "study") {
      s.feedEff.n++;
      const subs = s.subj || G.CORE3;
      const sub = subs[Math.floor(Math.random() * subs.length)];
      const neg = /瞌睡|走神|发呆|课外书|传纸条|玩手机|玩了一会儿|被批评|说话|空了一页|画了个|被窗外的鸟|抄作业|抄答案|拖到最后|落在宿舍|没听|紧张|答错|漏/.test(t);
      const d = neg ? -0.1 : 0.1;
      s.sc[sub] = Math.max(0, Math.min(G.SUBJECT_FULL[sub], Math.round((s.sc[sub] + d) * 10) / 10));
      return { label: `${sub} ${d > 0 ? "+" : ""}${d.toFixed(1)}` };
    }
    if (type === "mind") {
      // 心理效果只由正/负分组决定，不再猜测文本
      if (dir !== "up" && dir !== "down") return null;
      s.feedEff.n++;
      s.psych = G.clamp(s.psych + (dir === "up" ? 0.6 : -0.6), 0, 100);
      return { label: `心理 ${dir === "up" ? "+0.6" : "-0.6"}` };
    }
    if (type === "health") {
      if (/饿|没吃饱/.test(t)) {
        s.feedEff.n++;
        if (s.needs) s.needs.food = G.clamp(s.needs.food - 1, 0, 100);
        return { label: "饮食 -1" };
      }
      if (/困|打哈欠|睡不着|失眠/.test(t)) {
        s.feedEff.n++;
        if (s.needs) s.needs.sleep = G.clamp(s.needs.sleep - 1, 0, 100);
        return { label: "睡眠 -1" };
      }
      if (/累|没力气|肩|腰|酸胀|缓了好一会儿/.test(t)) {
        s.feedEff.n++;
        if (s.needs) s.needs.rest = G.clamp(s.needs.rest - 1, 0, 100);
        return { label: "休息 -1" };
      }
      if (dir === "down" || /肚子|胃|感冒|鼻血|创可贴|疼|不舒服|体温|生病|不适/.test(t)) {
        s.feedEff.n++;
        s.health = G.clamp(s.health - 0.3, 0, 100);
        return { label: "健康 -0.3" };
      }
      if (dir === "up") {
        s.feedEff.n++;
        s.health = G.clamp(s.health + 0.3, 0, 100);
        return { label: "健康 +0.3" };
      }
      return null;
    }
    // 展示类行为（生活、性格、夜间的普通动态等）不附加数值效果
    return null;
  };

  // ---------- 时间推进 ----------
  G.advanceMinutes = function (mins) {
    const g = G.game;
    if (!g) return;
    const t = g.time;
    t.acc = (t.acc || 0) + mins;
    let whole = Math.floor(t.acc);
    t.acc -= whole;
    let guard = 0;
    let feeds = 0;
    let feedAcc = G._feedAcc || 0;
    while (whole > 0 && guard < 4000) {
      guard++;
      // 以 10 分钟为步长推进，保证行为消息的时间与所处时段一致
      const step = Math.min(10, whole);
      whole -= step;
      const remain = DAY_MIN - t.minute;
      if (step >= remain) {
        const rest = step - remain;
        t.minute = 0;
        t.minuteFloat = 0;
        t.day++;
        G.onNewDay(t.day);
        if (t.day > G.dayFromDate(2050, 6, 30)) { t.day = G.dayFromDate(2050, 6, 30); g.time.paused = true; G.onGameEnd(); break; }
        t.minute = Math.min(DAY_MIN - 1, rest);
      } else {
        t.minute += step;
      }
      // 白天每 10 分钟一条；夜间（22:30-6:30）每 60~100 分钟一条
      const isNight = t.minute < 360 || t.minute >= 1350;
      if (isNight) {
        if (G._nightTh == null) G._nightTh = 60 + Math.random() * 40;
        feedAcc += step;
        if (feedAcc >= G._nightTh && feeds < 1 && !t.paused) {
          G.pushStudentFeed();
          feeds++;
          feedAcc = 0;
          G._nightTh = 60 + Math.random() * 40;
        }
      } else {
        G._nightTh = null;
        feedAcc += step;
        if (feedAcc >= 10 && feeds < 4 && !t.paused) {
          G.pushStudentFeed();
          feeds++;
          feedAcc -= 10;
        }
      }
    }
    G._feedAcc = feedAcc;
  };

  G.onGameEnd = function () {
    G.addLog("五十年的办学历程结束，学校成为了一段传奇。", "success");
    if (G.showGameEnd) G.showGameEnd();
  };

  G.startLoop = function () {
    if (G._timer) return;
    G._last = performance.now();
    G._timer = setInterval(() => {
      const now = performance.now();
      let dt = Math.min(800, now - G._last);
      G._last = now;
      if (!G.game || G.game.time.paused) return;
      const mul = G.SPEED_MULT[G.game.time.speedIndex] || 1;
      G.advanceMinutes((dt / 1000) * mul);
    }, 100);
  };
})();
