/* 成就系统 */
(function () {
  const G = window.G;

  function tAvg(g) {
    if (!g.teachers.length) return 0;
    return g.teachers.reduce((a, t) => a + t.quality, 0) / g.teachers.length;
  }
  function latest(g) {
    return g.history.rank[g.history.rank.length - 1];
  }
  function latestCollege(g) {
    return g.history.college[g.history.college.length - 1];
  }
  function active(g) {
    return g.students.filter((s) => s.status === "在读");
  }
  function noDebtMonths(g) {
    const fin = g.history.finance || [];
    if (fin.length < 36) return false;
    return fin.slice(-36).every((x) => x.bal >= 0);
  }

  G.ACHIEVEMENTS = [
    // 普通 18
    { id: "a01", name: "白手起家", desc: "创建学校并完成第一次招生", tier: "common", check: (g) => (g.stats.enrolled || 0) >= 1 },
    { id: "a02", name: "开门大吉", desc: "累计招收学生达到 100 人", tier: "common", check: (g) => (g.stats.enrolled || 0) >= 100 },
    { id: "a03", name: "初出茅庐", desc: "首届学生顺利毕业", tier: "common", check: (g) => (g.stats.grads || 0) >= 1 },
    { id: "a04", name: "小有所成", desc: "累计毕业学生达到 100 人", tier: "common", check: (g) => (g.stats.grads || 0) >= 100 },
    { id: "a05", name: "温故知新", desc: "教师平均教学质量达到 55", tier: "common", check: (g) => tAvg(g) >= 55 },
    { id: "a06", name: "安居乐业", desc: "宿舍床位达到 1000 个", tier: "common", check: (g) => G.dormCapacity() >= 1000 },
    { id: "a07", name: "丰衣足食", desc: "食堂升级到 4 级", tier: "common", check: (g) => (g.facilities.canteen || 0) >= 4 },
    { id: "a08", name: "汗牛充栋", desc: "图书馆升级到 4 级", tier: "common", check: (g) => (g.facilities.library || 0) >= 4 },
    { id: "a09", name: "龙腾虎跃", desc: "体育馆升级到 3 级", tier: "common", check: (g) => (g.facilities.gym || 0) >= 3 },
    { id: "a10", name: "百尺竿头", desc: "单届一本率首次达到 20%", tier: "common", check: (g) => { const c = latestCollege(g); return c && c.total && c.ben1 / c.total >= 0.2; } },
    { id: "a11", name: "步步高升", desc: "学校声誉达到 50", tier: "common", check: (g) => g.reputation >= 50 },
    { id: "a12", name: "积少成多", desc: "学校资金达到 5000 万元", tier: "common", check: (g) => g.money >= 5000 },
    { id: "a13", name: "桃李春风", desc: "在校学生达到 500 人", tier: "common", check: (g) => active(g).length >= 500 },
    { id: "a14", name: "有教无类", desc: "累计招收学生达到 1000 人", tier: "common", check: (g) => (g.stats.enrolled || 0) >= 1000 },
    { id: "a15", name: "蔚然成风", desc: "累计举办 5 次校园活动", tier: "common", check: (g) => (g.stats.activities || 0) >= 5 },
    { id: "a16", name: "防患未然", desc: "连续 3 年财政无赤字", tier: "common", check: (g) => noDebtMonths(g) },
    { id: "a17", name: "春风化雨", desc: "心理状态良好（≥70）的学生占比达 70%", tier: "common", check: (g) => { const a = active(g); return a.length >= 50 && a.filter((s) => s.psych >= 70).length / a.length >= 0.7; } },
    { id: "a18", name: "身强体健", desc: "健康学生占比达到 85%", tier: "common", check: (g) => { const a = active(g); return a.length >= 50 && a.filter((s) => s.health >= 50).length / a.length >= 0.85; } },
    // 稀有 8
    { id: "b01", name: "独占鳌头", desc: "县级排行榜位列第 1", tier: "rare", check: (g) => { const r = latest(g); return r && r.rank.county.playerRank === 1; } },
    { id: "b02", name: "金榜题名", desc: "单届 985 录取达到 5 人", tier: "rare", check: (g) => { const c = latestCollege(g); return c && c.top985 >= 5; } },
    { id: "b03", name: "名扬四海", desc: "全国排行榜进入前 50", tier: "rare", check: (g) => { const r = latest(g); return r && r.rank.national.playerRank <= 50; } },
    { id: "b04", name: "妙手回春", desc: "累计帮助 10 名休学学生复学", tier: "rare", check: (g) => (g.stats.recoveries || 0) >= 10 },
    { id: "b05", name: "拨云见日", desc: "成功压制舆论热度 3 次", tier: "rare", check: (g) => (g.stats.suppressSuccess || 0) >= 3 },
    { id: "b06", name: "精雕细琢", desc: "所有设施均达到 3 级", tier: "rare", check: (g) => G.FACILITY_ORDER.every((k) => (g.facilities[k] || 0) >= 3) },
    { id: "b07", name: "群英荟萃", desc: "教师平均教学质量达到 75", tier: "rare", check: (g) => tAvg(g) >= 75 },
    { id: "b08", name: "桃李争妍", desc: "单届一本率达到 40%", tier: "rare", check: (g) => { const c = latestCollege(g); return c && c.total && c.ben1 / c.total >= 0.4; } },
    // 史诗 4
    { id: "c01", name: "桃李天下", desc: "累计 985 录取达到 50 人", tier: "epic", check: (g) => (g.stats.top985 || 0) >= 50 },
    { id: "c02", name: "一代宗师", desc: "全国排行榜位列第 1", tier: "epic", check: (g) => { const r = latest(g); return r && r.rank.national.playerRank === 1; } },
    { id: "c03", name: "万世师表", desc: "学校声誉达到 90 且一本率达到 50%", tier: "epic", check: (g) => { const c = latestCollege(g); return g.reputation >= 90 && c && c.total && c.ben1 / c.total >= 0.5; } },
    { id: "c04", name: "名垂青史", desc: "累计毕业学生达到 5000 人", tier: "epic", check: (g) => (g.stats.grads || 0) >= 5000 },
  ];

  G.TIER_INFO = {
    common: { n: "普通", bg: "#f7efdc", border: "#e0cda5", color: "#8a6a34" },
    rare: { n: "稀有", bg: "#e4effb", border: "#a9c6e6", color: "#2f5f93" },
    epic: { n: "史诗", bg: "#f0e6f9", border: "#c9aee6", color: "#6a3d9a" },
  };

  G.checkAchievements = function () {
    const g = G.game;
    if (!g) return;
    g.achievements = g.achievements || {};
    for (const a of G.ACHIEVEMENTS) {
      if (g.achievements[a.id]) continue;
      let ok = false;
      try { ok = a.check(g); } catch (e) { ok = false; }
      if (ok) {
        g.achievements[a.id] = g.time.day;
        if (G.showAchToast) G.showAchToast(a);
      }
    }
  };
})();
