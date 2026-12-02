/* 游戏状态：创建、存档、派生数据 */
(function () {
  const G = window.G;
  const SAVE_KEY = "principal_sim_save_v1";
  G.SAVE_KEY = SAVE_KEY;
  G.VERSION = "1.0.42";

  G.newGame = function (opts) {
    // opts: {province, city, county, provCode, cityCode, countyCode, name, usePrefix}
    const name = opts.usePrefix
      ? opts.county.replace(/(县|区|市|旗|自治县|自治旗)$/, "") + opts.name
      : opts.name;
    const startDay = G.dayFromDate(2000, 7, 1);
    const countyMeta = G.findCounty(opts.countyCode);
    const localEdu = countyMeta ? 0.85 + (G.hashStr(countyMeta.code) % 40) / 100 : 1;
    const g = {
      version: G.VERSION,
      createdAt: Date.now(),
      cfg: {
        prov: opts.province, city: opts.city, county: opts.county,
        provCode: opts.provCode, cityCode: opts.cityCode, countyCode: opts.countyCode,
        name: name, rawName: opts.name, usePrefix: !!opts.usePrefix,
        level: countyMeta ? countyMeta.type || "县" : "县",
        localEdu: localEdu,
      },
      time: { day: startDay, minute: 0, speedIndex: 3, paused: false },
      money: 3000, // 万元
      reputation: 15,
      tuition: 1200, // 元/学期
      fees: { lodging: 600, books: 500 }, // 住宿费、书本费（元/学期）
      midLine: 480, // 中考录取线（750制）
      facilities: JSON.parse(JSON.stringify(G.INIT_FACILITIES)),
      teachers: [], logistics: [], leaders: {},
      students: [],
      classes: [],
      nextStuId: 1,
      logs: [],
      announcements: [],
      history: { college: [], rank: [], finance: [], reputation: [] },
      policies: G.defaultPolicies(),
      recruit: null, // 当年招生候选
      radio: { staff: [], today: [], next: [], lastHire: null },
      feed: [],
      achievements: {},
      shameIds: [],
      publicOpinions: [],
      sportsRecords: {},
      pendingEvents: [],
      stats: { grads: 0, ben1: 0, ben2: 0, top985: 0, dropouts: 0, absent: 0 },
      dirty: 0,
      lastSaved: 0,
    };
    g.nextStuId = 1;
    return g;
  };

  G.defaultPolicies = function () {
    return {
      holidays: {
        yuandan: { enabled: true, sm: 1, sd: 1, sh: 0, days: 1, hours: 0 },
        hanjia: { enabled: true, sm: 1, sd: 20, sh: 0, days: 28, hours: 0 },
        qingming: { enabled: true, sm: 4, sd: 4, sh: 0, days: 1, hours: 0 },
        laodong: { enabled: true, sm: 5, sd: 1, sh: 0, days: 5, hours: 0 },
        duanwu: { enabled: true, auto: true, days: 1, hours: 0 },
        shujia: { enabled: true, sm: 7, sd: 10, sh: 0, days: 45, hours: 0 },
        zhongqiu: { enabled: true, auto: true, days: 1, hours: 0 },
        guoqing: { enabled: true, sm: 10, sd: 1, sh: 0, days: 7, hours: 0 },
      },
      customHolidays: [],
      weekSchedule: { type: "weekly_double" },
      monthlyLeave: { enabled: false, md: 28, mh: 16, days: 2, hours: 0 },
      schedule: [
        { name: "起床", start: 360, end: 380 },
        { name: "早读", start: 380, end: 420 },
        { name: "第一节", start: 480, end: 525 },
        { name: "第二节", start: 535, end: 580 },
        { name: "上午大课间", start: 580, end: 600 },
        { name: "第三节", start: 600, end: 645 },
        { name: "第四节", start: 655, end: 700 },
        { name: "午休", start: 700, end: 840 },
        { name: "第五节", start: 840, end: 885 },
        { name: "第六节", start: 895, end: 940 },
        { name: "下午大课间", start: 940, end: 960 },
        { name: "第七节", start: 960, end: 1005 },
        { name: "第八节", start: 1015, end: 1060 },
        { name: "晚自习", start: 1140, end: 1290 },
      ],
      timetable: {
        // 周一至周五（0-4）与周六周日
        week: [
          ["语文", "数学", "英语", "物理", "化学", "生物", "自习"],
          ["数学", "语文", "英语", "化学", "物理", "政治", "自习"],
          ["英语", "数学", "语文", "生物", "历史", "地理", "自习"],
          ["语文", "英语", "数学", "物理", "化学", "体育", "自习"],
          ["数学", "语文", "英语", "政治", "历史", "地理", "自习"],
        ],
        saturday: ["语文", "数学", "英语", "自习", "自习", "自习", "自习"],
        sunday: ["休息", "休息", "休息", "休息", "休息", "休息", "休息"],
      },
      exams: [
        { id: "mid", name: "第一学期期中考试", month: 11, day: 10, difficulty: 1.0, enabled: true },
        { id: "final", name: "第一学期期末考试", month: 1, day: 15, difficulty: 1.05, enabled: true },
      ],
      activities: [],
      classTimetables: {},
      classStaff: {},
      artFestival: { enabled: true, sm: 5, sd: 20, sh: 8, live: false, host: null, items: [] },
      studyTour: { enabled: true, sm: 6, sd: 10, sh: 8, hours: 8, scope: "city" },
      sportsMeet: { enabled: true, sm: 10, sd: 15, sh: 8, days: 2, events: ["m100", "m200", "m400", "m800", "m1500", "relay", "hurdle", "longjump", "triplejump", "highjump", "shotput", "javelin", "discus", "medicine"], signups: null, results: null, awardedYear: null },
      weeklyQuota: { 语文: 6, 数学: 6, 英语: 6, 物理: 4, 化学: 4, 生物: 3, 政治: 3, 历史: 3, 地理: 3, 体育: 2, 自习: 5 },
      weeklyQuotaGrades: {
        1: { 语文: 6, 数学: 6, 英语: 6, 物理: 4, 化学: 4, 生物: 3, 政治: 3, 历史: 3, 地理: 3, 体育: 2, 自习: 5 },
        2: { 语文: 6, 数学: 6, 英语: 6, 物理: 4, 化学: 4, 生物: 3, 政治: 3, 历史: 3, 地理: 3, 体育: 2, 自习: 5 },
        3: { 语文: 6, 数学: 6, 英语: 6, 物理: 4, 化学: 4, 生物: 3, 政治: 3, 历史: 3, 地理: 3, 体育: 2, 自习: 5 },
      },
      classesPerDay: 9,
      classesPerDayGrades: { 1: 9, 2: 9, 3: 9 },
      jointExam: { enabled: false, month: 3, day: 20, difficulty: 1.0 },
      boarding: "mixed",
      boardingSchedule: [
        { name: "起床", start: 360, end: 370 },
        { name: "早操", start: 370, end: 400 },
        { name: "早读", start: 410, end: 450 },
        { name: "第一节", start: 460, end: 505 },
        { name: "第二节", start: 515, end: 560 },
        { name: "上午大课间", start: 560, end: 580 },
        { name: "第三节", start: 580, end: 625 },
        { name: "第四节", start: 635, end: 680 },
        { name: "午休", start: 680, end: 840 },
        { name: "第五节", start: 840, end: 885 },
        { name: "第六节", start: 895, end: 940 },
        { name: "下午大课间", start: 940, end: 960 },
        { name: "第七节", start: 960, end: 1005 },
        { name: "第八节", start: 1015, end: 1060 },
        { name: "晚自习", start: 1120, end: 1320 },
        { name: "就寝", start: 1350, end: 1380 },
      ],
      classSize: 48,
    };
  };

  // ---------- 存档 ----------
  G.saveGame = function (silent) {
    const g = G.game;
    if (!g) return;
    g.savedAt = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(g));
      if (!silent) G.toast("已保存");
      return true;
    } catch (e) {
      console.error(e);
      if (!silent) G.toast("保存失败：存储空间不足");
      return false;
    }
  };

  G.loadGame = function () {
    try {
      const s = localStorage.getItem(SAVE_KEY);
      if (!s) return null;
      const g = JSON.parse(s);
      if (!g || !g.cfg) return null;
      // 兼容旧版本存档
      const def = G.defaultPolicies();
      if (!g.policies) g.policies = def;
      if (!g.fees) g.fees = { lodging: 600, books: 500 };
      // 旧版本倍速索引迁移（原 1x = 60 倍现实，新体系 64x 对应索引 9）
      if (g.time && (!g.version || g.version < "1.0.17")) {
        // 统一回到默认 1x（每秒 1 游戏分钟）
        g.time.speedIndex = 3;
        g.version = "1.0.17";
      }
      if (!g.policies.weeklyQuota) g.policies.weeklyQuota = def.weeklyQuota;
      if (g.policies.classesPerDay == null) g.policies.classesPerDay = def.classesPerDay;
      if (!g.policies.classTimetables) g.policies.classTimetables = {};
      if (!g.policies.classStaff) g.policies.classStaff = {};
      if (!g.history) g.history = {};
      if (!g.history.examRanks) g.history.examRanks = [];
      if (!g.pendingRanks) g.pendingRanks = [];
      // 迁移旧版假期结构
      if (g.policies.holidays) {
        for (const k in g.policies.holidays) {
          const c = g.policies.holidays[k];
          if (c && c.startMonth !== undefined && c.sm === undefined) {
            c.sm = c.startMonth || 1;
            c.sd = c.startDay || 1;
            c.sh = 0;
            delete c.startMonth; delete c.startDay;
          }
        }
      }
      if (g.policies.customHolidays === undefined) g.policies.customHolidays = [];
      if (!g.policies.weekSchedule) g.policies.weekSchedule = { type: "weekly_double" };
      if (!g.policies.monthlyLeave) g.policies.monthlyLeave = { enabled: false, md: 28, mh: 16, days: 2, hours: 0 };
      if (!g.policies.artFestival) g.policies.artFestival = { enabled: true, sm: 5, sd: 20, sh: 8, live: false, host: null, items: [] };
      if (!g.policies.studyTour) g.policies.studyTour = { enabled: true, sm: 6, sd: 10, sh: 8, hours: 8, scope: "city" };
      if (!g.policies.weeklyQuotaGrades) {
        g.policies.weeklyQuotaGrades = {};
        for (const gr of [1, 2, 3]) g.policies.weeklyQuotaGrades[gr] = G.deepCopy(g.policies.weeklyQuota || {});
      }
      if (!g.policies.classesPerDayGrades) {
        const dflt = g.policies.classesPerDay || 9;
        g.policies.classesPerDayGrades = { 1: dflt, 2: dflt, 3: dflt };
      }
      if (!g.policies.sportsMeet) g.policies.sportsMeet = { enabled: true, sm: 10, sd: 15, sh: 8, days: 2, events: [], signups: null, results: null, awardedYear: null };
      if (!g.radio) g.radio = { staff: [], today: [], next: [], lastHire: null };
      if (g.radio && !g.radio.today) {
        const d = g.time ? g.time.day : 0;
        g.radio.today = (g.radio.playlist || []).filter((x) => x.day === d);
        g.radio.next = [];
        delete g.radio.playlist;
      }
      if (!g.feed) g.feed = [];
      if (!g.achievements) g.achievements = {};
      if (!g.shameIds) g.shameIds = [];
      if (!g.publicOpinions) g.publicOpinions = [];
      for (const st of (g.students || [])) {
        if (st.behaviorScore == null) st.behaviorScore = 100;
        if (!st.records) st.records = [];
        if (st.warnings == null) st.warnings = 0;
        if (st.expelAt === undefined) st.expelAt = null;
      }
      if (!g.sportsRecords) g.sportsRecords = {};
      if (!def.boardingSchedule) def.boardingSchedule = [];
      if (!g.policies.boarding) g.policies.boarding = "mixed";
      if (!g.policies.boardingSchedule) g.policies.boardingSchedule = def.boardingSchedule;
      if (!g.policies.classSize || g.policies.classSize > 50) g.policies.classSize = 48;
      if (!g.history.recruit) g.history.recruit = [];
      if (!g.history.rank) g.history.rank = [];
      return g;
    } catch (e) {
      console.error(e);
      return null;
    }
  };

  G.hasSave = function () {
    return !!localStorage.getItem(SAVE_KEY);
  };

  G.clearSave = function () {
    localStorage.removeItem(SAVE_KEY);
  };

  // ---------- 地理查询 ----------
  G.findProvince = function (code) {
    return window.GEO.provinces.find((p) => p.code === code);
  };
  G.findCity = function (code) {
    return window.GEO.cities.find((c) => c.code === code);
  };
  G.findCounty = function (code) {
    return window.GEO.counties.find((c) => c.code === code);
  };
  G.countiesOfCity = function (cityCode) {
    return window.GEO.counties.filter((c) => c.citycode === cityCode);
  };
  G.citiesOfProvince = function (provCode) {
    return window.GEO.cities.filter((c) => c.provcode === provCode);
  };
  G.countiesOfProvince = function (provCode) {
    return window.GEO.counties.filter((c) => c.provcode === provCode);
  };

  // ---------- 派生 ----------
  G.activeStudents = function () {
    return G.game.students.filter((s) => s.status === "在读");
  };
  G.studentsByGrade = function (grade) {
    return G.game.students.filter((s) => s.grade === grade && (s.status === "在读" || s.status === "休学" || s.status === "请假"));
  };
  G.teacherCount = function () {
    return G.game.teachers.length;
  };
  G.classCapacity = function () {
    const lv = G.game.facilities.classroom || 0;
    return G.FACILITIES.classroom.cap[lv] || 0;
  };
  G.studentCapacity = function () {
    const classCap = G.classCapacity() * (G.game.policies.classSize || 48);
    const boarding = G.game.policies.boarding || "mixed";
    if (boarding === "day") return classCap;
    const dorm = G.dormCapacity();
    if (boarding === "full") return Math.min(classCap, dorm);
    return classCap; // 走宿混校：宿舍不足时其余走读
  };
  G.boardingRoom = function () {
    const boarding = G.game.policies.boarding || "mixed";
    if (boarding === "day") return 0;
    const dorm = G.dormCapacity();
    const inUse = G.game.students.filter((s) => s.status !== "毕业" && s.status !== "转校" && s.boarding).length;
    return Math.max(0, dorm - inUse);
  };
  G.dormCapacity = function () {
    const lv = G.game.facilities.dorm || 0;
    return G.FACILITIES.dorm.cap[lv] || 0;
  };
  G.teacherNeed = function () {
    const n = G.game.students.filter((s) => s.status !== "毕业" && s.status !== "退学").length;
    const classes = G.allClasses ? G.allClasses().length : 0;
    // 每班 9 科，每名教师最多带 2 个班
    const byClass = Math.ceil(classes * 9 / 2);
    return Math.max(12, Math.ceil(n / 14), byClass);
  };
  G.allClasses = function () {
    const g = G.game;
    if (!g) return [];
    return Array.from(new Set(g.students.filter((s) => s.status !== "毕业" && s.status !== "退学" && s.status !== "转校" && s.cls).map((s) => s.cls))).sort((a, b) => a - b);
  };
  G.logisticsNeed = function () {
    const n = G.game.students.filter((s) => s.status !== "毕业" && s.status !== "退学").length;
    const out = {};
    for (const k in G.STAFF_ROLES) {
      if (k === "teacher") continue;
      out[k] = Math.max(1, Math.ceil(n * G.STAFF_ROLES[k].needRatio)) + (k === "security" ? 1 : 0);
    }
    return out;
  };
  G.facilityEffect = function (key) {
    const lv = G.game.facilities[key] || 0;
    return lv;
  };
  G.reputationLabel = function (r) {
    if (r < 20) return "新建学校";
    if (r < 35) return "普通高中";
    if (r < 50) return "县内中游";
    if (r < 65) return "县内名校";
    if (r < 78) return "市级重点";
    if (r < 90) return "省级名校";
    return "全国知名";
  };

  // ---------- 日志 ----------
  G.addLog = function (text, type) {
    const g = G.game;
    g.logs.unshift({ t: g.time.day, m: g.time.minute, text, type: type || "info" });
    if (g.logs.length > 600) g.logs.length = 600;
  };

  G.plural = function (n, unit) {
    return n + unit;
  };
})();
