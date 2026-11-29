/* Node 冒烟测试：加载数据与核心逻辑，模拟 6 年办学历程 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const sandbox = {
  console,
  Math,
  Date,
  JSON,
  parseInt,
  parseFloat,
  isNaN,
  setTimeout,
  clearTimeout,
  setInterval: () => 0,
  clearInterval: () => {},
  localStorage: {
    _d: {},
    getItem(k) { return this._d[k] || null; },
    setItem(k, v) { this._d[k] = v; },
    removeItem(k) { delete this._d[k]; },
  },
  performance: { now: () => 0 },
  Blob: class {},
  URL: { createObjectURL: () => "" },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);

const files = [
  "data/geo.js", "data/scores.js", "data/calendar.js",
  "js/util.js", "js/data.js", "js/state.js", "js/students.js",
  "js/staff.js", "js/college.js", "js/sim.js", "js/events.js",
];
for (const f of files) {
  const code = fs.readFileSync(path.join(root, f), "utf8");
  try {
    vm.runInContext(code, ctx, { filename: f });
  } catch (e) {
    console.error("加载失败:", f, e);
    process.exit(1);
  }
}
const G = sandbox.G;
const GEO = sandbox.GEO;
console.log("版本", G.VERSION, "省份数", GEO.provinces.length, "县数", GEO.counties.length);

// 选择河南省某县
const prov = GEO.provinces.find((p) => p.n === "河南省");
const city = GEO.cities.find((c) => c.provcode === prov.code);
const county = GEO.counties.find((c) => c.citycode === city.code);
console.log("立校于", prov.n, city.n, county.n);

const g = G.newGame({
  province: prov.n, city: city.n, county: county.n,
  provCode: prov.code, cityCode: city.code, countyCode: county.code,
  name: "第一中学", usePrefix: true,
});
G.game = g;
console.log("校名", g.cfg.name, "初始学生", g.students.length, "教师", g.teachers.length);

// 模拟 UI 的 showEvent：自动选第一项
let evCount = 0;
G.showEvent = (ev) => {
  evCount++;
  G.applyEventOption(ev, 0);
};
G.toast = () => {};
G.refreshView = () => {};
G.addLog = ((orig) => (t, ty) => { orig(t, ty); })(G.addLog);

// 开局
G.onNewDay(g.time.day);
// 一键招齐
const added = G.fillAllStaff(0.7, 2000);
console.log("一键招齐人数", added, "教师", g.teachers.length, "后勤", g.logistics.length);
// 指派领导
let i = 0;
for (const r of G.LEADER_ROLES) {
  const t = g.teachers[i++];
  if (t) G.assignLeader(r.key, t.id);
}
// 招生线
g.midLine = 480;

let lastYear = 0;
let err = 0;
const startDay = g.time.day;
const endDay = G.dayFromDate(2006, 9, 1);
try {
  for (let day = startDay; day < endDay; day++) {
    g.time.day = day;
    g.time.minute = 0;
    G.onNewDay(day);
    const y = G.dateFromDay(day).y;
    if (y !== lastYear) { lastYear = y; }
  }
} catch (e) {
  err++;
  console.error("运行出错 at day", g.time.day, e);
}

console.log("模拟结束，日期", G.fmtDate(g.time.day));
console.log("在校学生", g.students.filter((s) => s.status !== "毕业").length, "毕业生记录", g.students.filter((s) => s.status === "毕业").length);
console.log("教师", g.teachers.length, "后勤", g.logistics.length, "资金", Math.round(g.money), "万");
console.log("招生记录", (g.history.recruit || []).length);
console.log("高考记录", g.history.college.length);
for (const c of g.history.college) {
  console.log(`  ${c.year}: 参考${c.total} 一本${c.ben1} 本科${c.ben2} 985=${c.top985} 均分${Math.round(c.avg)} 线${c.lineH}`);
}
console.log("排行榜年份", g.history.rank.map((r) => r.year).join(","));
console.log("事件触发", evCount, "日志条数", g.logs.length);
console.log("心理分布", ["兴奋","快乐","平淡","难过","绝望","抑郁"].map((n, i) => n + ":" + g.students.filter((s) => s.status !== "毕业" && G.psychIndex(s.psych) === i).length).join(" "));
// 检查学生数据完整性
let bad = 0;
for (const s of g.students) {
  if (!s.name || !s.sc || typeof s.total !== "number" || isNaN(s.total)) bad++;
  for (const k of Object.keys(s.sc)) if (isNaN(s.sc[k])) bad++;
}
console.log("异常学生数据", bad);
const s2004=g.students.filter(x=>x.enroll===2004&&x.status!=="毕业").slice(0,1)[0];
if(s2004){console.log("2004届样例",s2004.name,"psych",Math.round(s2004.psych),"stress",Math.round(s2004.stress),"hist",s2004.hist.map(h=>h.p).join(","));}
// 分数线检查
const line = G.scoreLine("河南省", 2003, "h");
console.log("河南2003历史类线", line);
console.log("存档大小", (JSON.stringify(g).length / 1024).toFixed(1), "KB");
if (err) process.exit(1);
console.log("SMOKE OK");
