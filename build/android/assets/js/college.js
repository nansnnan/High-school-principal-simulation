/* 高考：分数线、录取、其他学校与排行榜 */
(function () {
  const G = window.G;

  G.scoreLine = function (prov, year, stream) {
    const d = window.SCORE_DATA.data[prov];
    if (!d) return [500, 420];
    const idx = G.clamp(year - 2001, 0, 49);
    const arr = stream === "phys" ? d.p : d.h;
    return arr[idx];
  };

  G.isNewGaokao = function (year) {
    return year >= 2025;
  };

  // 2003 年起高考提前到 6 月 7 日；此前为 7 月 7 日；2020 年推迟到 7 月 7 日
  G.gaokaoDates = function (year) {
    if (year === 2020) return [7, 7, 7, 9];
    if (year <= 2002) return [7, 7, 7, 9];
    return [6, 7, 6, 9];
  };
  G.releaseDay = function (year) {
    if (year === 2020) return G.dayFromDate(2020, 7, 23);
    if (year <= 2002) return G.dayFromDate(year, 7, 23);
    return G.dayFromDate(year, 6, 30);
  };
  // 2003、2022 年使用备用卷，难度最高
  G.gaokaoDifficulty = function (year) {
    return year === 2003 || year === 2022 ? 0.9 : 1;
  };

  // ---- 其他学校 ----
  const nameSuffixOrder = ["第一中学", "第二中学", "实验中学", "高级中学", "第三中学", "第四中学", "中学"];

  function shortName(name) {
    return name.replace(/(特别行政区|维吾尔自治区|壮族自治区|回族自治区|自治区|自治县|自治旗|省|市|地区|盟|县|区|旗)$/, "");
  }

  G.countySchools = function (county) {
    if (!county) return [];
    const rnd = G.seeded("cs" + county.code);
    const n = 8 + Math.floor(rnd() * 7);
    const prefix = county.n.replace(/(县|区|市|旗)$/, "");
    const out = [];
    const used = new Set([G.game.cfg.name]);
    for (let i = 0; i < n; i++) {
      let suffix = nameSuffixOrder[i % nameSuffixOrder.length];
      let nm = prefix + suffix;
      if (used.has(nm)) nm = prefix + G.cnNum(i + 1) + "中";
      used.add(nm);
      const rep = G.clamp(28 + rnd() * 34 + (i === 0 ? 6 : 0), 18, 78);
      out.push({
        id: county.code + "_" + i,
        name: nm,
        county: county.n, city: county.city, prov: county.prov,
        countyCode: county.code, cityCode: county.citycode, provCode: county.provcode,
        rep, level: "county", x: county.c[0], y: county.c[1],
      });
    }
    return out;
  };

  G.citySchools = function (city) {
    if (!city) return [];
    const rnd = G.seeded("ct" + city.code);
    const n = 3 + Math.floor(rnd() * 4);
    const prefix = shortName(city.n);
    const out = [];
    for (let i = 0; i < n; i++) {
      const rep = G.clamp(40 + rnd() * 32, 30, 88);
      out.push({
        id: city.code + "_c" + i,
        name: prefix + nameSuffixOrder[(i + 2) % nameSuffixOrder.length].replace("中学", "中学"),
        county: city.n, city: city.n, prov: city.prov,
        cityCode: city.code, provCode: city.provcode,
        rep, level: "city", x: city.c[0], y: city.c[1],
      });
    }
    return out;
  };

  G.provinceSchools = function (prov) {
    if (!prov) return [];
    const rnd = G.seeded("pv" + prov.code);
    const n = 3 + Math.floor(rnd() * 4);
    const out = [];
    const pn = shortName(prov.n);
    for (let i = 0; i < n; i++) {
      const rep = G.clamp(62 + rnd() * 30, 50, 97);
      out.push({
        id: prov.code + "_p" + i,
        name: pn + nameSuffixOrder[(i + 2) % nameSuffixOrder.length],
        county: prov.n, city: prov.n, prov: prov.n,
        provCode: prov.code,
        rep, level: "prov", x: prov.c[0], y: prov.c[1],
      });
    }
    return out;
  };

  // 候选池
  G.candidatePool = function (level) {
    const g = G.game;
    const prov = G.findProvince(g.cfg.provCode);
    const city = G.findCity(g.cfg.cityCode);
    const county = G.findCounty(g.cfg.countyCode);
    let pool = [];
    if (level === "county") {
      pool = G.countySchools(county);
    } else if (level === "city") {
      for (const c of G.countiesOfCity(g.cfg.cityCode)) pool.push(...G.countySchools(c));
      pool.push(...G.citySchools(city));
    } else if (level === "prov") {
      for (const ci of G.citiesOfProvince(g.cfg.provCode)) {
        const rnd = G.seeded("pc" + ci.code);
        const n = 4 + Math.floor(rnd() * 5);
        const pref = shortName(ci.n);
        for (let i = 0; i < n; i++) {
          pool.push({
            id: ci.code + "_pc" + i, name: pref + nameSuffixOrder[(i + 1) % nameSuffixOrder.length],
            county: ci.n, city: ci.n, prov: ci.prov, cityCode: ci.code, provCode: ci.provcode,
            rep: G.clamp(34 + rnd() * 40, 25, 92), level: "prov", x: ci.c[0], y: ci.c[1],
          });
        }
      }
      pool.push(...G.provinceSchools(prov));
    } else {
      // 全国
      const all = window.GEO.provinces;
      for (const p of all) {
        const rnd = G.seeded("np" + p.code);
        const n = 3 + Math.floor(rnd() * 4);
        const pn = shortName(p.n);
        for (let i = 0; i < n; i++) {
          pool.push({
            id: p.code + "_np" + i,
            name: pn + nameSuffixOrder[(i + 1) % nameSuffixOrder.length],
            county: p.n, city: p.n, prov: p.n, provCode: p.code,
            rep: G.clamp(55 + rnd() * 42, 40, 99), level: "national", x: p.c[0], y: p.c[1],
          });
        }
      }
    }
    return pool;
  };

  // 学校当年本科率/一本率
  G.schoolRates = function (school, year) {
    const growth = (year - 2000) * 0.16;
    const rep = G.clamp(school.rep + growth, 10, 100);
    let ben1 = G.clamp(0.012 + Math.pow(rep / 100, 2.3) * 0.68, 0.005, 0.9);
    let ben2 = G.clamp(ben1 + 0.12 + (rep / 100) * 0.55, 0.05, 0.99);
    if (school.level === "national") {
      ben1 *= 1.05; ben2 = Math.min(0.995, ben2 * 1.03);
    }
    return { ben1, ben2 };
  };

  G.playerRates = function (year) {
    const rec = G.game.history.college.find((c) => c.year === year);
    if (!rec || !rec.total) return { ben1: 0, ben2: 0, count: 0 };
    return { ben1: rec.ben1 / rec.total, ben2: rec.ben2 / rec.total, count: rec.total };
  };

  G.buildRanking = function (year) {
    const g = G.game;
    const levels = ["county", "city", "prov", "national"];
    const topN = { county: 12, city: 30, prov: 100, national: 100 };
    const rank = {};
    for (const lv of levels) {
      const pool = G.candidatePool(lv);
      const rows = pool.map((s) => {
        const r = G.schoolRates(s, year);
        return { name: s.name, rep: Math.round(s.rep), ben1: r.ben1, ben2: r.ben2, isPlayer: false };
      });
      const pr = G.playerRates(year);
      rows.push({
        name: g.cfg.name, rep: Math.round(g.reputation),
        ben1: pr.ben1, ben2: pr.ben2, isPlayer: true, count: pr.count,
      });
      rows.sort((a, b) => b.ben1 - a.ben1 || b.ben2 - a.ben2);
      const n = topN[lv];
      let list = rows.slice(0, n);
      // 保证玩家在榜内可定位
      const pi = rows.findIndex((r) => r.isPlayer);
      rank[lv] = {
        list,
        playerRank: rows.filter((r, i) => i < pi && r.ben1 > rows[pi].ben1).length + 1,
        playerTotal: rows.length,
        playerRates: pr,
      };
    }
    g.history.rank.push({ year, rank });
    if (g.history.rank.length > 10) g.history.rank.shift();
    return rank;
  };

  // 高考放榜与录取
  G.processGaokao = function (year) {
    const g = G.game;
    const grads = g.students.filter((s) => s.grade === 3 && s.status !== "退学");
    const total = grads.length;
    const prov = g.cfg.prov;
    const H = G.scoreLine(prov, year, "hist");
    const P = G.scoreLine(prov, year, "phys");
    if (total === 0) return null;
    const result = {
      year, total, ben1: 0, ben2: 0, top985: 0, avg: 0,
      list985: [], lineH: H, lineP: P, gradCount: grads.length,
      difficulty: G.gaokaoDifficulty(year), repeats: 0,
    };
    let sum = 0;
    const scored = [];
    for (const s of grads) {
      const raw = G.gaokaoScore(s);
      const line = s.stream === "phys" ? P : H;
      // 按本省分数线水平缩放，使各省“相对一本线的分差”分布一致；备用卷年份再降分
      const score = G.clamp(raw * (line[0] / 510) * G.gaokaoDifficulty(year), 0, 750);
      s.gaokao = Math.round(score);
      s.gaokaoYear = year;
      sum += score;
      scored.push({ s, score, line });
    }
    scored.sort((a, b) => b.score - a.score);
    for (const { s, score, line } of scored) {
      const top = line[0], bach = line[1];
      if (score >= bach) result.ben2++;
      if (score >= top) {
        result.ben1++;
        // 985 判定
        const over = score - top;
        const eligible = G.UNIV985.filter((u) => u.off <= over + 2);
        if (eligible.length) {
          // 志愿优先，否则按分数匹配
          let chosen = eligible.find((u) => u.n === s.wantU);
          if (!chosen) {
            const high = eligible.filter((u) => u.off >= over - 12);
            chosen = high.length ? G.pick(high) : eligible[eligible.length - 1];
          }
          if (Math.random() < 0.72) {
            const typeMix = G.UNIV_TYPE_MAJOR[chosen.type] || { sci: 0.5, lib: 0.5 };
            const isSci = s.stream === "phys" ? Math.random() < Math.max(0.6, typeMix.sci) : Math.random() < typeMix.sci * 0.5;
            const major = G.pick(isSci ? G.MAJORS.sci : G.MAJORS.lib);
            result.list985.push({
              name: s.name, gender: s.gender, stream: s.stream === "phys" ? "物理类" : "历史类",
              subj: s.subj ? s.subj.slice(3).join("、") : "—",
              univ: chosen.n, major, score: Math.round(score),
            });
            result.top985++;
            s.admitted = { univ: chosen.n, major };
          } else {
            s.admitted = { univ: "一本院校", major: "—" };
          }
        } else {
          s.admitted = { univ: "一本院校", major: "—" };
        }
      } else if (score >= bach) {
        s.admitted = { univ: "本科院校", major: "—" };
      } else {
        s.admitted = { univ: "专科/落榜", major: "—" };
      }
      if (G.decideRepeat(s, year)) {
        s.status = "在读";
        s.grade = 3;
        s.repeat = true;
        s.repeatCount = (s.repeatCount || 0) + 1;
        s.lastGaokao = { year, score: Math.round(score), univ: s.admitted.univ, major: s.admitted.major };
        s.admitted = null;
        s.notes.push({ y: year, m: 6, t: `高考 ${Math.round(score)} 分，选择复读（第 ${s.repeatCount} 次）` });
        s.psych = G.clamp(s.psych - 6, 0, 100);
        s.stress = G.clamp(s.stress + 8, 0, 100);
        result.repeats = (result.repeats || 0) + 1;
        continue;
      }
      s.status = "毕业";
      s.grade = 0;
      s.graduatedYear = year;
    }
    result.avg = total ? sum / total : 0;
    g.stats.grads += total;
    g.stats.ben1 += result.ben1;
    g.stats.ben2 += result.ben2;
    g.stats.top985 += result.top985;
    g.history.college.push(result);
    if (g.history.college.length > 60) g.history.college.shift();

    // 声誉更新
    if (total > 0) {
      const rate1 = result.ben1 / total;
      const rate2 = result.ben2 / total;
      const inc = rate1 * 22 + rate2 * 8 + (result.top985 / total) * 30 - 3;
      g.reputation = G.clamp(g.reputation + inc, 5, 100);
    } else {
      g.reputation = G.clamp(g.reputation - 1, 5, 100);
    }
    g.history.reputation.push({ year, rep: Math.round(g.reputation) });

    G.buildRanking(year);
    if (G.checkAchievements) G.checkAchievements();
    G.addLog(`${year}年高考放榜：参考${total}人，一本${result.ben1}人，本科${result.ben2}人，985录取${result.top985}人`, "success");
    return result;
  };

  G.decideRepeat = function (s, year) {
    if (year >= 2050) return false;
    const cnt = s.repeatCount || 0;
    if (cnt >= 2) return false;
    const u = s.admitted ? s.admitted.univ : "";
    let p;
    if (u === "专科/落榜") p = 0.55;
    else if (u === "本科院校") p = 0.33;
    else if (u === "一本院校") p = 0.16;
    else p = 0.07;
    const person = G.personalityOf(s);
    p = G.clamp(p * (person.repeat || 1), 0.02, 0.8);
    return Math.random() < p;
  };

  // 分数线历史（只展示今年与往年）
  G.scoreHistory = function (year, stream) {
    const out = [];
    for (let y = 2001; y <= year; y++) {
      const line = G.scoreLine(G.game.cfg.prov, y, stream);
      out.push({ year: y, top: line[0], bach: line[1] });
    }
    return out;
  };
})();
