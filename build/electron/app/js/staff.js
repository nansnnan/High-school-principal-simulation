/* 教职工：教师、后勤、领导 */
(function () {
  const G = window.G;

  G.inflation = function (year) {
    return 1 + Math.max(0, year - 2000) * 0.028;
  };

  G.teacherSalary = function (t, year) {
    const titleIdx = G.TITLES.indexOf(t.title);
    const base = 1.0 + t.quality * 0.022 + Math.max(0, titleIdx) * 0.35;
    return Math.round(base * G.inflation(year) * 10) / 10; // 万元/年
  };

  G.logiSalary = function (l, year) {
    return Math.round((0.55 + l.quality * 0.008) * G.inflation(year) * 10) / 10;
  };

  G.createTeacher = function (subject, year, qualityBias) {
    const gender = Math.random() < 0.55 ? "女" : "男";
    const age = G.randInt(24, 52);
    const exp = Math.max(0, age - 23);
    const eduIdx = Math.random() < (qualityBias || 0.5) ? (Math.random() < 0.25 ? 3 : 2) : (Math.random() < 0.5 ? 1 : 2);
    const quality = G.clamp(38 + eduIdx * 8 + exp * 0.9 + G.gauss(0, 9) + (qualityBias ? 6 : 0), 20, 97);
    const titleIdx = G.clamp(Math.floor((quality - 30) / 14) + (Math.random() < 0.2 ? 1 : 0), 0, 4);
    return {
      id: G.uid("t"),
      name: G.genName(gender),
      gender,
      age,
      subject,
      edu: G.EDU_LEVELS[eduIdx],
      title: G.TITLES[titleIdx],
      quality: Math.round(quality),
      morale: G.randInt(55, 85),
      salary: 0,
      role: null,
      strict: Math.random() < 0.35 ? "strict" : Math.random() < 0.55 ? "normal" : "lenient",
      yearsHere: 0,
      classCount: 0,
    };
  };

  G.createLogi = function (role, year) {
    const gender = Math.random() < 0.5 ? "女" : "男";
    const quality = G.clamp(G.gauss(55, 14), 20, 95);
    return {
      id: G.uid("l"),
      name: G.genName(gender),
      gender,
      age: G.randInt(22, 58),
      role,
      quality: Math.round(quality),
      morale: G.randInt(50, 85),
      salary: 0,
      yearsHere: 0,
    };
  };

  const SUBJECT_WEIGHT = { 语文: 1, 数学: 1, 英语: 1, 物理: 0.9, 化学: 0.8, 生物: 0.7, 政治: 0.7, 历史: 0.7, 地理: 0.6 };

  G.hireTeachers = function (count, qualityBias, year) {
    const subs = [];
    for (const s of G.SUBJECTS) {
      const w = SUBJECT_WEIGHT[s] || 1;
      subs.push({ s, w });
    }
    const totalW = subs.reduce((a, b) => a + b.w, 0);
    const add = [];
    for (const { s, w } of subs) {
      const n = Math.max(1, Math.round((count * w) / totalW));
      for (let i = 0; i < n; i++) add.push(G.createTeacher(s, year, qualityBias));
    }
    while (add.length > count) add.pop();
    G.game.teachers.push(...add);
    return add.length;
  };

  G.hireLogistics = function (role, count, year) {
    const add = [];
    for (let i = 0; i < count; i++) add.push(G.createLogi(role, year));
    G.game.logistics.push(...add);
    return add.length;
  };

  // 按缺口一键补齐
  G.fillAllStaff = function (qualityBias, year) {
    const need = G.teacherNeed();
    let added = 0;
    if (G.game.teachers.length < need) {
      added += G.hireTeachers(need - G.game.teachers.length, qualityBias, year);
    }
    const ln = G.logisticsNeed();
    for (const role in ln) {
      const cur = G.game.logistics.filter((l) => l.role === role).length;
      if (cur < ln[role]) added += G.hireLogistics(role, ln[role] - cur, year);
    }
    return added;
  };

  G.teacherQualityAvg = function (subject, grade) {
    const ts = G.game.teachers.filter((t) => t.subject === subject);
    if (!ts.length) return 42;
    let sum = 0;
    for (const t of ts) sum += t.quality * (0.7 + t.morale / 300);
    return sum / ts.length;
  };

  G.logisticsQualityAvg = function (role) {
    const ls = G.game.logistics.filter((l) => l.role === role);
    if (!ls.length) return 30;
    return ls.reduce((a, b) => a + b.quality, 0) / ls.length;
  };

  // 领导指派
  G.assignLeader = function (roleKey, teacherId) {
    const g = G.game;
    // 清除该岗位原任职者
    const prev = g.leaders[roleKey];
    if (prev) {
      const pt = g.teachers.find((x) => x.id === prev);
      if (pt) pt.role = null;
    }
    // 一人只能担任一个职务
    if (teacherId) {
      for (const k in g.leaders) {
        if (g.leaders[k] === teacherId) {
          delete g.leaders[k];
          const ot = g.teachers.find((x) => x.id === teacherId);
          if (ot) ot.role = null;
        }
      }
      g.leaders[roleKey] = teacherId;
      const t = g.teachers.find((x) => x.id === teacherId);
      if (t) t.role = roleKey;
    } else {
      delete g.leaders[roleKey];
    }
  };

  G.leaderBonus = function (roleKey) {
    const id = G.game.leaders[roleKey];
    if (!id) return 0;
    const t = G.game.teachers.find((x) => x.id === id);
    if (!t) return 0;
    return 0.5 + t.quality / 200; // 0.5~1.0
  };

  G.leaderName = function (roleKey) {
    const id = G.game.leaders[roleKey];
    if (!id) return null;
    const t = G.game.teachers.find((x) => x.id === id);
    return t ? t.name : null;
  };

  // 每月工资结算（万元）
  G.monthlySalaryCost = function (year) {
    let sum = 0;
    for (const t of G.game.teachers) sum += G.teacherSalary(t, year) / 12;
    for (const l of G.game.logistics) sum += G.logiSalary(l, year) / 12;
    return sum * (1 + (G.game._salaryBoost || 0));
  };

  G.monthlyUpkeep = function () {
    let sum = 0;
    for (const k of G.FACILITY_ORDER) {
      const lv = G.game.facilities[k] || 0;
      sum += G.FACILITIES[k].upkeep[lv] / 12;
    }
    return sum;
  };
})();
