/* 随机事件系统 */
(function () {
  const G = window.G;

  function addBuff(name, days, eff) {
    const g = G.game;
    g.buffs = g.buffs || [];
    g.buffs.push({ name, until: g.time.day + days, eff });
  }
  G.addBuff = addBuff;

  G.buffSum = function (key) {
    const g = G.game;
    if (!g.buffs) return 0;
    let s = 0;
    for (const b of g.buffs) if (b.until >= g.time.day && b.eff && b.eff[key]) s += b.eff[key];
    return s;
  };

  G.cleanBuffs = function () {
    const g = G.game;
    if (!g.buffs) return;
    g.buffs = g.buffs.filter((b) => b.until >= g.time.day);
  };

  function students(activeOnly) {
    return G.game.students.filter((s) => (activeOnly ? s.status === "在读" : s.status !== "毕业"));
  }
  function forAll(fn) {
    for (const s of students(true)) fn(s);
  }

  const POOL = [
    {
      id: "canteen_complaint", type: "campus", weight: 8,
      title: "家长投诉食堂",
      desc: "多名家长反映食堂饭菜质量差、价格偏高，并有人在本地论坛发帖。",
      options: [
        {
          label: "投入资金整改食堂", desc: "花费 15 万元改善伙食",
          run: (g) => {
            g.money -= 15;
            forAll((s) => { s.health = G.clamp(s.health + 4, 0, 100); });
            G.game.reputation = G.clamp(G.game.reputation + 1.5, 0, 100);
            addBuff("食堂整改", 180, { health: 2 });
            return "食堂完成整改，家长满意，学生健康状况改善。";
          },
        },
        {
          label: "口头安抚，暂不整改", desc: "节省开支，但可能影响声誉",
          run: (g) => {
            g.reputation = G.clamp(g.reputation - 2, 0, 100);
            forAll((s) => { s.health = G.clamp(s.health - 1.5, 0, 100); });
            return "投诉暂时平息，但家长的不满在积累。";
          },
        },
      ],
    },
    {
      id: "poach_teacher", type: "campus", weight: 7, cond: (g) => g.teachers.length > 3,
      title: "优秀教师被挖角",
      desc: "邻校开出高薪，试图挖走你校一位骨干教师，对方正在犹豫。",
      options: [
        {
          label: "加薪挽留", desc: "每月增加支出，教师士气提升",
          run: (g) => {
            const t = g.teachers.slice().sort((a, b) => b.quality - a.quality)[0];
            if (!t) return "无教师可挽留。";
            t.morale = G.clamp(t.morale + 18, 0, 100);
            g.money -= 8;
            for (const x of g.teachers) x.morale = G.clamp(x.morale + 2, 0, 100);
            return `以加薪挽留了 ${t.name}，其他教师也受到鼓舞。`;
          },
        },
        {
          label: "好聚好散", desc: "失去一名骨干教师",
          run: (g) => {
            const t = g.teachers.slice().sort((a, b) => b.quality - a.quality)[0];
            if (!t) return "无教师流失。";
            if (t.role) G.assignLeader(t.role, null);
            g.teachers = g.teachers.filter((x) => x.id !== t.id);
            for (const x of g.teachers) x.morale = G.clamp(x.morale - 3, 0, 100);
            return `${t.name} 转投他校，教学力量受到影响。`;
          },
        },
      ],
    },
    {
      id: "donation", type: "money", weight: 6,
      title: "校友捐赠",
      desc: "一位早年毕业的校友事业有成，愿意向母校捐赠一笔资金。",
      options: [
        {
          label: "接受捐赠并设立奖学金", desc: "获得资金，声誉提升",
          run: (g) => {
            const amt = Math.round(20 + g.reputation * 0.8);
            g.money += amt;
            g.reputation = G.clamp(g.reputation + 2, 0, 100);
            addBuff("校友奖学金", 365, { psych: 1.5 });
            return `获得 ${amt} 万元捐赠，并设立了奖学金。`;
          },
        },
        {
          label: "婉拒，专注教学", desc: "不给捐赠者附加条件",
          run: () => "学校婉拒了捐赠，坚持独立办学。",
        },
      ],
    },
    {
      id: "student_crisis", type: "student", weight: 8, cond: (g) => students(true).length > 10,
      title: "学生心理危机",
      desc: "一名高三学生近期情绪低落、成绩下滑，班主任发现其有自伤倾向。",
      options: [
        {
          label: "安排心理老师介入", desc: "消耗心理资源，学生恢复",
          run: (g) => {
            const pool = students(true).filter((s) => s.grade === 3);
            if (!pool.length) return "没有找到需要帮助的学生。";
            const s = G.pick(pool);
            s.psych = G.clamp(s.psych + 25, 0, 100);
            s.depressLock = false;
            s.stress = G.clamp(s.stress - 15, 0, 100);
            s.notes.push({ y: G.dateFromDay(g.time.day).y, m: G.dateFromDay(g.time.day).m, t: "接受心理干预" });
            s.health = G.clamp(s.health + 3, 0, 100);
            addBuff("心理关怀", 90, { psych: 2 });
            return `${s.name} 在心理干预后情绪逐渐稳定。`;
          },
        },
        {
          label: "让班主任多加关注", desc: "低成本，但效果有限",
          run: (g) => {
            const pool = students(true).filter((s) => s.grade === 3);
            if (!pool.length) return "暂无可关注对象。";
            const s = G.pick(pool);
            s.psych = G.clamp(s.psych + 6, 0, 100);
            return `${s.name} 的状况略有缓解，但仍需长期关注。`;
          },
        },
      ],
    },
    {
      id: "flu", type: "disaster", weight: 6,
      title: "流感爆发",
      desc: "入冬后校内出现流感聚集性病例，多名学生发烧请假。",
      options: [
        {
          label: "加强消杀、暂停集体活动", desc: "影响教学进度，但控制疫情",
          run: (g) => {
            forAll((s) => { s.health = G.clamp(s.health - 2, 0, 100); });
            addBuff("流感防控", 30, { health: 1 });
            return "学校加强消杀，流感得到控制。";
          },
        },
        {
          label: "照常上课", desc: "保证进度，但健康风险升高",
          run: () => {
            const g = G.game;
            let n = 0;
            forAll((s) => {
              if (Math.random() < 0.18) { s.health = G.clamp(s.health - 8, 0, 100); n++; }
            });
            return `${n} 名学生因流感倒下，教学秩序受到影响。`;
          },
        },
      ],
    },
    {
      id: "facility_broken", type: "campus", weight: 6,
      title: "设施老化",
      desc: "教学楼多间教室的窗户和灯具老化，存在安全隐患。",
      options: [
        {
          label: "立即维修", desc: "花费 10 万元",
          run: (g) => { g.money -= 10; return "安全隐患已排除，师生安心。"; },
        },
        {
          label: "列入下年预算", desc: "暂缓维修",
          run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "维修被推迟，安全隐患仍然存在。"; },
        },
      ],
    },
    {
      id: "competition", type: "competition", weight: 7,
      title: "生源竞争加剧",
      desc: "县内某中学宣布降低录取线并加大宣传，试图抢走你校的生源。",
      options: [
        {
          label: "加大招生宣传力度", desc: "花费资金提升吸引力",
          run: (g) => {
            g.money -= 6;
            g._recruitBoost = (g._recruitBoost || 0) + 0.12;
            return "学校扩大了宣传，招生吸引力提升。";
          },
        },
        {
          label: "坚持质量优先", desc: "不跟风，依靠口碑",
          run: (g) => {
            g._recruitBoost = (g._recruitBoost || 0) - 0.05;
            return "学校坚持质量优先，但部分生源流向邻校。";
          },
        },
      ],
    },
    {
      id: "exam_reform", type: "policy", weight: 4,
      title: "高考改革传闻",
      desc: "有消息称本省高考方案将调整，教师和学生有些不安。",
      options: [
        {
          label: "组织教师学习新政策", desc: "稳定教学秩序",
          run: () => {
            for (const t of G.game.teachers) t.morale = G.clamp(t.morale + 3, 0, 100);
            return "教师对新政策有了清晰认识，教学秩序稳定。";
          },
        },
        {
          label: "以不变应万变", desc: "顺其自然",
          run: () => {
            for (const t of G.game.teachers) t.morale = G.clamp(t.morale - 2, 0, 100);
            return "部分教师对未来方向感到迷茫。";
          },
        },
      ],
    },
    {
      id: "bully", type: "student", weight: 5,
      title: "校园欺凌事件",
      desc: "有学生反映宿舍内存在欺凌行为，受害学生不敢上学。",
      options: [
        {
          label: "严肃处理并开展教育", desc: "声誉短期受损，但风气转好",
          run: (g) => {
            g.reputation = G.clamp(g.reputation - 1, 0, 100);
            forAll((s) => { s.psych = G.clamp(s.psych - 2, 0, 100); });
            addBuff("校风整顿", 120, { psych: 2 });
            return "学校严肃处理，校风明显好转。";
          },
        },
        {
          label: "低调处理", desc: "避免影响声誉",
          run: () => {
            forAll((s) => { if (Math.random() < 0.2) s.psych = G.clamp(s.psych - 6, 0, 100); });
            return "事件被压了下来，但学生间的信任受损。";
          },
        },
      ],
    },
    {
      id: "star_teacher", type: "campus", weight: 6,
      title: "网红教师",
      desc: "你校一位年轻教师的教学视频在网络上走红，引来大量关注。",
      options: [
        {
          label: "支持其继续创作", desc: "提升学校知名度",
          run: (g) => {
            g.reputation = G.clamp(g.reputation + 3, 0, 100);
            g._recruitBoost = (g._recruitBoost || 0) + 0.08;
            return "学校知名度大幅提升。";
          },
        },
        {
          label: "要求专注课堂", desc: "保持教学秩序",
          run: (g) => {
            for (const t of g.teachers) if (t.quality > 70) t.morale = G.clamp(t.morale - 4, 0, 100);
            return "教师感到才华无处施展，士气略降。";
          },
        },
      ],
    },
    {
      id: "olympiad", type: "student", weight: 5,
      title: "学科竞赛获奖",
      desc: "你校学生在省级学科竞赛中获奖，为学校赢得荣誉。",
      options: [
        {
          label: "公开表彰", desc: "提升声誉与学生士气",
          run: (g) => {
            g.reputation = G.clamp(g.reputation + 2.5, 0, 100);
            forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); });
            return "获奖学生受到表彰，全校倍受鼓舞。";
          },
        },
        {
          label: "低调鼓励", desc: "不宣扬",
          run: () => "学校对获奖学生进行了内部鼓励。",
        },
      ],
    },
    {
      id: "pay_rise", type: "campus", weight: 6, cond: (g) => g.teachers.length > 5,
      title: "教师要求涨薪",
      desc: "物价上涨，部分教师联名要求提高工资待遇。",
      options: [
        {
          label: "同意涨薪", desc: "每月支出增加，士气提升",
          run: (g) => {
            for (const t of g.teachers) { t.morale = G.clamp(t.morale + 10, 0, 100); }
            g._salaryBoost = (g._salaryBoost || 0) + 0.06;
            return "教师待遇得到改善，工作热情提高。";
          },
        },
        {
          label: "说明困难，暂缓", desc: "节省开支",
          run: (g) => {
            for (const t of g.teachers) { t.morale = G.clamp(t.morale - 8, 0, 100); }
            return "部分教师情绪低落，个别教师萌生去意。";
          },
        },
      ],
    },
    {
      id: "safety_check", type: "policy", weight: 5,
      title: "教育局安全督查",
      desc: "上级教育部门将对我校进行安全检查。",
      options: [
        {
          label: "认真准备迎检", desc: "花费资金完善设施",
          run: (g) => {
            g.money -= 8;
            g.reputation = G.clamp(g.reputation + 2, 0, 100);
            return "检查顺利通过，学校获得好评。";
          },
        },
        {
          label: "临时应付", desc: "节省资金",
          run: (g) => {
            if (Math.random() < 0.5) {
              g.reputation = G.clamp(g.reputation - 4, 0, 100);
              return "检查中发现问题，学校被通报批评。";
            }
            return "侥幸通过检查。";
          },
        },
      ],
    },
    {
      id: "parents_class", type: "campus", weight: 5,
      title: "家长要求分班",
      desc: "部分家长要求按成绩重新分班，希望孩子进入'重点班'。",
      options: [
        {
          label: "按成绩分层分班", desc: "提升升学率，但部分学生心理受损",
          run: (g) => {
            forAll((s) => { if (s.total < 400) s.psych = G.clamp(s.psych - 5, 0, 100); });
            g._teachBoost = (g._teachBoost || 0) + 0.03;
            return "学校实施分层教学，部分学生感到压力。";
          },
        },
        {
          label: "坚持平行分班", desc: "维护公平",
          run: (g) => {
            g.reputation = G.clamp(g.reputation + 1, 0, 100);
            return "学校坚持平行分班，得到多数家长认可。";
          },
        },
      ],
    },
    {
      id: "water_outage", type: "disaster", weight: 4,
      title: "停水停电",
      desc: "周边管网施工导致学校停水停电一天。",
      options: [
        {
          label: "紧急调配资源", desc: "花费 3 万元租用设备",
          run: (g) => { g.money -= 3; return "学校紧急调配发电机和送水车，教学基本未受影响。"; },
        },
        {
          label: "临时放假一天", desc: "教学进度受影响",
          run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "学生意外获得一天假期，颇为开心。"; },
        },
      ],
    },
    {
      id: "alumni_visit", type: "money", weight: 4,
      title: "老教师返校",
      desc: "一位退休老教师回到学校，愿意捐出一批图书。",
      options: [
        {
          label: "接受并举办讲座", desc: "提升学习氛围",
          run: () => { addBuff("书香校园", 120, { psych: 1.5 }); return "老教师的讲座激励了师生。"; },
        },
        {
          label: "简单接待", desc: "保持日常",
          run: () => "学校简单接待了老教师。",
        },
      ],
    },
    {
      id: "cheat", type: "student", weight: 4,
      title: "考试作弊事件",
      desc: "月考中发现多名学生作弊，监考教师请示如何处理。",
      options: [
        {
          label: "按规定严肃处理", desc: "维护考风",
          run: () => {
            const active = students(true);
            for (let i = 0; i < Math.min(3, active.length); i++) {
              const s = G.pick(active);
              s.psych = G.clamp(s.psych - 8, 0, 100);
            }
            return "作弊学生受到处理，考风明显好转。";
          },
        },
        {
          label: "从轻处理", desc: "保护学生",
          run: () => "学校从轻处理，给了学生改过机会。",
        },
      ],
    },
    {
      id: "new_club", type: "campus", weight: 4,
      title: "学生申请成立社团",
      desc: "学生希望成立文学社、机器人社等社团，请求学校支持。",
      options: [
        {
          label: "批准并拨款", desc: "花费 2 万元，丰富校园生活",
          run: (g) => {
            g.money -= 2;
            forAll((s) => { s.psych = G.clamp(s.psych + 3, 0, 100); });
            addBuff("社团活动", 180, { psych: 1.5 });
            return "社团成立，校园生活更加丰富。";
          },
        },
        {
          label: "暂不批准", desc: "专注学业",
          run: () => "学生的申请被搁置。",
        },
      ],
    },
    {
      id: "typhoon", type: "disaster", weight: 3,
      title: "极端天气",
      desc: "气象台发布暴雨红色预警，教育局要求学校做好防范。",
      options: [
        {
          label: "停课避险", desc: "安全第一",
          run: () => {
            forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); });
            return "学校停课一天，师生平安。";
          },
        },
        {
          label: "加强值守正常上课", desc: "保证进度",
          run: (g) => {
            g.money -= 4;
            return "学校加强值守，正常上课，未发生事故。";
          },
        },
      ],
    },
    {
      id: "media", type: "policy", weight: 3,
      title: "媒体采访",
      desc: "本地电视台希望来校采访办学特色。",
      options: [
        {
          label: "积极配合", desc: "提升知名度",
          run: (g) => {
            g.reputation = G.clamp(g.reputation + 2, 0, 100);
            return "专题报道播出后，学校声誉提升。";
          },
        },
        {
          label: "婉拒采访", desc: "保持低调",
          run: () => "学校婉拒了采访。",
        },
      ],
    },
    {
      id: "scholarship_cut", type: "money", weight: 4,
      title: "财政拨款调整",
      desc: "县财政收紧，本年教育拨款可能减少。",
      options: [
        {
          label: "开源节流", desc: "压缩非必要开支",
          run: (g) => {
            g._fiscalCut = 0.85;
            return "学校压缩开支，度过财政紧张期。";
          },
        },
        {
          label: "向教育局争取", desc: "可能成功也可能失败",
          run: (g) => {
            if (Math.random() < 0.55) {
              g.money += 12;
              return "学校成功争取到追加拨款 12 万元。";
            }
            g._fiscalCut = 0.8;
            return "争取未果，拨款仍被削减。";
          },
        },
      ],
    },
  ];

  function parseMD(s) {
    const m = String(s).match(/(\d+)月(\d+)日/);
    if (m) return { m: +m[1], d: +m[2] };
    if (/春夏/.test(s)) return { m: 4, d: 15 };
    if (/秋/.test(s)) return { m: 10, d: 15 };
    return null;
  }

  G.majorEventFor = function (year, m, d) {
    const list = window.CAL_DATA.majorEvents || [];
    return list.filter((e) => {
      if (e.y !== year) return false;
      const md = parseMD(e.d);
      return md && md.m === m && md.d === d;
    });
  };

  G.tickEvents = function (day, year, m, d) {
    const g = G.game;
    g.firedEvents = g.firedEvents || {};
    for (const e of G.majorEventFor(year, m, d)) {
      const key = e.y + "|" + e.t;
      if (g.firedEvents[key]) continue;
      g.firedEvents[key] = 1;
      G.showEvent({
        type: "policy",
        title: "重大时事：" + e.t,
        desc: e.c,
        options: [
          { label: "组织师生学习", desc: "将时事融入课堂", run: () => {
            forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); });
            return "师生对国家大事有了更深的认识。";
          } },
          { label: "了解即可", desc: "不额外安排", run: () => "学校记录了这一事件。" },
        ],
      });
    }
    G.cleanBuffs();
    // 节日事件
    const fest = (window.CAL_DATA.yearFestivals || []).filter((f) => f.m === m && f.d === d);
    if (fest.length && Math.random() < 0.2) {
      G.festivalEvent(fest[Math.floor(Math.random() * fest.length)]);
    }
    if (Math.random() < 0.018) {
      const cand = POOL.filter((e) => !e.cond || e.cond(g));
      g.recentEvents = g.recentEvents || [];
      const avail = cand.filter((e) => !g.recentEvents.slice(-6).includes(e.id));
      const ev = G.pick(avail.length ? avail : cand);
      if (ev) {
        g.recentEvents.push(ev.id);
        if (g.recentEvents.length > 12) g.recentEvents.shift();
        G.showEvent(ev);
      }
    }
  };

  G.festivalEvent = function (f) {
    G.showEvent({
      type: "campus",
      title: "节日 · " + f.n,
      desc: `今天是${f.n}。${f.c || "校园里洋溢着节日的氛围。"}\n\n学校可以借此机会组织相关主题活动。`,
      options: [
        {
          label: "组织主题活动",
          desc: "丰富校园生活，缓解学生压力",
          run: (g) => {
            forAll((s) => { s.psych = G.clamp(s.psych + 2.5, 0, 100); s.stress = G.clamp(s.stress - 2, 0, 100); });
            addBuff("节日氛围", 21, { psych: 1 });
            return `学校组织了${f.n}主题活动，师生参与踊跃。`;
          },
        },
        {
          label: "照常上课",
          desc: "不影响教学进度",
          run: () => "学校未安排特别活动，教学照常进行。",
        },
      ],
    });
  };

  G.applyEventOption = function (ev, idx) {
    const g = G.game;
    const opt = ev.options[idx] || ev.options[0];
    let msg = "";
    try {
      msg = opt.run(g) || "";
    } catch (e) {
      console.error(e);
      msg = "事件处理完成。";
    }
    G.addLog(`【${ev.title}】${msg}`, "event");
    g.eventHistory = g.eventHistory || [];
    g.eventHistory.unshift({ day: g.time.day, title: ev.title, choice: opt.label, result: msg });
    if (g.eventHistory.length > 200) g.eventHistory.length = 200;
    G.toast(msg);
    if (G.refreshView) G.refreshView();
  };
})();
