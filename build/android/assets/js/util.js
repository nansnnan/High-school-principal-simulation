/* 基础工具：日期、随机、姓名、格式化 */
(function () {
  const G = (window.G = window.G || {});

  // ---- 日期 ----
  // dayIndex 0 = 2000-07-01
  const BASE = Date.UTC(2000, 6, 1);
  const DAY = 86400000;

  G.dateFromDay = function (day) {
    const d = new Date(BASE + day * DAY);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  };
  G.dayFromDate = function (y, m, d) {
    return Math.round((Date.UTC(y, m - 1, d) - BASE) / DAY);
  };
  G.daysInMonth = function (y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  };
  G.weekday = function (day) {
    const d = new Date(BASE + day * DAY);
    return d.getUTCDay(); // 0 日 ... 6 六
  };
  G.fmtDate = function (day, withWeek) {
    const t = G.dateFromDay(day);
    const s = `${t.y}年${t.m}月${t.d}日`;
    if (!withWeek) return s;
    return s + " 周" + "日一二三四五六"[G.weekday(day)];
  };
  G.fmtClock = function (minutes) {
    const h = Math.floor(minutes / 60) % 24;
    const m = minutes % 60;
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  };
  G.fmtDateTime = function (day, minutes) {
    return G.fmtDate(day) + " " + G.fmtClock(minutes);
  };
  G.monthDay = function (day) {
    const t = G.dateFromDay(day);
    return t.m + "月" + t.d + "日";
  };
  G.schoolYearOf = function (day) {
    // 学年以 9 月开学为界，返回该学年开始的年份
    const t = G.dateFromDay(day);
    return t.m >= 9 ? t.y : t.y - 1;
  };
  G.gradeOf = function (enrollYear, year) {
    if (year < enrollYear) return 0;
    const g = year - enrollYear + 1;
    return g <= 3 ? g : 0;
  };

  // ---- 随机 ----
  G.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  G.hashStr = function (s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  G.seeded = function (s) {
    return G.mulberry32(G.hashStr(String(s)));
  };
  G.rng = function () {
    return Math.random();
  };
  G.rand = function (a, b) {
    return a + Math.random() * (b - a);
  };
  G.randInt = function (a, b) {
    return Math.floor(a + Math.random() * (b - a + 1));
  };
  G.pick = function (arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  };
  G.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  G.clamp = function (v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  };
  G.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };
  G.roundHalf = function (v) {
    return Math.round(v * 2) / 2;
  };
  G.fmtScore = function (v) {
    const n = G.roundHalf(v);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  };
  G.round1 = function (v) {
    return Math.round(v * 10) / 10;
  };
  // 标准正态（Box-Muller）
  G.gauss = function (mu, sd) {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  G.normCdf = function (x) {
    // Abramowitz-Stegun 近似
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp((-x * x) / 2);
    let p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    if (x > 0) p = 1 - p;
    return p;
  };

  // ---- 姓名 ----
  const SURNAMES = "王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤".split("");
  const COMPOUND = ["欧阳", "司马", "诸葛", "上官", "东方", "皇甫", "尉迟", "慕容", "令狐", "长孙", "宇文", "司徒", "公孙", "夏侯", "轩辕", "独孤", "南宫", "西门", "百里", "端木", "濮阳", "澹台", "公冶", "宗政", "太史", "申屠", "呼延"];
  const MALE_CHARS = "伟强磊军洋勇涛斌超明杰鹏华健俊峰宇浩凯亮博文轩然铭泽晨航皓天昊睿哲远志毅豪帅辰旭逸枫楠琛煜霖宸骏腾跃承宗立新建国安邦振国振华少杰嘉伟家豪一鸣子墨思远志远博涛鑫磊子轩浩然".split("");
  const FEMALE_CHARS = "芳娜静敏丽艳娟霞秀燕玲桂英华慧巧美佳琪悦欣怡婷雅琳涵雨萱薇蕾蕊菲琳梦洁诗涵思颖颖儿晓月欣妍若曦芷若语嫣雨桐梓涵一诺可欣思彤佳怡".split("");
  const NEUTRAL_CHARS = "子文心然宇晨嘉思远清宁航泽安辰".split("");
  G.genName = function (gender) {
    const s = Math.random() < 0.06 ? G.pick(COMPOUND) : G.pick(SURNAMES);
    const pool = gender === "男" ? MALE_CHARS : FEMALE_CHARS;
    const n = Math.random() < 0.55 ? 2 : 1;
    let g = "";
    for (let i = 0; i < n; i++) g += G.pick(pool);
    if (Math.random() < 0.1) g = G.pick(NEUTRAL_CHARS) + g;
    return s + g;
  };
  G.SURNAMES = SURNAMES;

  // 阿拉伯数字转中文数字（用于学校名等）
  G.cnNum = function (n) {
    const d = "零一二三四五六七八九";
    n = Math.floor(n);
    if (n <= 0) return "零";
    if (n < 10) return d[n];
    if (n === 10) return "十";
    if (n < 20) return "十" + (n % 10 ? d[n % 10] : "");
    if (n < 100) return d[Math.floor(n / 10)] + "十" + (n % 10 ? d[n % 10] : "");
    return String(n);
  };

  // ---- 格式化 ----
  G.fmtMoney = function (v) {
    if (Math.abs(v) >= 1e8) return (v / 1e8).toFixed(2) + "亿";
    if (Math.abs(v) >= 1e4) return (v / 1e4).toFixed(1) + "万";
    return Math.round(v) + "";
  };
  G.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  };
  G.uid = function (prefix) {
    G._uid = (G._uid || 0) + 1;
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + G._uid;
  };
  G.el = function (tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  G.deepCopy = function (o) {
    return JSON.parse(JSON.stringify(o));
  };
})();
