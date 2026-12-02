/* 学生：生成、选科、成绩、心理与健康结算 */
(function () {
  const G = window.G;

  // 行为分标签
  G.disciplineLabel = function (score) {
    if (score <= 0) return { n: "开除流程", cls: "red" };
    if (score <= 10) return { n: "留校察看", cls: "purple" };
    if (score <= 30) return { n: "记大过", cls: "orange" };
    if (score <= 50) return { n: "记过", cls: "gold" };
    return null;
  };

  G.personalityOf = function (stu) {
    if (!stu.personality) {
      const rnd = G.seeded("person" + stu.id);
      stu.personality = G.PERSONALITIES[Math.floor(rnd() * G.PERSONALITIES.length)].k;
    }
    return G.PERSON_MAP[stu.personality] || G.PERSONALITIES[0];
  };

  G.psychIndex = function (v) {
    if (v >= 85) return 0;
    if (v >= 70) return 1;
    if (v >= 55) return 2;
    if (v >= 35) return 3;
    if (v >= 15) return 4;
    return 5;
  };
  G.psychLabel = function (s) {
    const idx = G.psychIndex(s.psych);
    return G.PSYCH_LEVELS[idx];
  };
  G.healthLabel = function (s) {
    return s.health >= 50 ? "健康" : "不健康";
  };

  G.createStudent = function (midScore, enrollYear) {
    const gender = Math.random() < 0.51 ? "男" : "女";
    const ab = G.clamp(midScore, 200, 730);
    const ability = G.clamp(0.82 + (ab / 750 - 0.45) * 0.55 + G.rand(-0.06, 0.12), 0.78, 1.28);
    const sc = {};
    for (const sub of G.SUBJECTS) {
      const full = G.SUBJECT_FULL[sub];
      sc[sub] = G.roundHalf(G.clamp(full * (ab / 750) * 0.93 + G.gauss(0, full * 0.035), full * 0.22, full * 0.96));
    }
    const person = G.PERSONALITIES[Math.floor(Math.random() * G.PERSONALITIES.length)];
    const stu = {
      id: G.game.nextStuId++,
      personality: person.k,
      name: G.genName(gender),
      gender,
      birth: enrollYear - 15 - (Math.random() < 0.25 ? 1 : 0),
      enroll: enrollYear,
      grade: 1,
      cls: null,
      sc,
      subj: null,
      stream: null,
      total: G.roundHalf(G.sumSubjects(sc, G.SUBJECTS)),
      ab,
      midScore,
      ability,
      psych: G.clamp(G.gauss(72, 10), 45, 95),
      health: G.clamp(G.gauss(82, 8), 50, 98),
      stress: 30,
      depressLock: false,
      lowPsychMonths: 0,
      status: "在读",
      absentUntil: 0,
      wantU: null,
      wantM: null,
      att: 1,
      hist: [],
      leaveCount: 0,
      boarding: false,
      needs: { food: G.rand(80, 98), sleep: G.rand(80, 98), rest: G.rand(80, 98), toilet: G.rand(80, 98) },
      behaviorScore: 100,
      warnings: 0,
      records: [],
      expelAt: null,
      repeatCount: 0,
      repeat: false,
      lastGaokao: null,
      notes: [],
    };
    G.setStudentWish(stu);
    return stu;
  };

  G.sumSubjects = function (sc, subs) {
    let t = 0;
    for (const s of subs) t += sc[s] || 0;
    return t;
  };

  G.setStudentWish = function (stu) {
    const total = stu.subj ? G.sumSubjects(stu.sc, stu.subj) : stu.total * (750 / 1050);
    // 期望大学：结合本省一本线，允许一定“志向溢价”
    let line = 505;
    if (G.game && G.game.cfg) {
      const y = G.dateFromDay(G.game.time.day).y;
      line = G.scoreLine(G.game.cfg.prov, y, stu.stream === "phys" ? "p" : "h")[0];
    }
    let best = null;
    for (const u of G.UNIV985) {
      if (total + 55 >= line + u.off && (!best || u.off > best.off)) best = u;
    }
    if (!best) best = G.UNIV985.reduce((a, b) => (a.off <= b.off ? a : b));
    stu.wantU = best.n;
    const lib = stu.stream !== "phys" || Math.random() < 0.15;
    stu.wantM = G.pick(lib ? G.MAJORS.lib : G.MAJORS.sci);
  };

  // 高一第一学期结束后选科
  G.chooseSubjects = function (stu, strategy) {
    if (stu.subj) return;
    const phys = stu.sc["物理"], hist = stu.sc["历史"];
    let first;
    if (strategy === "phys") first = "物理";
    else if (strategy === "hist") first = "历史";
    else first = phys + G.rand(-8, 8) >= hist ? "物理" : "历史";
    // 3+1+2：首选物理/历史后，再从化学、生物、政治、地理中选两门
    const rest = ["化学", "生物", "政治", "地理"];
    const ranked = rest.slice().sort((a, b) => stu.sc[b] - stu.sc[a]);
    let second;
    if (strategy === "sci") second = ranked.filter((s) => ["化学", "生物"].includes(s));
    else if (strategy === "lib") second = ranked.filter((s) => ["政治", "地理"].includes(s));
    else second = ranked.slice(0, 2);
    const chosen = [first].concat((second || []).slice(0, 2));
    // 补足
    for (const s of ranked) {
      if (chosen.length >= 3) break;
      if (!chosen.includes(s)) chosen.push(s);
    }
    stu.subj = G.CORE3.concat(chosen.slice(0, 3));
    stu.stream = first === "物理" ? "phys" : "hist";
    stu.total = G.sumSubjects(stu.sc, stu.subj);
    G.setStudentWish(stu);
  };

  // 每月结算（上月）
  G.settleStudentMonth = function (stu, ctx) {
    if (stu.status === "毕业" || stu.status === "退学" || stu.status === "待入学") return;
    if (stu.status === "休学") {
      // 休学恢复：在家休养，需求逐步恢复
      stu.psych = G.clamp(stu.psych + G.rand(3, 6) + ctx.psychBonus * 0.5, 5, 75);
      stu.health = G.clamp(stu.health + G.rand(2, 4), 20, 100);
      if (stu.needs) {
        stu.needs.food = G.clamp(stu.needs.food + 25, 0, 100);
        stu.needs.sleep = G.clamp(stu.needs.sleep + 25, 0, 100);
        stu.needs.rest = G.clamp(stu.needs.rest + 20, 0, 100);
        stu.needs.toilet = G.clamp(stu.needs.toilet + 25, 0, 100);
      }
      if (stu.psych > 35 && stu.health > 50) {
        stu.status = "在读";
        stu.depressLock = false;
        stu.notes.push({ y: ctx.year, m: ctx.month, t: "复学" });
        if (G.game.stats) G.game.stats.recoveries = (G.game.stats.recoveries || 0) + 1;
        G.addLog(`${stu.name} 恢复健康，办理复学`, "info");
      }
      return;
    }
    if (stu.absentUntil > ctx.day) {
      stu.att = 0.4;
    } else {
      if (stu.status === "请假") stu.status = "在读";
      stu.att = 1;
    }

    const grade = stu.grade;
    const person = G.personalityOf(stu);
    const studyMin = stu.boarding ? (ctx.studyMinBoard || ctx.studyMinutes) : ctx.studyMinutes;
    const subs = stu.subj || G.SUBJECTS;
    const psyIdx = G.psychIndex(stu.psych);
    const psychFactor = [1.08, 1.03, 1.0, 0.94, 0.86, 0.74][psyIdx];
    const healthFactor = stu.health >= 50 ? 1 : 0.82;
    const inClass = ctx.inClassRatio; // 0-1
    let eff = ctx.teacherFactor * ctx.facilityFactor * psychFactor * healthFactor *
      (0.25 + 0.75 * inClass) * ctx.activityBoost * (person.study || 1);
    if (stu.repeat) {
      eff *= 0.7;
      stu.stress = G.clamp(stu.stress + 2, 0, 100);
    }
    const ability = stu.ability;

    for (const sub of subs) {
      const full = G.SUBJECT_FULL[sub];
      const space = Math.max(0, full - stu.sc[sub]);
      const inc = 0.0022 * space * ability * eff * G.rand(0.75, 1.25);
      stu.sc[sub] = G.roundHalf(G.clamp(stu.sc[sub] + inc, 0, full));
    }
    if (!stu.subj) {
      stu.total = G.roundHalf(G.sumSubjects(stu.sc, G.SUBJECTS));
    } else {
      stu.total = G.roundHalf(G.sumSubjects(stu.sc, stu.subj));
    }

    // 压力
    const studyHours = studyMin / 60;
    const gradePressure = grade >= 3 ? 18 : grade === 2 ? 8 : 2;
    const crowd = Math.max(0, ctx.classSize - 50) * 0.6;
    const examP = ctx.examPressure;
    let target = 35 + (gradePressure + (studyHours - 8) * 6 + crowd + examP) * (person.stress || 1) - ctx.relaxBonus;
    // 住宿生封闭管理，压力略高
    if (stu.boarding) target += 3;
    stu.stress = G.clamp(stu.stress + (target - stu.stress) * 0.35, 0, 100);

    const psyTarget = 88 - stu.stress * 0.78 - gradePressure * 0.25 + ctx.psychBonus + ctx.activityBoost * 6 - 4;
    if (stu.depressLock) {
      stu.psych = G.clamp(stu.psych + (Math.min(30, psyTarget) - stu.psych) * 0.012 * (person.psy || 1) - 0.2, 3, 45);
    } else {
      stu.psych = G.clamp(stu.psych + (psyTarget - stu.psych) * 0.11 * (person.psy || 1), 3, 100);
      if (stu.psych < 12) {
        stu.depressLock = true;
        stu.notes.push({ y: ctx.year, m: ctx.month, t: "陷入抑郁" });
        G.addLog(`${stu.name} 心理状态恶化至抑郁，需要长期关怀`, "warn");
      }
    }

    // 生理需求：饮食、睡眠、休息
    if (!stu.needs) stu.needs = { food: 80, sleep: 80, rest: 80, toilet: 80 };
    if (stu.needs.toilet == null) stu.needs.toilet = 80;
    const fac = (G.game && G.game.facilities) || {};
    const lv = (k) => fac[k] || 0;
    const nd = stu.needs;
    // 设施等级决定供应「质量」：初级设施供应很少，需升级才能维持需求
    nd.food = G.clamp(nd.food - 18 + lv("canteen") * 3.6, 0, 100);
    nd.sleep = G.clamp(nd.sleep - 18 + (stu.boarding ? lv("dorm") * 3.6 : 18), 0, 100);
    nd.rest = G.clamp(nd.rest - 14 + lv("gym") * 2.4 + lv("psych") * 1.2 + ctx.activityBoost * 2, 0, 100);
    nd.toilet = G.clamp(nd.toilet - 28 + lv("classroom") * 5.6, 0, 100);
    let unmet = 0;
    const missing = [];
    if (nd.food < 20) { unmet++; missing.push("饮食"); }
    if (nd.sleep < 20) { unmet++; missing.push("睡眠"); }
    if (nd.rest < 20) { unmet++; missing.push("休息"); }
    if (nd.toilet < 20) { unmet++; missing.push("如厕"); }
    if (unmet > 0) {
      const loss = (2 + unmet * 1.2) * (person.vuln || 1);
      stu.psych = G.clamp(stu.psych - loss, 0, 100);
      stu.health = G.clamp(stu.health - 3 * unmet, 0, 100);
      stu.notes.push({ y: ctx.year, m: ctx.month, t: `${missing.join("、")}需求长期未被满足，心理状态大幅下降` });
    }
    // 性格带来的心理自然波动
    stu.psych = G.clamp(stu.psych - (person.decay || 0), 0, 100);

    const healthTarget = 75 - stu.stress * 0.3 + ctx.canteenBonus + ctx.clinicBonus +
      (ctx.dormOk ? 4 : -6) + ctx.activityBoost * 4;
    stu.health = G.clamp(stu.health + (healthTarget - stu.health) * 0.12, 5, 100);

    // 休学判定
    if (stu.psych < 15) stu.lowPsychMonths++;
    else stu.lowPsychMonths = Math.max(0, stu.lowPsychMonths - 1);
    if (stu.lowPsychMonths >= 2 && stu.status === "在读" && Math.random() < 0.6) {
      stu.status = "休学";
      stu.notes.push({ y: ctx.year, m: ctx.month, t: "因心理问题休学" });
      G.addLog(`${stu.name} 因心理问题休学`, "warn");
      stu.lowPsychMonths = 0;
    }

    // 请假判定
    if (stu.health < 50 && stu.status === "在读" && Math.random() < 0.18) {
      const days = G.randInt(2, 7);
      stu.absentUntil = ctx.day + days;
      stu.status = "请假";
      stu.leaveCount++;
      stu.notes.push({ y: ctx.year, m: ctx.month, t: `因病请假${days}天` });
      G.game.stats.absent++;
    }

    stu.hist.push({ y: ctx.year, m: ctx.month, t: Math.round(stu.total), p: Math.round(stu.psych), h: Math.round(stu.health) });
    if (stu.hist.length > 24) stu.hist.shift();
  };

  // 高考成绩
  G.gaokaoScore = function (stu) {
    let s = 0;
    const subs = stu.subj || G.CORE3;
    for (const sub of subs) {
      const base = stu.sc[sub];
      const jitter = G.gauss(0, G.SUBJECT_FULL[sub] * 0.035);
      s += base + jitter;
    }
    const scale = 750 / subs.reduce((a, b) => a + G.SUBJECT_FULL[b], 0);
    s *= scale;
    const psy = G.psychIndex(stu.psych);
    const psyF = [1.03, 1.01, 1.0, 0.98, 0.95, 0.92][psy];
    const healthF = stu.health >= 50 ? 1 : 0.97;
    // 复读生成绩有波动，可能不如上一年
    if (stu.repeat) s *= G.rand(0.92, 1.02);
    return G.clamp(s * psyF * healthF, 0, 750);
  };

  G.ageOf = function (stu, year) {
    return year - stu.birth;
  };
})();
