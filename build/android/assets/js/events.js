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

  // 扩充随机事件
  const EXTRA = [
    {
      id: "club_fair", type: "campus", weight: 5, title: "社团招新",
      desc: "新学期开始，各社团准备招新，希望学校提供场地和经费。",
      options: [
        { label: "支持并拨款 3 万元", desc: "丰富校园生活", run: (g) => { g.money -= 3; forAll((s) => { s.psych = G.clamp(s.psych + 3, 0, 100); }); addBuff("社团繁荣", 120, { psych: 1.5 }); return "社团招新热闹非凡，学生参与积极。"; } },
        { label: "让社团自筹经费", desc: "节省开支", run: () => "社团自行组织了招新，规模有限。" },
      ],
    },
    {
      id: "teacher_award", type: "campus", weight: 5, title: "教师获评名师",
      desc: "你校一位教师被评为市级骨干教师。",
      options: [
        { label: "全校通报表扬", desc: "提升士气", run: (g) => { g.reputation = G.clamp(g.reputation + 2, 0, 100); for (const t of g.teachers) t.morale = G.clamp(t.morale + 3, 0, 100); return "教师荣誉激励了全校师生。"; } },
        { label: "低调处理", desc: "不张扬", run: () => "学校内部作了简单通报。" },
      ],
    },
    {
      id: "noise", type: "disaster", weight: 4, title: "周边施工噪音",
      desc: "学校旁工地夜间施工，学生休息受到影响。",
      options: [
        { label: "向有关部门投诉", desc: "可能解决", run: () => { if (Math.random() < 0.6) return "投诉后施工时间得到限制。"; forAll((s) => { s.health = G.clamp(s.health - 2, 0, 100); }); return "投诉暂时没有回应，学生睡眠受影响。"; } },
        { label: "发放耳塞", desc: "花费 1 万元", run: (g) => { g.money -= 1; return "学校发放了耳塞，影响有所缓解。"; } },
      ],
    },
    {
      id: "donation_book", type: "money", weight: 4, title: "企业捐赠图书",
      desc: "一家本地企业愿向学校捐赠一批图书。",
      options: [
        { label: "接受并设立阅览角", desc: "提升学习氛围", run: (g) => { g.money += 2; addBuff("书香校园", 180, { psych: 1 }); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "图书角投入使用，学生阅读兴趣提升。"; } },
        { label: "婉拒", desc: "保持简单", run: () => "学校婉拒了捐赠。" },
      ],
    },
    {
      id: "exam_pressure", type: "student", weight: 6, title: "高三压力过大",
      desc: "多名高三学生反映压力大、睡眠不足，家长也很焦虑。",
      options: [
        { label: "增加心理辅导与体育活动", desc: "缓解压力", run: (g) => { for (const s of G.game.students) if (s.grade === 3 && s.status === "在读") { s.stress = G.clamp(s.stress - 8, 0, 100); s.psych = G.clamp(s.psych + 4, 0, 100); } addBuff("减压活动", 90, { psych: 1.5 }); return "学校增加了心理辅导和体育活动，学生状态有所好转。"; } },
        { label: "强调冲刺阶段", desc: "保持强度", run: (g) => { for (const s of G.game.students) if (s.grade === 3 && s.status === "在读") s.stress = G.clamp(s.stress + 5, 0, 100); return "学校强调冲刺，学生压力进一步上升。"; } },
      ],
    },
    {
      id: "bully_report", type: "student", weight: 4, title: "校园欺凌举报",
      desc: "有学生匿名举报宿舍中存在欺凌行为。",
      options: [
        { label: "彻查并处理", desc: "严肃校纪", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "学校彻查并处理了相关人员，校风有所好转。"; } },
        { label: "暂缓调查", desc: "避免影响", run: (g) => { g.reputation = G.clamp(g.reputation - 2, 0, 100); return "调查被搁置，部分学生感到不安。"; } },
      ],
    },
    {
      id: "scholarship", type: "money", weight: 4, title: "校友奖学金",
      desc: "校友愿设立奖学金，奖励品学兼优的学生。",
      options: [
        { label: "接受并公布评选", desc: "激励学生", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); addBuff("奖学金激励", 180, { psych: 1 }); return "奖学金设立，学生更有干劲。"; } },
        { label: "婉拒", desc: "不增加负担", run: () => "学校婉拒了奖学金。" },
      ],
    },
    {
      id: "competition_win", type: "student", weight: 4, title: "竞赛捷报",
      desc: "学生在省级竞赛中获得佳绩。",
      options: [
        { label: "大力宣传", desc: "提升声誉", run: (g) => { g.reputation = G.clamp(g.reputation + 3, 0, 100); g._recruitBoost = (g._recruitBoost || 0) + 0.06; return "竞赛捷报传开，学校声誉提升。"; } },
        { label: "内部表扬", desc: "低调", run: () => "学校对获奖学生进行了表扬。" },
      ],
    },
    {
      id: "principal_visit", type: "policy", weight: 4, title: "教育局调研",
      desc: "教育局将来校调研办学情况。",
      options: [
        { label: "精心准备", desc: "花费 6 万元", run: (g) => { g.money -= 6; g.reputation = G.clamp(g.reputation + 2, 0, 100); return "调研顺利，学校得到肯定。"; } },
        { label: "按日常迎接", desc: "不额外投入", run: () => "调研平平淡淡地结束了。" },
      ],
    },
    {
      id: "canteen_price", type: "campus", weight: 5, title: "食堂涨价争议",
      desc: "食堂因成本上涨准备提价，学生和家长有意见。",
      options: [
        { label: "学校补贴维持原价", desc: "每月支出增加", run: (g) => { g._fiscalCut = (g._fiscalCut || 1) * 0.97; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "学校补贴食堂，饭菜价格保持不变。"; } },
        { label: "允许小幅涨价", desc: "学生不满", run: () => { forAll((s) => { s.psych = G.clamp(s.psych - 2, 0, 100); }); return "食堂小幅涨价，部分学生有怨言。"; } },
      ],
    },
    {
      id: "sports_record", type: "student", weight: 3, title: "校运会破纪录",
      desc: "有学生在校运会上打破了保持多年的校记录。",
      options: [
        { label: "全校表彰", desc: "激励学生", run: (g) => { g.reputation = G.clamp(g.reputation + 1.5, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1.5, 0, 100); }); return "破纪录的学生受到了全校表彰。"; } },
        { label: "简单记录", desc: "不张扬", run: () => "学校记录了这项成绩。" },
      ],
    },
    {
      id: "power_outage", type: "disaster", weight: 3, title: "突发停电",
      desc: "学校线路故障，晚自习被迫中断。",
      options: [
        { label: "紧急维修", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "线路很快修好，教学未受太大影响。"; } },
        { label: "提前放学", desc: "学生提早回家", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "学生提前放学，格外开心。"; } },
      ],
    },
    {
      id: "parent_meeting", type: "campus", weight: 4, title: "家长会",
      desc: "期中考试后召开家长会，家长对教学有不同看法。",
      options: [
        { label: "充分沟通", desc: "提升信任", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "家长会沟通顺畅，家校关系更融洽。"; } },
        { label: "简单通报成绩", desc: "例行公事", run: () => "家长会按流程结束。" },
      ],
    },
    {
      id: "new_teacher", type: "campus", weight: 4, title: "新教师入职",
      desc: "一位年轻教师加入学校，干劲十足。",
      options: [
        { label: "安排师徒结对", desc: "帮助成长", run: (g) => { for (const t of g.teachers) t.morale = G.clamp(t.morale + 2, 0, 100); return "新老教师结对，团队氛围更好。"; } },
        { label: "直接上岗", desc: "节省时间", run: () => "新教师直接上岗，需要时间适应。" },
      ],
    },
    {
      id: "exam_cheat", type: "student", weight: 3, title: "考试作弊传闻",
      desc: "有传言称部分学生在考试中作弊，影响公平。",
      options: [
        { label: "加强监考", desc: "维护考风", run: () => "学校加强了监考，考风有所好转。" },
        { label: "不予理会", desc: "避免麻烦", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "作弊传闻未得到处理，部分学生不满。"; } },
      ],
    },
    {
      id: "road_safety", type: "policy", weight: 3, title: "交通安全教育",
      desc: "交警部门希望学校开展交通安全教育。",
      options: [
        { label: "组织主题教育", desc: "提升安全意识", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "交通安全教育开展顺利。"; } },
        { label: "发放宣传单", desc: "简单处理", run: () => "学校发放了交通安全宣传单。" },
      ],
    },
    {
      id: "competition_school", type: "competition", weight: 4, title: "邻校扩建",
      desc: "邻校新建了教学楼，招生规模扩大。",
      options: [
        { label: "提升教学质量应对", desc: "苦练内功", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.02; return "学校专注提升教学质量。"; } },
        { label: "加大宣传", desc: "花费 5 万元", run: (g) => { g.money -= 5; g._recruitBoost = (g._recruitBoost || 0) + 0.08; return "学校加大了招生宣传。"; } },
      ],
    },
    {
      id: "alumni_donate", type: "money", weight: 4, title: "校友回访",
      desc: "几位事业有成的校友回母校参观。",
      options: [
        { label: "举办座谈并募集捐赠", desc: "获得资金", run: (g) => { const amt = 15 + Math.round(g.reputation * 0.3); g.money += amt; return `校友捐赠 ${amt} 万元用于学校建设。`; } },
        { label: "简单接待", desc: "保持低调", run: () => "学校简单接待了校友。" },
      ],
    },
    {
      id: "food_safety", type: "policy", weight: 3, title: "食品安全检查",
      desc: "市场监管部门将对学校食堂进行突击检查。",
      options: [
        { label: "提前自查整改", desc: "花费 3 万元", run: (g) => { g.money -= 3; g.reputation = G.clamp(g.reputation + 1, 0, 100); return "检查顺利通过。"; } },
        { label: "临时应付", desc: "节省开支", run: (g) => { if (Math.random() < 0.4) { g.reputation = G.clamp(g.reputation - 3, 0, 100); return "检查发现卫生问题，学校被通报。"; } return "侥幸通过检查。"; } },
      ],
    },
    {
      id: "student_award", type: "student", weight: 3, title: "学生获市级表彰",
      desc: "一名学生被评为市级三好学生。",
      options: [
        { label: "校园宣传", desc: "树立榜样", run: (g) => { g.reputation = G.clamp(g.reputation + 1.5, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "榜样效应带动了学习氛围。"; } },
        { label: "内部表扬", desc: "低调", run: () => "学校内部表扬了该学生。" },
      ],
    },
    {
      id: "rumor", type: "competition", weight: 3, title: "网络谣言",
      desc: "网上出现关于学校的负面传言，家长有些担忧。",
      options: [
        { label: "公开澄清", desc: "维护声誉", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); return "学校公开澄清，谣言逐渐平息。"; } },
        { label: "不回应", desc: "任其发展", run: (g) => { g.reputation = G.clamp(g.reputation - 2, 0, 100); return "谣言持续发酵，学校声誉受损。"; } },
      ],
    },
    {
      id: "club_room", type: "campus", weight: 4, title: "社团申请场地",
      desc: "多个社团希望学校提供固定活动场地。",
      options: [
        { label: "开放教室供社团使用", desc: "需少量维护成本", run: (g) => { g.money -= 2; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "社团有了固定场地，活动更有序。"; } },
        { label: "暂不开放", desc: "维持现状", run: () => "社团暂时仍在校外或走廊活动。" },
      ],
    },
    {
      id: "research", type: "campus", weight: 4, title: "教研活动",
      desc: "教研组计划开展一次跨校教研交流。",
      options: [
        { label: "支持教师参加", desc: "提升教学水平", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.02; for (const t of g.teachers) t.morale = G.clamp(t.morale + 2, 0, 100); return "教研交流带回不少新方法。"; } },
        { label: "教学任务为重", desc: "不参加", run: () => "学校未组织参加此次教研。" },
      ],
    },
    {
      id: "library_buy", type: "money", weight: 3, title: "图书馆采购",
      desc: "图书馆希望添置一批新书和期刊。",
      options: [
        { label: "拨款 4 万元采购", desc: "提升阅读条件", run: (g) => { g.money -= 4; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "新书上架，学生借阅热情高涨。"; } },
        { label: "暂缓采购", desc: "节省经费", run: () => "采购计划被推迟。" },
      ],
    },
    {
      id: "green", type: "campus", weight: 3, title: "校园绿化",
      desc: "学校计划开展一次校园绿化活动。",
      options: [
        { label: "组织师生植树", desc: "美化环境", run: (g) => { g.money -= 1; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "校园多了一片新绿。"; } },
        { label: "暂不安排", desc: "保持现状", run: () => "绿化活动暂未开展。" },
      ],
    },
    {
      id: "social_donate", type: "money", weight: 4, title: "社会捐助",
      desc: "一家本地企业希望捐资助学。",
      options: [
        { label: "接受并用于奖学金", desc: "获得资金", run: (g) => { const amt = 8 + Math.round(g.reputation * 0.2); g.money += amt; return `获得 ${amt} 万元捐助。`; } },
        { label: "婉拒", desc: "保持独立", run: () => "学校婉拒了捐助。" },
      ],
    },
    {
      id: "tuition_reduce", type: "policy", weight: 3, title: "学费减免",
      desc: "部分家庭困难学生申请学费减免。",
      options: [
        { label: "同意减免", desc: "减少收入，提升口碑", run: (g) => { g.money -= 5; g.reputation = G.clamp(g.reputation + 2, 0, 100); return "学校为困难学生减免学费，家长十分感激。"; } },
        { label: "按政策执行", desc: "严格审核", run: () => "学校按政策进行了审核。" },
      ],
    },
    {
      id: "scholarship_grant", type: "student", weight: 4, title: "奖学金发放",
      desc: "本学期奖学金即将发放，如何评选引发讨论。",
      options: [
        { label: "按成绩与综合表现评选", desc: "公平公开", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "评选过程公开透明，学生服气。"; } },
        { label: "只按成绩", desc: "简单直接", run: () => "奖学金按成绩发放，部分学生有异议。" },
      ],
    },
    {
      id: "transfer_wave", type: "competition", weight: 3, title: "转学潮",
      desc: "有传言部分成绩优秀的学生准备转去邻校。",
      options: [
        { label: "约谈并挽留", desc: "稳住生源", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); return "学校逐一沟通，多数学生选择留下。"; } },
        { label: "尊重选择", desc: "不强留", run: (g) => { g._recruitBoost = (g._recruitBoost || 0) - 0.04; return "部分学生转走，生源受到影响。"; } },
      ],
    },
    {
      id: "psy_survey", type: "student", weight: 5, title: "心理健康普查",
      desc: "教育局要求开展学生心理健康普查。",
      options: [
        { label: "认真组织并跟进辅导", desc: "关注学生心理", run: (g) => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); addBuff("心理普查", 120, { psych: 1 }); return "普查发现的问题得到及时辅导。"; } },
        { label: "走个流程", desc: "应付检查", run: () => "普查草草完成，部分问题未被发现。" },
      ],
    },
    {
      id: "puppy_love", type: "student", weight: 4, title: "早恋苗头",
      desc: "班主任发现有几名学生在交往，家长也有所察觉。",
      options: [
        { label: "耐心引导", desc: "关注而非打压", run: (g) => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "学校采取了温和的引导方式。"; } },
        { label: "严肃处理", desc: "通报批评", run: (g) => { forAll((s) => { if (Math.random() < 0.3) s.psych = G.clamp(s.psych - 4, 0, 100); }); return "部分学生情绪受到影响。"; } },
      ],
    },
    {
      id: "game_addiction", type: "student", weight: 4, title: "网络游戏沉迷",
      desc: "有学生沉迷网络游戏，成绩下滑明显。",
      options: [
        { label: "家校联合干预", desc: "关注学生状态", run: (g) => { forAll((s) => { if (s.total < 450) s.stress = G.clamp(s.stress - 3, 0, 100); }); return "家校联合帮助学生调整状态。"; } },
        { label: "没收设备并通报", desc: "强硬处理", run: (g) => { forAll((s) => { if (Math.random() < 0.15) s.psych = G.clamp(s.psych - 5, 0, 100); }); return "部分学生产生了抵触情绪。"; } },
      ],
    },
    {
      id: "league", type: "competition", weight: 3, title: "校际联赛",
      desc: "邻校邀请参加校际篮球联赛。",
      options: [
        { label: "报名参赛", desc: "花费 2 万元", run: (g) => { g.money -= 2; g.reputation = G.clamp(g.reputation + 1.5, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "球队在联赛中表现出色，士气高涨。"; } },
        { label: "专注学业", desc: "不参加", run: () => "学校未参加此次联赛。" },
      ],
    },
    {
      id: "rain_flood", type: "disaster", weight: 3, title: "暴雨内涝",
      desc: "连日暴雨导致校园部分区域积水。",
      options: [
        { label: "组织排水抢险", desc: "花费 3 万元", run: (g) => { g.money -= 3; return "学校及时排水，未造成更大损失。"; } },
        { label: "停课一天", desc: "保证安全", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校停课一天，师生平安。"; } },
      ],
    },
    {
      id: "flu_season", type: "disaster", weight: 4, title: "流感季节",
      desc: "换季时节，校内感冒人数增多。",
      options: [
        { label: "加强通风消杀", desc: "控制传播", run: (g) => { forAll((s) => { s.health = G.clamp(s.health - 1, 0, 100); }); addBuff("防疫", 30, { health: 1 }); return "学校加强了通风消杀，情况得到控制。"; } },
        { label: "提醒学生多穿衣服", desc: "简单提醒", run: (g) => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 4, 0, 100); }); return "部分学生还是感冒了。"; } },
      ],
    },
    {
      id: "double_reduce", type: "policy", weight: 4, title: "“双减”政策",
      desc: "教育部门要求减轻学生作业负担和校外培训负担。",
      options: [
        { label: "认真落实", desc: "调整作业量", run: (g) => { forAll((s) => { s.stress = G.clamp(s.stress - 6, 0, 100); }); addBuff("减负", 180, { psych: 1 }); return "学校减少了作业量，学生轻松了不少。"; } },
        { label: "口头落实", desc: "维持原状", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "政策落实不到位，被上级提醒。"; } },
      ],
    },
    {
      id: "new_gaokao", type: "policy", weight: 4, title: "新高考改革",
      desc: "本省将推行新高考选科模式，师生需要适应。",
      options: [
        { label: "组织选科指导", desc: "帮助学生规划", run: (g) => { forAll((s) => { s.stress = G.clamp(s.stress - 3, 0, 100); }); return "学校开展了选科指导，学生心里有了底。"; } },
        { label: "按原计划教学", desc: "暂不调整", run: () => "师生对新政策仍有疑虑。" },
      ],
    },
    {
      id: "open_day", type: "campus", weight: 4, title: "校园开放日",
      desc: "学校计划举办校园开放日，邀请家长和初中生参观。",
      options: [
        { label: "精心筹办", desc: "花费 5 万元", run: (g) => { g.money -= 5; g.reputation = G.clamp(g.reputation + 3, 0, 100); g._recruitBoost = (g._recruitBoost || 0) + 0.06; return "开放日反响热烈，招生咨询络绎不绝。"; } },
        { label: "简单开放", desc: "节省开支", run: () => "开放日规模不大，反响一般。" },
      ],
    },
    {
      id: "satisfaction", type: "policy", weight: 3, title: "家长满意度调查",
      desc: "学校发放家长满意度问卷，结果即将公布。",
      options: [
        { label: "公开结果并改进", desc: "坦诚面对", run: (g) => { g.reputation = G.clamp(g.reputation + 2, 0, 100); return "家长对学校的坦诚态度表示认可。"; } },
        { label: "内部参考", desc: "不公开", run: () => "问卷结果仅作内部参考。" },
      ],
    },
    {
      id: "graduate_bless", type: "student", weight: 3, title: "毕业季祝福",
      desc: "高三学生即将毕业，希望举办一场简短的欢送会。",
      options: [
        { label: "举办欢送会", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 3, 0, 100); }); return "欢送会温馨感人，毕业生备受鼓舞。"; } },
        { label: "以班级为单位", desc: "简约处理", run: () => "各班自行组织了简单的告别。" },
      ],
    },
    {
      id: "class_photo", type: "campus", weight: 4, title: "毕业照拍摄",
      desc: "高三年级准备拍摄毕业照，学生希望统一着装。",
      options: [
        { label: "统一安排并补贴服装", desc: "花费 2 万元", run: (g) => { g.money -= 2; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "毕业照拍得很圆满，学生十分开心。"; } },
        { label: "学生自费", desc: "减少支出", run: () => "学生自费拍摄了毕业照。" },
      ],
    },
    {
      id: "teacher_tired", type: "campus", weight: 4, title: "教师疲劳",
      desc: "部分教师连续加班，身体和情绪都出现了问题。",
      options: [
        { label: "安排轮休与体检", desc: "花费 3 万元", run: (g) => { g.money -= 3; for (const t of g.teachers) t.morale = G.clamp(t.morale + 5, 0, 100); return "教师得到休整，工作状态明显改善。"; } },
        { label: "让大家再坚持一下", desc: "不增加开支", run: (g) => { for (const t of g.teachers) t.morale = G.clamp(t.morale - 4, 0, 100); return "部分教师感到疲惫，士气下降。"; } },
      ],
    },
    {
      id: "alumni_mentor", type: "campus", weight: 4, title: "校友导师计划",
      desc: "几位校友希望回校担任学生导师。",
      options: [
        { label: "建立导师计划", desc: "激励学生", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); addBuff("校友导师", 180, { psych: 1 }); return "校友导师计划启动，学生备受鼓舞。"; } },
        { label: "暂不安排", desc: "维持现状", run: () => "学校婉谢了校友的好意。" },
      ],
    },
    {
      id: "library_quiet", type: "campus", weight: 3, title: "图书馆座位紧张",
      desc: "期末临近，图书馆座位供不应求，学生反映强烈。",
      options: [
        { label: "开放更多自习室", desc: "花费 2 万元", run: (g) => { g.money -= 2; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "自习座位增加，学生安心复习。"; } },
        { label: "实行预约制", desc: "节省开支", run: () => "学校实行了座位预约制度。" },
      ],
    },
    {
      id: "donation_equipment", type: "money", weight: 4, title: "捐赠教学设备",
      desc: "一家科技公司愿向学校捐赠一批教学设备。",
      options: [
        { label: "接受并投入使用", desc: "改善教学", run: (g) => { g.money += 3; g._teachBoost = (g._teachBoost || 0) + 0.02; return "新设备投入使用，教学效率提升。"; } },
        { label: "婉拒", desc: "保持简单", run: () => "学校婉拒了捐赠。" },
      ],
    },
    {
      id: "uniform_donate", type: "money", weight: 3, title: "校服企业合作",
      desc: "校服企业提出赞助学校活动以换取宣传。",
      options: [
        { label: "接受赞助", desc: "获得资金", run: (g) => { g.money += 4; return "获得 4 万元赞助。"; } },
        { label: "拒绝商业化", desc: "保持校园纯粹", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); return "学校拒绝了商业赞助。"; } },
      ],
    },
    {
      id: "student_contest", type: "student", weight: 4, title: "学生竞赛报名",
      desc: "多名学生报名参加学科竞赛，需要学校组织培训。",
      options: [
        { label: "组织竞赛培训", desc: "花费 15 万元", run: (g) => { g.money -= 15; forAll((s) => { if (s.total > 500) s.sc[G.SUBJECTS[0]] = Math.min(G.SUBJECT_FULL[G.SUBJECTS[0]], s.sc[G.SUBJECTS[0]] + 2); }); return "竞赛培训有序开展，尖子生水平提升。"; } },
        { label: "学生自行准备", desc: "不额外投入", run: () => "学生自行准备竞赛。" },
      ],
    },
    {
      id: "insomnia", type: "student", weight: 4, title: "学生失眠",
      desc: "多名学生反映失眠，白天精神不佳。",
      options: [
        { label: "调整作息与心理辅导", desc: "关注学生", run: (g) => { forAll((s) => { s.needs.sleep = G.clamp(s.needs.sleep + 8, 0, 100); s.psych = G.clamp(s.psych + 2, 0, 100); }); return "学校调整了作息并安排辅导，学生睡眠改善。"; } },
        { label: "让学生自己调节", desc: "不干预", run: () => "失眠问题仍有存在。" },
      ],
    },
    {
      id: "bully_rumor", type: "student", weight: 3, title: "欺凌传言",
      desc: "有学生传言班级里存在欺凌，但尚未证实。",
      options: [
        { label: "及时调查", desc: "防患未然", run: (g) => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "学校及时调查，消除隐患。"; } },
        { label: "暂不处理", desc: "观望", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "传言逐渐扩大，部分学生不安。"; } },
      ],
    },
    {
      id: "late_study", type: "student", weight: 4, title: "晚自习延长",
      desc: "有家长要求延长晚自习时间以提升成绩。",
      options: [
        { label: "适度延长", desc: "增加学习时间", run: (g) => { forAll((s) => { s.stress = G.clamp(s.stress + 4, 0, 100); }); g._teachBoost = (g._teachBoost || 0) + 0.01; return "晚自习延长，学生压力有所上升。"; } },
        { label: "保持现有安排", desc: "关注健康", run: () => "学校维持原有作息。" },
      ],
    },
    {
      id: "material_short", type: "competition", weight: 3, title: "优质生源竞争",
      desc: "几所邻校联合宣传，试图吸引本县优质生源。",
      options: [
        { label: "提升口碑与宣传", desc: "花费 4 万元", run: (g) => { g.money -= 4; g._recruitBoost = (g._recruitBoost || 0) + 0.05; return "学校加大了宣传力度。"; } },
        { label: "静观其变", desc: "不跟风", run: () => "部分生源流向邻校。" },
      ],
    },
    {
      id: "school_bus", type: "competition", weight: 3, title: "校车服务",
      desc: "邻校开通了校车接送服务，家长很感兴趣。",
      options: [
        { label: "也开通校车", desc: "每月增加支出", run: (g) => { g._fiscalCut = (g._fiscalCut || 1) * 0.98; g._recruitBoost = (g._recruitBoost || 0) + 0.04; return "学校开通了校车，家长更加放心。"; } },
        { label: "暂不开通", desc: "节省开支", run: () => "学校暂未开通校车。" },
      ],
    },
    {
      id: "earthquake", type: "disaster", weight: 2, title: "突发地震",
      desc: "周边地区发生地震，学校有明显震感。",
      options: [
        { label: "组织疏散演练", desc: "保障安全", run: (g) => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学生有序疏散，无人受伤。"; } },
        { label: "停课一天", desc: "确保安全", run: () => "学校停课一天。" },
      ],
    },
    {
      id: "water_cut", type: "disaster", weight: 3, title: "停水",
      desc: "学校片区临时停水，影响正常教学。",
      options: [
        { label: "紧急调水", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "学校紧急调水，教学秩序正常。"; } },
        { label: "提前放学", desc: "学生回家", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "学生提前放学。"; } },
      ],
    },
    {
      id: "curriculum", type: "policy", weight: 3, title: "课程改革",
      desc: "教育部门推动课程改革，要求增加实践课程。",
      options: [
        { label: "积极响应", desc: "调整课程", run: (g) => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "实践课程开展顺利，学生兴趣浓厚。"; } },
        { label: "暂缓推进", desc: "保持现状", run: () => "课程改革暂缓推进。" },
      ],
    },
    {
      id: "teacher_training", type: "policy", weight: 3, title: "教师培训",
      desc: "上级要求全体教师参加新一轮培训。",
      options: [
        { label: "认真组织", desc: "花费 3 万元", run: (g) => { g.money -= 3; for (const t of g.teachers) t.quality = Math.min(97, t.quality + 1); return "教师通过培训提升了教学能力。"; } },
        { label: "形式化完成", desc: "节省开支", run: () => "培训流于形式。" },
      ],
    },
    {
      id: "school_rating", type: "policy", weight: 3, title: "学校评级",
      desc: "学校将参加新一轮办学水平评估。",
      options: [
        { label: "全力迎评", desc: "花费 8 万元", run: (g) => { g.money -= 8; g.reputation = G.clamp(g.reputation + 3, 0, 100); return "评估获得好评，学校评级提升。"; } },
        { label: "按日常准备", desc: "不额外投入", run: () => "评估结果一般。" },
      ],
    },
    {
      id: "parent_volunteer", type: "campus", weight: 3, title: "家长志愿者",
      desc: "一些家长希望参与学校活动，担任志愿者。",
      options: [
        { label: "欢迎参与", desc: "增进家校关系", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); return "家长志愿者积极参与，家校关系融洽。"; } },
        { label: "婉谢", desc: "保持秩序", run: () => "学校婉谢了家长的好意。" },
      ],
    },
    {
      id: "sports_meet_rain", type: "campus", weight: 3, title: "运动会遇雨",
      desc: "运动会当天突降大雨，比赛被迫中断。",
      options: [
        { label: "改期举行", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "运动会改期后顺利举行。"; } },
        { label: "取消部分项目", desc: "减少损失", run: () => "部分项目被取消，学生有些失望。" },
      ],
    },
    {
      id: "new_textbook", type: "policy", weight: 3, title: "教材更换",
      desc: "新学期教材将部分更换，需要重新采购。",
      options: [
        { label: "统一采购", desc: "花费 6 万元", run: (g) => { g.money -= 6; return "新教材按时发放到学生手中。"; } },
        { label: "沿用旧教材", desc: "节省开支", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "部分学生没有新教材，家长有些意见。"; } },
      ],
    },
    {
      id: "teacher_poach", type: "competition", weight: 3, title: "骨干教师被挖角",
      desc: "邻校开出高薪，试图挖走你校的骨干教师。",
      options: [
        { label: "加薪挽留", desc: "增加支出", run: (g) => { g.money -= 6; for (const t of g.teachers) t.morale = G.clamp(t.morale + 5, 0, 100); return "骨干教师留了下来，团队更有凝聚力。"; } },
        { label: "好聚好散", desc: "接受流失", run: (g) => { const t = g.teachers.slice().sort((a, b) => b.quality - a.quality)[0]; if (t) { if (t.role) G.assignLeader(t.role, null); g.teachers = g.teachers.filter(x => x.id !== t.id); } return "一名骨干教师离开了学校。"; } },
      ],
    },
    {
      id: "student_transfer_in", type: "student", weight: 3, title: "转学生入学",
      desc: "有学生希望转入你校就读。",
      options: [
        { label: "按流程接收", desc: "增加生源", run: (g) => { const s = G.createStudent(520, G.dateFromDay(g.time.day).y); s.grade = 1; g.students.push(s); G.assignClasses(); G.assignClassStaff(); return "一名转学生顺利入学。"; } },
        { label: "名额已满", desc: "婉拒", run: () => "学校婉拒了转学申请。" },
      ],
    },
    {
      id: "student_award2", type: "student", weight: 3, title: "学生获省级奖项",
      desc: "一名学生在省级比赛中获奖。",
      options: [
        { label: "全校宣传", desc: "提升声誉", run: (g) => { g.reputation = G.clamp(g.reputation + 2, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "获奖消息传开，学生备受鼓舞。"; } },
        { label: "内部表扬", desc: "低调", run: () => "学校内部表扬了该学生。" },
      ],
    },
    {
      id: "student_crisis2", type: "student", weight: 3, title: "学生情绪异常",
      desc: "班主任发现一名学生近期情绪异常低落。",
      options: [
        { label: "安排心理辅导", desc: "及时干预", run: (g) => { const pool = G.game.students.filter(s => s.status === "在读"); if (pool.length) { const s = G.pick(pool); s.psych = G.clamp(s.psych + 15, 0, 100); s.depressLock = false; } return "学生得到了及时的心理疏导。"; } },
        { label: "让班主任多留意", desc: "观察", run: () => "班主任开始密切关注该学生。" },
      ],
    },
    {
      id: "student_help", type: "student", weight: 3, title: "学生互助小组",
      desc: "学生自发组织了学习互助小组。",
      options: [
        { label: "支持并表彰", desc: "营造学习氛围", run: (g) => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); g._teachBoost = (g._teachBoost || 0) + 0.01; return "互助小组成效明显，学习氛围更浓。"; } },
        { label: "顺其自然", desc: "不干预", run: () => "互助小组自行开展活动。" },
      ],
    },
    {
      id: "school_open", type: "campus", weight: 3, title: "校园文化节",
      desc: "学生会提议举办校园文化节。",
      options: [
        { label: "拨款举办", desc: "花费 2 万元", run: (g) => { g.money -= 2; forAll((s) => { s.psych = G.clamp(s.psych + 3, 0, 100); }); return "文化节热闹非凡，学生十分开心。"; } },
        { label: "简化举办", desc: "节省开支", run: () => "文化节以班级为单位简单开展。" },
      ],
    },
    {
      id: "campus_repair", type: "campus", weight: 4, title: "校园维修",
      desc: "部分教室的桌椅和门窗需要维修。",
      options: [
        { label: "安排维修", desc: "花费 4 万元", run: (g) => { g.money -= 4; return "维修完成，教室焕然一新。"; } },
        { label: "暂缓维修", desc: "节省经费", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "维修被推迟。"; } },
      ],
    },
    {
      id: "library_donate2", type: "money", weight: 3, title: "图书捐赠",
      desc: "一位退休教师向学校捐赠了一批藏书。",
      options: [
        { label: "接受并设立专架", desc: "丰富馆藏", run: () => { addBuff("书香校园", 120, { psych: 1 }); return "捐赠的藏书被摆上了专架。"; } },
        { label: "简单收下", desc: "不宣传", run: () => "学校收下了这批书。" },
      ],
    },
    {
      id: "exam_schedule", type: "policy", weight: 3, title: "考试安排调整",
      desc: "教育局调整了统一考试的时间安排。",
      options: [
        { label: "及时调整教学计划", desc: "应对变化", run: () => "学校及时调整了复习进度。" },
        { label: "维持原计划", desc: "不调整", run: (g) => { forAll((s) => { s.stress = G.clamp(s.stress + 2, 0, 100); }); return "部分学生因安排变化感到紧张。"; } },
      ],
    },
    {
      id: "sports_competition", type: "competition", weight: 3, title: "体育比赛邀请",
      desc: "市里举办中学生运动会，邀请学校参加。",
      options: [
        { label: "积极备赛", desc: "花费 3 万元", run: (g) => { g.money -= 3; g.reputation = G.clamp(g.reputation + 2, 0, 100); return "运动员们在市运动会上取得好成绩。"; } },
        { label: "少量参赛", desc: "节省开支", run: () => "学校派出了少量学生参赛。" },
      ],
    },
    {
      id: "teacher_marry", type: "campus", weight: 3, title: "教师喜事",
      desc: "一位教师结婚，同事们商量如何庆祝。",
      options: [
        { label: "送上祝福与礼金", desc: "花费 1 万元", run: (g) => { g.money -= 1; for (const t of g.teachers) t.morale = G.clamp(t.morale + 3, 0, 100); return "教师感受到了集体的温暖。"; } },
        { label: "口头祝贺", desc: "简单处理", run: () => "同事们口头送上了祝福。" },
      ],
    },
    {
      id: "power_save", type: "money", weight: 3, title: "节能改造",
      desc: "学校计划进行照明节能改造。",
      options: [
        { label: "投入 10 万元改造", desc: "长期节省开支", run: (g) => { g.money -= 10; g._fiscalCut = (g._fiscalCut || 1) * 1.02; return "节能改造完成，电费支出下降。"; } },
        { label: "暂缓", desc: "不投入", run: () => "改造计划暂缓。" },
      ],
    },
    {
      id: "alumni_speech", type: "campus", weight: 3, title: "校友讲座",
      desc: "一位成功校友希望回校做励志讲座。",
      options: [
        { label: "组织全校听讲", desc: "激励学生", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); s.stress = G.clamp(s.stress - 2, 0, 100); }); return "校友的分享让学生深受鼓舞。"; } },
        { label: "安排小型座谈", desc: "范围有限", run: () => "学校安排了小范围的座谈。" },
      ],
    },
    {
      id: "food_price", type: "campus", weight: 3, title: "食堂菜品调整",
      desc: "食堂计划调整菜品结构，学生意见不一。",
      options: [
        { label: "征求学生意见", desc: "提升满意度", run: (g) => { forAll((s) => { s.needs.food = G.clamp(s.needs.food + 5, 0, 100); }); return "食堂根据意见调整了菜品，学生满意。"; } },
        { label: "按原计划调整", desc: "效率优先", run: () => "食堂按原计划调整了菜品。" },
      ],
    },
    {
      id: "typhoon2", type: "disaster", weight: 2, title: "台风来袭",
      desc: "气象台发布台风预警，学校需要提前防范。",
      options: [
        { label: "停课并加固设施", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "学校提前防范，未造成损失。"; } },
        { label: "正常上课", desc: "冒险", run: (g) => { if (Math.random() < 0.4) { g.money -= 5; forAll((s) => { s.health = G.clamp(s.health - 2, 0, 100); }); return "台风造成部分设施损坏。"; } return "侥幸没有造成损失。"; } },
      ],
    },
    {
      id: "cold_wave", type: "disaster", weight: 3, title: "寒潮",
      desc: "强冷空气来袭，气温骤降。",
      options: [
        { label: "提前供暖检查", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "教室温暖如春，学生安心学习。"; } },
        { label: "提醒多穿衣服", desc: "简单提醒", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 2, 0, 100); }); return "部分学生还是感冒了。"; } },
      ],
    },
    {
      id: "online_rumor", type: "competition", weight: 3, title: "网络谣言",
      desc: "网络出现关于学校的负面谣言。",
      options: [
        { label: "官方澄清", desc: "维护声誉", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); return "学校发布澄清，谣言逐渐平息。"; } },
        { label: "不予理睬", desc: "任其发展", run: (g) => { g.reputation = G.clamp(g.reputation - 2, 0, 100); return "谣言扩散，声誉受损。"; } },
      ],
    },
    {
      id: "new_major", type: "policy", weight: 3, title: "特色课程申报",
      desc: "学校可以申报一个特色课程项目。",
      options: [
        { label: "组织申报", desc: "花费 4 万元", run: (g) => { g.money -= 4; g.reputation = G.clamp(g.reputation + 2, 0, 100); return "特色课程申报成功，学校办学特色更鲜明。"; } },
        { label: "暂不申报", desc: "节省精力", run: () => "学校暂未申报特色课程。" },
      ],
    },
    {
      id: "sports_meet2", type: "campus", weight: 3, title: "校运会筹备",
      desc: "校运会临近，筹备工作需要经费和人力。",
      options: [
        { label: "充分筹备", desc: "花费 4 万元", run: (g) => { g.money -= 4; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "校运会筹备充分，赛事精彩。"; } },
        { label: "简办", desc: "节省开支", run: () => "校运会办得简单了些。" },
      ],
    },
    {
      id: "canteen_new", type: "campus", weight: 4, title: "食堂新窗口",
      desc: "食堂计划新开一个特色窗口，需要添置设备。",
      options: [
        { label: "拨款 5 万元支持", desc: "改善伙食", run: (g) => { g.money -= 5; forAll((s) => { s.needs.food = G.clamp(s.needs.food + 8, 0, 100); }); return "新窗口开张，学生就餐选择更多。"; } },
        { label: "暂不增设", desc: "节省开支", run: () => "新窗口计划被搁置。" },
      ],
    },
    {
      id: "dorm_repair", type: "campus", weight: 4, title: "宿舍维修",
      desc: "部分宿舍的水管和床铺需要维修。",
      options: [
        { label: "安排维修", desc: "花费 4 万元", run: (g) => { g.money -= 4; forAll((s) => { if (s.boarding) s.health = G.clamp(s.health + 2, 0, 100); }); return "宿舍维修完成，住宿生住得更舒心。"; } },
        { label: "暂缓维修", desc: "节省经费", run: (g) => { forAll((s) => { if (s.boarding) s.health = G.clamp(s.health - 2, 0, 100); }); return "维修推迟，部分住宿生有怨言。"; } },
      ],
    },
    {
      id: "class_meeting", type: "campus", weight: 3, title: "主题班会",
      desc: "各班准备开展一次主题班会，需要确定主题。",
      options: [
        { label: "开展心理健康主题", desc: "关注学生心理", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "班会让学生更愿意表达自己的情绪。"; } },
        { label: "开展学习主题", desc: "强调学习", run: () => { forAll((s) => { s.stress = G.clamp(s.stress + 2, 0, 100); }); return "班会强调了学习目标，学生压力有所上升。"; } },
      ],
    },
    {
      id: "volunteer", type: "campus", weight: 3, title: "志愿服务",
      desc: "社区邀请学校组织学生参加志愿服务。",
      options: [
        { label: "组织学生参加", desc: "提升声誉", run: (g) => { g.reputation = G.clamp(g.reputation + 1.5, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "志愿服务获得社区好评。"; } },
        { label: "婉拒", desc: "专注学习", run: () => "学校婉拒了邀请。" },
      ],
    },
    {
      id: "textbook_fee", type: "money", weight: 3, title: "教材费用上涨",
      desc: "出版社上调教材价格，学校需要增加采购预算。",
      options: [
        { label: "学校承担差额", desc: "增加支出", run: (g) => { g.money -= 3; return "学校承担了教材差价，家长没有额外负担。"; } },
        { label: "向学生收取差额", desc: "家长有意见", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "部分家长对额外收费表示不满。"; } },
      ],
    },
    {
      id: "donation_computer", type: "money", weight: 3, title: "捐赠电脑",
      desc: "一家企业愿向学校捐赠一批电脑。",
      options: [
        { label: "接受并建机房", desc: "改善条件", run: (g) => { g.money += 2; g._teachBoost = (g._teachBoost || 0) + 0.02; return "新机房投入使用，信息技术课条件改善。"; } },
        { label: "婉拒", desc: "保持简单", run: () => "学校婉拒了捐赠。" },
      ],
    },
    {
      id: "funding_cut", type: "money", weight: 3, title: "拨款收紧",
      desc: "县财政紧张，可能削减教育拨款。",
      options: [
        { label: "压缩开支", desc: "减少支出", run: (g) => { g._fiscalCut = (g._fiscalCut || 1) * 0.9; return "学校压缩开支应对拨款减少。"; } },
        { label: "积极争取", desc: "可能成功", run: (g) => { if (Math.random() < 0.5) { g.money += 10; return "学校争取到了追加拨款。"; } g._fiscalCut = (g._fiscalCut || 1) * 0.85; return "争取未果，拨款仍被削减。"; } },
      ],
    },
    {
      id: "student_leave", type: "student", weight: 4, title: "学生请假增多",
      desc: "近期请假学生明显增多，班主任有些担心。",
      options: [
        { label: "逐一了解原因", desc: "关心学生", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "学校了解了请假原因并给予帮助。"; } },
        { label: "严格审批请假", desc: "维持秩序", run: (g) => { forAll((s) => { s.stress = G.clamp(s.stress + 2, 0, 100); }); return "请假审批变严，部分学生不满。"; } },
      ],
    },
    {
      id: "study_group", type: "student", weight: 3, title: "学习小组",
      desc: "学生们自发组建了学习小组，希望学校提供场地。",
      options: [
        { label: "开放教室", desc: "支持学习", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); g._teachBoost = (g._teachBoost || 0) + 0.01; return "学习小组开展得有声有色。"; } },
        { label: "让学生自行安排", desc: "不干预", run: () => "学习小组自行组织活动。" },
      ],
    },
    {
      id: "career_talk", type: "student", weight: 3, title: "职业规划讲座",
      desc: "有家长希望能为学生开展职业规划讲座。",
      options: [
        { label: "邀请专家开讲", desc: "开阔视野", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); s.stress = G.clamp(s.stress - 2, 0, 100); }); return "讲座让学生对未来有了更多思考。"; } },
        { label: "暂不安排", desc: "时间紧张", run: () => "讲座暂未安排。" },
      ],
    },
    {
      id: "bully_reported", type: "student", weight: 3, title: "欺凌线索",
      desc: "有学生反映班级里可能存在的欺凌行为。",
      options: [
        { label: "认真调查", desc: "维护校风", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "调查及时，隐患被消除。"; } },
        { label: "先观察", desc: "避免误伤", run: () => "学校暂时保持观察。" },
      ],
    },
    {
      id: "rival_recruit", type: "competition", weight: 3, title: "邻校奖学金",
      desc: "邻校推出高额奖学金吸引优质生源。",
      options: [
        { label: "提升自身吸引力", desc: "花费 5 万元", run: (g) => { g.money -= 5; g.reputation = G.clamp(g.reputation + 1, 0, 100); g._recruitBoost = (g._recruitBoost || 0) + 0.05; return "学校以口碑和奖励吸引生源。"; } },
        { label: "静观其变", desc: "不跟风", run: () => "部分优质生源流向邻校。" },
      ],
    },
    {
      id: "teacher_contest", type: "competition", weight: 3, title: "教学比赛",
      desc: "市里举办教师教学能力比赛。",
      options: [
        { label: "选派教师参赛", desc: "花费 2 万元", run: (g) => { g.money -= 2; g.reputation = G.clamp(g.reputation + 1.5, 0, 100); return "参赛教师获得了好名次。"; } },
        { label: "不参赛", desc: "专注教学", run: () => "学校未派教师参赛。" },
      ],
    },
    {
      id: "snow", type: "disaster", weight: 3, title: "大雪封路",
      desc: "突降大雪，部分学生上下学受到影响。",
      options: [
        { label: "停课一天", desc: "保证安全", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校停课一天，师生平安。"; } },
        { label: "正常上课", desc: "坚持教学", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 2, 0, 100); }); return "部分学生因路滑受了点小伤。"; } },
      ],
    },
    {
      id: "heat_wave", type: "disaster", weight: 3, title: "高温天气",
      desc: "持续高温，教室闷热难耐。",
      options: [
        { label: "加装风扇/空调", desc: "花费 3 万元", run: (g) => { g.money -= 3; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "降温设备到位，学生舒服多了。"; } },
        { label: "多开窗通风", desc: "节省开支", run: () => { forAll((s) => { s.stress = G.clamp(s.stress + 1, 0, 100); }); return "闷热的教室让学生有些烦躁。"; } },
      ],
    },
    {
      id: "policy_labor", type: "policy", weight: 3, title: "劳动教育要求",
      desc: "上级要求加强劳动教育课程。",
      options: [
        { label: "开设劳动课", desc: "丰富课程", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "劳动课受到学生欢迎。"; } },
        { label: "形式开展", desc: "应付检查", run: () => "劳动教育流于形式。" },
      ],
    },
    {
      id: "policy_safety", type: "policy", weight: 3, title: "校园安全新规",
      desc: "教育局出台校园安全新规，要求学校落实。",
      options: [
        { label: "认真落实", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "安全新规全面落实，家长更放心。"; } },
        { label: "逐步推进", desc: "节省开支", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "新规落实缓慢，被上级提醒。"; } },
      ],
    },
    {
      id: "policy_teacher_eval", type: "policy", weight: 3, title: "教师考核",
      desc: "学校将开展年度教师考核。",
      options: [
        { label: "公平公开考核", desc: "激励教师", run: (g) => { for (const t of g.teachers) t.morale = G.clamp(t.morale + 2, 0, 100); return "考核公平公开，教师心服口服。"; } },
        { label: "简单走过场", desc: "避免矛盾", run: () => "考核流于形式。" },
      ],
    },
    {
      id: "alumni_fund", type: "money", weight: 3, title: "校友基金",
      desc: "校友会希望设立专项基金支持学校发展。",
      options: [
        { label: "接受并管理", desc: "获得长期资金", run: (g) => { g.money += 12; return "校友基金到账，学校发展更有底气。"; } },
        { label: "婉拒", desc: "保持独立", run: () => "学校婉拒了基金。" },
      ],
    },
    {
      id: "weather_rain", type: "campus", weight: 4, title: "连续阴雨",
      desc: "连续多日阴雨，学生情绪受到影响。",
      options: [
        { label: "开放室内活动", desc: "改善心情", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "学校开放了室内活动场地，学生心情好转。"; } },
        { label: "照常教学", desc: "不干预", run: () => "阴雨天气让部分学生有些低落。" },
      ],
    },
    {
      id: "heat_alert", type: "campus", weight: 3, title: "高温预警",
      desc: "气象台发布高温预警，教室闷热。",
      options: [
        { label: "开放空调/调整作息", desc: "花费 2 万元", run: (g) => { g.money -= 2; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校调整了作息并开放降温设备。"; } },
        { label: "提醒多喝水", desc: "不额外投入", run: () => "学生自己想办法解暑。" },
      ],
    },
    {
      id: "cold_front", type: "campus", weight: 3, title: "寒潮来袭",
      desc: "强冷空气来袭，气温骤降。",
      options: [
        { label: "检查供暖", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "供暖正常，学生没有受冻。"; } },
        { label: "提醒添衣", desc: "简单处理", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 2, 0, 100); }); return "部分学生还是感冒了。"; } },
      ],
    },
    {
      id: "snow_day", type: "campus", weight: 3, title: "下雪了",
      desc: "校园被白雪覆盖，学生兴奋不已。",
      options: [
        { label: "组织堆雪人比赛", desc: "活跃气氛", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "学生们玩得很开心。"; } },
        { label: "提醒注意安全", desc: "正常上课", run: () => "学校提醒学生注意防滑。" },
      ],
    },
    {
      id: "teacher_promotion", type: "campus", weight: 3, title: "教师晋升",
      desc: "几位教师通过职称评审。",
      options: [
        { label: "全校通报表扬", desc: "提升士气", run: (g) => { for (const t of g.teachers) t.morale = G.clamp(t.morale + 3, 0, 100); return "教师晋升激励了团队。"; } },
        { label: "内部通知", desc: "低调", run: () => "学校内部通知了晋升结果。" },
      ],
    },
    {
      id: "student_art", type: "student", weight: 3, title: "学生画展",
      desc: "美术社团希望举办一次校园画展。",
      options: [
        { label: "提供场地与经费", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "画展吸引了众多师生参观。"; } },
        { label: "让学生自行组织", desc: "不投入", run: () => "画展规模有限。" },
      ],
    },
    {
      id: "student_debate", type: "student", weight: 3, title: "辩论赛",
      desc: "学生希望举办一场校级辩论赛。",
      options: [
        { label: "支持举办", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); g._teachBoost = (g._teachBoost || 0) + 0.01; return "辩论赛精彩纷呈，学生收获很大。"; } },
        { label: "暂缓", desc: "专注学习", run: () => "辩论赛计划被搁置。" },
      ],
    },
    {
      id: "student_help2", type: "student", weight: 3, title: "学生互助",
      desc: "高年级学生主动为低年级补课。",
      options: [
        { label: "支持并表彰", desc: "营造氛围", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "互助学习蔚然成风。"; } },
        { label: "顺其自然", desc: "不干预", run: () => "互助活动自行开展。" },
      ],
    },
    {
      id: "student_tired", type: "student", weight: 4, title: "学生疲劳",
      desc: "近期多名学生出现疲劳、注意力不集中。",
      options: [
        { label: "调整作业量", desc: "减负", run: () => { forAll((s) => { s.stress = G.clamp(s.stress - 5, 0, 100); s.needs.rest = G.clamp(s.needs.rest + 5, 0, 100); }); return "学校减少了作业量，学生状态好转。"; } },
        { label: "鼓励坚持", desc: "保持强度", run: () => { forAll((s) => { s.stress = G.clamp(s.stress + 2, 0, 100); }); return "学生压力有所上升。"; } },
      ],
    },
    {
      id: "rival_ad", type: "competition", weight: 3, title: "邻校广告",
      desc: "邻校在本地投放了大量招生广告。",
      options: [
        { label: "加大宣传", desc: "花费 4 万元", run: (g) => { g.money -= 4; g._recruitBoost = (g._recruitBoost || 0) + 0.05; return "学校加大了招生宣传。"; } },
        { label: "依靠口碑", desc: "不跟风", run: () => "学校坚持靠质量说话。" },
      ],
    },
    {
      id: "rival_award", type: "competition", weight: 3, title: "邻校获奖",
      desc: "邻校在市级评比中获得表彰。",
      options: [
        { label: "奋起直追", desc: "激励教师", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.015; return "学校化压力为动力，加强了教学管理。"; } },
        { label: "保持节奏", desc: "不比较", run: () => "学校按自己的节奏发展。" },
      ],
    },
    {
      id: "flood", type: "disaster", weight: 2, title: "暴雨内涝",
      desc: "突降暴雨，校园部分区域积水。",
      options: [
        { label: "组织排水", desc: "花费 3 万元", run: (g) => { g.money -= 3; return "学校及时排水，未造成更大损失。"; } },
        { label: "停课一天", desc: "保障安全", run: () => "学校停课一天。" },
      ],
    },
    {
      id: "power_fail2", type: "disaster", weight: 3, title: "线路故障",
      desc: "学校供电线路出现故障。",
      options: [
        { label: "紧急维修", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "线路很快修好。"; } },
        { label: "等待供电局", desc: "暂时停电", run: () => "学校短暂停电，教学受到影响。" },
      ],
    },
    {
      id: "policy_sport", type: "policy", weight: 3, title: "体育达标要求",
      desc: "上级要求加强学生体质健康测试。",
      options: [
        { label: "认真组织训练", desc: "提升体质", run: () => { forAll((s) => { s.health = G.clamp(s.health + 2, 0, 100); }); return "学生体质测试成绩提升。"; } },
        { label: "临时突击", desc: "应付检查", run: () => "测试成绩一般。" },
      ],
    },
    {
      id: "policy_art", type: "policy", weight: 3, title: "美育要求",
      desc: "上级要求学校加强美育课程。",
      options: [
        { label: "开设美育课程", desc: "丰富课程", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "美育课程受到学生欢迎。"; } },
        { label: "形式开展", desc: "应付检查", run: () => "美育课程流于形式。" },
      ],
    },
    {
      id: "policy_lunch", type: "policy", weight: 3, title: "营养午餐要求",
      desc: "上级要求改善学生午餐营养。",
      options: [
        { label: "升级食堂菜品", desc: "花费 3 万元", run: (g) => { g.money -= 3; forAll((s) => { s.needs.food = G.clamp(s.needs.food + 6, 0, 100); }); return "午餐营养改善，学生更健康。"; } },
        { label: "维持现状", desc: "节省开支", run: () => "午餐维持原样。" },
      ],
    },
    {
      id: "alumni_visit2", type: "money", weight: 3, title: "校友返校",
      desc: "多位校友返校聚会，愿为学校捐款。",
      options: [
        { label: "组织座谈并募集", desc: "获得资金", run: (g) => { const amt = 10 + Math.round(g.reputation * 0.25); g.money += amt; return `校友捐赠 ${amt} 万元。`; } },
        { label: "简单接待", desc: "低调", run: () => "学校简单接待了校友。" },
      ],
    },
    {
      id: "grant", type: "money", weight: 3, title: "专项资金",
      desc: "上级下拨一笔专项建设资金。",
      options: [
        { label: "用于设施建设", desc: "获得资金", run: (g) => { g.money += 15; return "专项资金到账，学校建设更有底气。"; } },
        { label: "存入备用", desc: "稳妥", run: (g) => { g.money += 10; return "资金已入账备用。"; } },
      ],
    },
    {
      id: "sponsor_event", type: "money", weight: 3, title: "企业赞助活动",
      desc: "一家企业愿赞助学校活动，需在活动中署名。",
      options: [
        { label: "接受赞助", desc: "获得资金", run: (g) => { g.money += 5; return "活动获得赞助，顺利举办。"; } },
        { label: "拒绝商业化", desc: "保持纯粹", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); return "学校拒绝了商业赞助。"; } },
      ],
    },
    {
      id: "short_day", type: "campus", weight: 3, title: "昼短夜长",
      desc: "冬季日照时间很短，学生一早出门天还没亮。",
      options: [
        { label: "调整作息晚些到校", desc: "保障睡眠", run: () => { forAll((s) => { s.needs.sleep = G.clamp(s.needs.sleep + 5, 0, 100); }); return "学校调整了到校时间，学生睡得更足。"; } },
        { label: "维持原作息", desc: "不调整", run: () => { forAll((s) => { s.psych = G.clamp(s.psych - 1, 0, 100); }); return "学生天不亮就要出门，有些疲惫。"; } },
      ],
    },
    {
      id: "weather_stop", type: "campus", weight: 3, title: "恶劣天气停课",
      desc: "气象台发布预警，学校需要决定是否停课。",
      options: [
        { label: "停课避险", desc: "保障安全", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校停课避险，师生平安。"; } },
        { label: "正常上课", desc: "坚持教学", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 2, 0, 100); }); return "部分学生路上受了点影响。"; } },
      ],
    },
    {
      id: "cold_snap", type: "campus", weight: 3, title: "寒潮预警",
      desc: "气温骤降，学校需要做好防寒准备。",
      options: [
        { label: "检查供暖与门窗", desc: "花费 2 万元", run: (g) => { g.money -= 2; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "供暖充足，学生安心上课。"; } },
        { label: "提醒添衣", desc: "简单处理", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 2, 0, 100); }); return "仍有学生冻感冒了。"; } },
      ],
    },
    {
      id: "student_morning", type: "student", weight: 3, title: "早到学生",
      desc: "有学生天没亮就到校自习。",
      options: [
        { label: "鼓励但提醒休息", desc: "关注健康", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); s.needs.sleep = G.clamp(s.needs.sleep - 2, 0, 100); }); return "学生学习热情高，但学校提醒注意休息。"; } },
        { label: "表扬其勤奋", desc: "树立榜样", run: () => { forAll((s) => { s.stress = G.clamp(s.stress + 1, 0, 100); }); return "榜样带动了学习氛围，但压力略增。"; } },
      ],
    },
    {
      id: "student_sun", type: "student", weight: 3, title: "难得的好天气",
      desc: "连续阴雨后迎来晴天，学生心情明显变好。",
      options: [
        { label: "组织课间户外活动", desc: "放松心情", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); s.health = G.clamp(s.health + 1, 0, 100); }); return "户外活动让学生精神焕发。"; } },
        { label: "照常上课", desc: "不额外安排", run: () => "学生自己趁着课间晒了晒太阳。" },
      ],
    },
    {
      id: "student_rain", type: "student", weight: 3, title: "雨天情绪",
      desc: "连日阴雨让部分学生情绪低落。",
      options: [
        { label: "开展室内活动", desc: "调节情绪", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "室内活动让学生心情好转。"; } },
        { label: "顺其自然", desc: "不干预", run: () => { forAll((s) => { s.psych = G.clamp(s.psych - 1, 0, 100); }); return "阴雨天气让部分学生有些低落。"; } },
      ],
    },
    {
      id: "student_clothes", type: "student", weight: 3, title: "校服换季",
      desc: "天气转凉，学校需要提醒学生换季校服。",
      options: [
        { label: "统一通知换季", desc: "规范着装", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学生换上了合适的校服。"; } },
        { label: "让学生自行决定", desc: "灵活处理", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 1, 0, 100); }); return "部分学生穿少了有点着凉。"; } },
      ],
    },
    {
      id: "student_typhoon", type: "student", weight: 3, title: "台风影响",
      desc: "沿海地区受台风影响，部分学生家中受灾。",
      options: [
        { label: "组织关心帮扶", desc: "花费 2 万元", run: (g) => { g.money -= 2; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "学校为受灾学生提供了帮助。"; } },
        { label: "正常上课", desc: "不额外安排", run: () => "部分学生因家中受灾有些分心。" },
      ],
    },
    {
      id: "rival_weather", type: "competition", weight: 3, title: "邻校应对天气",
      desc: "邻校因极端天气停课，家长讨论纷纷。",
      options: [
        { label: "做好本校应对", desc: "稳妥", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校应对得当，家长认可。"; } },
        { label: "照常上课", desc: "坚持教学", run: () => "部分家长有些担忧。" },
      ],
    },
    {
      id: "rival_open", type: "competition", weight: 3, title: "邻校开放日",
      desc: "邻校举办开放日吸引生源。",
      options: [
        { label: "筹备本校开放日", desc: "花费 4 万元", run: (g) => { g.money -= 4; g._recruitBoost = (g._recruitBoost || 0) + 0.05; return "本校开放日同样吸引了不少家长。"; } },
        { label: "专注教学", desc: "不跟风", run: () => "学校专注提升教学质量。" },
      ],
    },
    {
      id: "flood2", type: "disaster", weight: 2, title: "洪水预警",
      desc: "持续降雨导致河流水位上涨。",
      options: [
        { label: "提前转移物资", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "学校提前转移了重要物资，未受损失。"; } },
        { label: "观望", desc: "暂不行动", run: (g) => { if (Math.random() < 0.4) g.money -= 5; return "部分设施受到轻微影响。"; } },
      ],
    },
    {
      id: "storm2", type: "disaster", weight: 3, title: "大风天气",
      desc: "大风刮倒了校园里的几棵树。",
      options: [
        { label: "清理并加固", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "倒伏的树木被清理，隐患消除。"; } },
        { label: "暂时围起", desc: "简单处理", run: () => "倒伏树木被临时围起。" },
      ],
    },
    {
      id: "policy_weather", type: "policy", weight: 3, title: "极端天气应急演练",
      desc: "上级要求学校完善极端天气应急预案。",
      options: [
        { label: "认真完善", desc: "花费 1 万元", run: (g) => { g.money -= 1; return "应急预案完善，应对能力提升。"; } },
        { label: "简单更新", desc: "应付检查", run: () => "应急预案仅作了简单更新。" },
      ],
    },
    {
      id: "policy_health", type: "policy", weight: 3, title: "冬季健康要求",
      desc: "上级要求学校加强冬季传染病防控。",
      options: [
        { label: "加强消杀与通风", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "冬季传染病得到有效防控。"; } },
        { label: "常规提醒", desc: "简单处理", run: () => "部分学生出现了感冒。" },
      ],
    },
    {
      id: "policy_sport2", type: "policy", weight: 3, title: "冬季长跑",
      desc: "上级要求开展冬季长跑活动。",
      options: [
        { label: "组织长跑", desc: "提升体质", run: () => { forAll((s) => { s.health = G.clamp(s.health + 2, 0, 100); s.stress = G.clamp(s.stress - 1, 0, 100); }); return "冬季长跑让学生体质增强。"; } },
        { label: "形式开展", desc: "应付检查", run: () => "长跑活动流于形式。" },
      ],
    },
    {
      id: "money_heating", type: "money", weight: 3, title: "取暖费用",
      desc: "冬季取暖费用上涨，学校需要增加预算。",
      options: [
        { label: "保障供暖", desc: "增加支出", run: (g) => { g.money -= 3; forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校保障了供暖，学生没有受冻。"; } },
        { label: "适当节省", desc: "降低开支", run: (g) => { forAll((s) => { s.health = G.clamp(s.health - 1, 0, 100); }); return "教室有些冷，部分学生不太适应。"; } },
      ],
    },
    {
      id: "money_uniform", type: "money", weight: 3, title: "校服采购",
      desc: "校服供应商提出调整价格。",
      options: [
        { label: "按新价采购", desc: "增加成本", run: (g) => { g.money -= 2; return "校服按新价格采购。"; } },
        { label: "更换供应商", desc: "维持原价", run: (g) => { g.reputation = G.clamp(g.reputation - 1, 0, 100); return "更换供应商后质量略有下降。"; } },
      ],
    },
    {
      id: "alumni_winter", type: "money", weight: 3, title: "校友捐赠冬衣",
      desc: "校友愿为学校捐赠一批过冬衣物。",
      options: [
        { label: "接受并发放", desc: "关怀学生", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); s.psych = G.clamp(s.psych + 1, 0, 100); }); return "过冬衣物发放到学生手中。"; } },
        { label: "婉谢", desc: "保持独立", run: () => "学校婉谢了捐赠。" },
      ],
    },
    {
      id: "campus_tree", type: "campus", weight: 3, title: "校园绿化",
      desc: "学校计划在校园里补种一些树木。",
      options: [
        { label: "组织植树", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "校园更加绿意盎然。"; } },
        { label: "暂不安排", desc: "节省开支", run: () => "绿化计划暂缓。" },
      ],
    },
    {
      id: "campus_night", type: "campus", weight: 3, title: "夜间巡查",
      desc: "有家长反映学校夜间巡查不足。",
      options: [
        { label: "加强夜间巡查", desc: "增加人手", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "夜间巡查加强了，家长更放心。"; } },
        { label: "维持现状", desc: "不调整", run: () => "巡查维持原样。" },
      ],
    },
    {
      id: "class_wall", type: "campus", weight: 3, title: "班级文化墙",
      desc: "各班准备布置班级文化墙。",
      options: [
        { label: "提供材料与经费", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "文化墙评比精彩纷呈。"; } },
        { label: "学生自行设计", desc: "不投入", run: () => "学生自己动手布置了文化墙。" },
      ],
    },
    {
      id: "sports_train", type: "campus", weight: 3, title: "运动队训练",
      desc: "校运动队希望增加训练时间。",
      options: [
        { label: "支持训练", desc: "提升成绩", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "运动队训练有序开展。"; } },
        { label: "以学业为先", desc: "限制训练", run: () => "训练时间被压缩。" },
      ],
    },
    {
      id: "library_new", type: "campus", weight: 3, title: "图书馆新书上架",
      desc: "图书馆新到一批书籍，需要整理上架。",
      options: [
        { label: "组织志愿者整理", desc: "提升效率", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "新书很快上架，学生借阅踊跃。"; } },
        { label: "由馆员慢慢整理", desc: "不额外安排", run: () => "新书上架进度较慢。" },
      ],
    },
    {
      id: "student_poem", type: "student", weight: 3, title: "诗歌朗诵会",
      desc: "语文组计划举办诗歌朗诵会。",
      options: [
        { label: "全力支持", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "朗诵会气氛热烈。"; } },
        { label: "简单举办", desc: "节省开支", run: () => "朗诵会以班级形式简单开展。" },
      ],
    },
    {
      id: "student_science", type: "student", weight: 3, title: "科技小制作",
      desc: "学生自发组织科技小制作展览。",
      options: [
        { label: "提供场地与材料", desc: "花费 1 万元", run: (g) => { g.money -= 1; g._teachBoost = (g._teachBoost || 0) + 0.01; return "科技展激发了学生的兴趣。"; } },
        { label: "让学生自行开展", desc: "不投入", run: () => "展览规模有限。" },
      ],
    },
    {
      id: "student_volunteer", type: "student", weight: 3, title: "校内志愿岗",
      desc: "学生希望设立校内志愿岗位。",
      options: [
        { label: "设立志愿岗", desc: "培养责任感", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "志愿岗位受到学生欢迎。"; } },
        { label: "暂不设立", desc: "维持现状", run: () => "志愿岗计划暂缓。" },
      ],
    },
    {
      id: "student_sleep", type: "student", weight: 3, title: "学生早睡倡议",
      desc: "学生会发起早睡倡议。",
      options: [
        { label: "支持倡议", desc: "保障睡眠", run: () => { forAll((s) => { s.needs.sleep = G.clamp(s.needs.sleep + 6, 0, 100); }); return "学生作息更规律了。"; } },
        { label: "不干预", desc: "顺其自然", run: () => "倡议效果有限。" },
      ],
    },
    {
      id: "rival_scholarship", type: "competition", weight: 3, title: "邻校奖学金",
      desc: "邻校推出高额奖学金吸引尖子生。",
      options: [
        { label: "设立本校奖励", desc: "花费 5 万元", run: (g) => { g.money -= 5; g._recruitBoost = (g._recruitBoost || 0) + 0.05; return "本校奖励吸引了不少生源。"; } },
        { label: "靠教学口碑", desc: "不跟风", run: () => "部分尖子生流向邻校。" },
      ],
    },
    {
      id: "rival_ranking", type: "competition", weight: 3, title: "联考排名",
      desc: "区域联考排名公布，邻校表现突出。",
      options: [
        { label: "分析差距改进", desc: "提升教学", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.02; return "学校针对薄弱环节加强了教学。"; } },
        { label: "保持节奏", desc: "不比较", run: () => "学校按自身节奏发展。" },
      ],
    },
    {
      id: "earthquake2", type: "disaster", weight: 2, title: "余震",
      desc: "周边地区发生余震，学校有轻微震感。",
      options: [
        { label: "组织疏散", desc: "保障安全", run: () => "学生有序疏散，无人受伤。" },
        { label: "继续上课", desc: "不中断教学", run: () => { forAll((s) => { s.psych = G.clamp(s.psych - 2, 0, 100); }); return "部分学生因震感有些不安。"; } },
      ],
    },
    {
      id: "fog_day", type: "disaster", weight: 3, title: "大雾",
      desc: "清晨大雾弥漫，能见度很低。",
      options: [
        { label: "推迟上学时间", desc: "保障安全", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校推迟了到校时间，学生安全到校。"; } },
        { label: "正常上课", desc: "维持秩序", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 2, 0, 100); }); return "部分学生路上受了些影响。"; } },
      ],
    },
    {
      id: "policy_reading", type: "policy", weight: 3, title: "阅读工程",
      desc: "上级要求开展校园阅读工程。",
      options: [
        { label: "认真开展", desc: "花费 2 万元", run: (g) => { g.money -= 2; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "阅读工程让校园书香更浓。"; } },
        { label: "形式开展", desc: "应付检查", run: () => "阅读活动流于形式。" },
      ],
    },
    {
      id: "policy_lab", type: "policy", weight: 3, title: "实验教学要求",
      desc: "上级要求加强实验教学。",
      options: [
        { label: "完善实验设备", desc: "花费 4 万元", run: (g) => { g.money -= 4; g._teachBoost = (g._teachBoost || 0) + 0.02; return "实验教学条件明显改善。"; } },
        { label: "现有设备凑合", desc: "节省开支", run: () => "实验教学条件有限。" },
      ],
    },
    {
      id: "policy_mental", type: "policy", weight: 3, title: "心理健康要求",
      desc: "上级要求学校配备专职心理教师。",
      options: [
        { label: "配备专职教师", desc: "增加支出", run: (g) => { g.money -= 3; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "专职心理教师到岗，学生心理关注更到位。"; } },
        { label: "由班主任兼顾", desc: "节省开支", run: () => "心理工作主要由班主任承担。" },
      ],
    },
    {
      id: "money_repair2", type: "money", weight: 3, title: "设备维修",
      desc: "实验室部分设备损坏，需要维修。",
      options: [
        { label: "安排维修", desc: "花费 3 万元", run: (g) => { g.money -= 3; g._teachBoost = (g._teachBoost || 0) + 0.01; return "设备维修完成，实验课恢复正常。"; } },
        { label: "暂缓维修", desc: "节省经费", run: () => "部分实验课受到影响。" },
      ],
    },
    {
      id: "money_water", type: "money", weight: 3, title: "水电费上涨",
      desc: "学校水电费上涨，需要增加预算。",
      options: [
        { label: "节约用电", desc: "控制开支", run: (g) => { g._fiscalCut = (g._fiscalCut || 1) * 0.99; return "学校加强了用电管理。"; } },
        { label: "申请补贴", desc: "可能成功", run: (g) => { if (Math.random() < 0.5) { g.money += 4; return "学校申请到了水电补贴。"; } return "申请未获批准。"; } },
      ],
    },
    {
      id: "alumni_book", type: "money", weight: 3, title: "校友捐书",
      desc: "校友向学校捐赠一批图书。",
      options: [
        { label: "接受并上架", desc: "丰富馆藏", run: () => { addBuff("书香校园", 120, { psych: 1 }); return "校友捐赠的图书上架了。"; } },
        { label: "简单收下", desc: "不宣传", run: () => "学校收下了这批书。" },
      ],
    },
    {
      id: "campus_clean", type: "campus", weight: 3, title: "校园大扫除",
      desc: "学校计划组织一次全校大扫除。",
      options: [
        { label: "认真组织", desc: "美化环境", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); s.health = G.clamp(s.health + 1, 0, 100); }); return "校园焕然一新。"; } },
        { label: "简单打扫", desc: "节省时间", run: () => "各班简单打扫了教室。" },
      ],
    },
    {
      id: "campus_safety2", type: "campus", weight: 3, title: "安全演练",
      desc: "学校将组织一次消防疏散演练。",
      options: [
        { label: "认真组织", desc: "提升安全", run: () => "演练秩序井然。" },
        { label: "简单进行", desc: "节省时间", run: () => "演练效果一般。" },
      ],
    },
    {
      id: "book_corner", type: "campus", weight: 3, title: "班级图书角",
      desc: "各班希望设立班级图书角。",
      options: [
        { label: "提供图书与书架", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "图书角建立，学生阅读兴趣浓厚。"; } },
        { label: "学生自发捐书", desc: "不投入", run: () => "学生自发捐书，图书角初具规模。" },
      ],
    },
    {
      id: "traffic_guard", type: "campus", weight: 3, title: "校门口护学岗",
      desc: "上下学时段校门口交通拥堵，家长希望增设护学岗。",
      options: [
        { label: "安排教师护学", desc: "增加工作量", run: () => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "护学岗保障了学生安全。"; } },
        { label: "让家长志愿者参与", desc: "家校合作", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); return "家长志愿者参与护学，效果良好。"; } },
      ],
    },
    {
      id: "duty_week", type: "campus", weight: 3, title: "学生值周",
      desc: "学校将安排学生值周，轮流参与校园管理。",
      options: [
        { label: "认真组织值周", desc: "培养责任感", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "值周学生认真负责，校园秩序更好。"; } },
        { label: "由教师代劳", desc: "节省时间", run: () => "值周由教师承担，学生参与度不高。" },
      ],
    },
    {
      id: "teacher_visit", type: "campus", weight: 3, title: "教师家访",
      desc: "班主任计划开展家访，了解学生家庭情况。",
      options: [
        { label: "支持家访", desc: "加强家校联系", run: (g) => { g.reputation = G.clamp(g.reputation + 1, 0, 100); forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "家访拉近了家校距离。"; } },
        { label: "改为电话沟通", desc: "节省时间", run: () => "班主任通过电话与家长沟通。" },
      ],
    },
    {
      id: "open_parent", type: "campus", weight: 3, title: "家长开放日",
      desc: "学校计划举办家长开放日。",
      options: [
        { label: "精心筹备", desc: "花费 2 万元", run: (g) => { g.money -= 2; g.reputation = G.clamp(g.reputation + 2, 0, 100); return "开放日获得家长好评。"; } },
        { label: "简单开放", desc: "节省开支", run: () => "开放日规模一般。" },
      ],
    },
    {
      id: "radio_article", type: "campus", weight: 3, title: "广播站征稿",
      desc: "广播站向全校征集稿件。",
      options: [
        { label: "鼓励投稿并评选", desc: "丰富内容", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "学生投稿踊跃，广播内容更丰富。"; } },
        { label: "由广播站自行准备", desc: "简单处理", run: () => "广播站自己准备了稿件。" },
      ],
    },
    {
      id: "club_recruit2", type: "campus", weight: 3, title: "社团招新",
      desc: "新学期社团开始招新。",
      options: [
        { label: "支持招新", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "社团招新热闹，学生参与积极。"; } },
        { label: "限额招新", desc: "控制规模", run: () => "社团限额招新，部分学生遗憾落选。" },
      ],
    },
    {
      id: "study_share", type: "student", weight: 3, title: "学习经验交流",
      desc: "高年级学生愿分享学习经验。",
      options: [
        { label: "组织交流会", desc: "提升学习氛围", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.01; return "经验交流会让学生受益匪浅。"; } },
        { label: "暂不组织", desc: "节省时间", run: () => "交流会未组织。" },
      ],
    },
    {
      id: "joint_invite", type: "competition", weight: 3, title: "校际联考邀请",
      desc: "邻校邀请参加校际联考。",
      options: [
        { label: "参加联考", desc: "检验水平", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.01; return "联考让学生看到差距，学习更努力。"; } },
        { label: "婉拒", desc: "专注本校", run: () => "学校婉拒了邀请。" },
      ],
    },
    {
      id: "rival_rank2", type: "competition", weight: 3, title: "邻校排名提升",
      desc: "邻校在联考中排名明显提升。",
      options: [
        { label: "分析并改进", desc: "提升教学", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.015; return "学校针对薄弱环节加强了教学。"; } },
        { label: "保持节奏", desc: "不比较", run: () => "学校按自身节奏发展。" },
      ],
    },
    {
      id: "rain_alert2", type: "disaster", weight: 3, title: "暴雨预警",
      desc: "气象台发布暴雨预警。",
      options: [
        { label: "停课避险", desc: "保障安全", run: () => "学校停课一天，师生平安。" },
        { label: "正常上课", desc: "坚持教学", run: () => { forAll((s) => { if (Math.random() < 0.1) s.health = G.clamp(s.health - 2, 0, 100); }); return "部分学生路上受了影响。"; } },
      ],
    },
    {
      id: "haze_day", type: "disaster", weight: 3, title: "雾霾天气",
      desc: "空气质量指数偏高，学生户外活动受限。",
      options: [
        { label: "暂停户外活动", desc: "保障健康", run: (g) => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "学校暂停了户外活动，减少雾霾影响。"; } },
        { label: "照常活动", desc: "维持安排", run: () => { forAll((s) => { if (Math.random() < 0.15) s.health = G.clamp(s.health - 2, 0, 100); }); return "部分学生出现不适。"; } },
      ],
    },
    {
      id: "edu_inspect", type: "policy", weight: 3, title: "教育局视导",
      desc: "教育局将来校进行教学视导。",
      options: [
        { label: "认真准备", desc: "花费 3 万元", run: (g) => { g.money -= 3; g.reputation = G.clamp(g.reputation + 2, 0, 100); return "视导获得好评。"; } },
        { label: "按日常迎接", desc: "不额外投入", run: () => "视导顺利完成。" },
      ],
    },
    {
      id: "curriculum_pilot", type: "policy", weight: 3, title: "课程改革试点",
      desc: "学校有机会申报课程改革试点。",
      options: [
        { label: "积极申报", desc: "花费 4 万元", run: (g) => { g.money -= 4; g.reputation = G.clamp(g.reputation + 2, 0, 100); return "学校成为课程改革试点。"; } },
        { label: "暂不申报", desc: "节省精力", run: () => "学校未申报试点。" },
      ],
    },
    {
      id: "teachers_day", type: "campus", weight: 3, title: "教师节",
      desc: "教师节将至，学生准备了祝福。",
      options: [
        { label: "组织庆祝活动", desc: "花费 1 万元", run: (g) => { g.money -= 1; for (const t of g.teachers) t.morale = G.clamp(t.morale + 4, 0, 100); return "教师节活动温馨感人。"; } },
        { label: "简单祝福", desc: "节省开支", run: () => "学生送上了简单的祝福。" },
      ],
    },
    {
      id: "anniversary", type: "campus", weight: 3, title: "校庆筹备",
      desc: "学校将迎来校庆。",
      options: [
        { label: "举办校庆活动", desc: "花费 5 万元", run: (g) => { g.money -= 5; g.reputation = G.clamp(g.reputation + 3, 0, 100); return "校庆办得隆重，校友纷纷返校。"; } },
        { label: "简朴庆祝", desc: "节省开支", run: () => "学校简朴地庆祝了校庆。" },
      ],
    },
    {
      id: "alumni_equip", type: "money", weight: 3, title: "校友捐赠设备",
      desc: "校友捐赠了一批教学设备。",
      options: [
        { label: "接受并投入使用", desc: "改善教学", run: (g) => { g.money += 2; g._teachBoost = (g._teachBoost || 0) + 0.02; return "新设备投入使用，教学条件改善。"; } },
        { label: "暂时存放", desc: "不投入", run: () => "设备暂时存放在仓库。" },
      ],
    },
    {
      id: "utility_repair", type: "money", weight: 3, title: "水电维修",
      desc: "学校部分水电设施老化，需要维修。",
      options: [
        { label: "安排维修", desc: "花费 2 万元", run: (g) => { g.money -= 2; return "水电设施维修完成。"; } },
        { label: "暂缓维修", desc: "节省经费", run: () => "维修被推迟。" },
      ],
    },
    {
      id: "commendation", type: "campus", weight: 3, title: "表彰大会",
      desc: "学校计划召开期末表彰大会。",
      options: [
        { label: "隆重表彰", desc: "花费 1 万元", run: (g) => { g.money -= 1; forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); return "表彰大会激励了全体学生。"; } },
        { label: "简单表彰", desc: "节省开支", run: () => "学校简单表彰了优秀学生。" },
      ],
    },
    {
      id: "psy_lecture", type: "student", weight: 3, title: "心理讲座",
      desc: "心理教师希望为学生开展心理讲座。",
      options: [
        { label: "组织心理讲座", desc: "关注心理健康", run: (g) => { forAll((s) => { s.psych = G.clamp(s.psych + 2, 0, 100); }); addBuff("心理讲座", 90, { psych: 1 }); return "心理讲座让学生学会调节情绪。"; } },
        { label: "暂不安排", desc: "时间紧张", run: () => "讲座暂未安排。" },
      ],
    },
    {
      id: "teacher_compete", type: "campus", weight: 3, title: "教师教学竞赛",
      desc: "学校将举行教师教学竞赛。",
      options: [
        { label: "认真组织", desc: "提升教学", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.02; return "竞赛促进了教师成长。"; } },
        { label: "简单开展", desc: "不额外投入", run: () => "竞赛以教研组形式开展。" },
      ],
    },
    {
      id: "teacher_weather", type: "campus", weight: 3, title: "教师值班",
      desc: "极端天气下需要教师值班保障安全。",
      options: [
        { label: "安排教师值班", desc: "增加支出", run: (g) => { g.money -= 1; for (const t of g.teachers) t.morale = G.clamp(t.morale - 1, 0, 100); return "教师值班保障了学生安全。"; } },
        { label: "依靠宿管", desc: "不额外安排", run: () => "宿管承担了大部分工作。" },
      ],
    },
    {
      id: "open_class", type: "campus", weight: 3, title: "公开课",
      desc: "学校将开展一次公开课，邀请家长观摩。",
      options: [
        { label: "精心准备", desc: "花费 2 万元", run: (g) => { g.money -= 2; g.reputation = G.clamp(g.reputation + 1.5, 0, 100); return "公开课获得家长好评。"; } },
        { label: "常规开展", desc: "节省开支", run: () => "公开课按常规开展。" },
      ],
    },
    {
      id: "parent_class", type: "campus", weight: 3, title: "家长课堂",
      desc: "有家长愿意到校为学生分享职业经验。",
      options: [
        { label: "安排家长课堂", desc: "开阔视野", run: () => { forAll((s) => { s.psych = G.clamp(s.psych + 1, 0, 100); }); return "家长课堂让学生了解到更多职业。"; } },
        { label: "暂不安排", desc: "维持课程", run: () => "家长课堂暂未开展。" },
      ],
    },
    {
      id: "teacher_share", type: "campus", weight: 3, title: "教师经验分享",
      desc: "几位老教师希望开展教学经验分享会。",
      options: [
        { label: "组织分享", desc: "提升教学", run: (g) => { g._teachBoost = (g._teachBoost || 0) + 0.02; return "经验分享会让年轻教师受益匪浅。"; } },
        { label: "不安排", desc: "时间紧张", run: () => "分享会未能开展。" },
      ],
    },
    {
      id: "tech_upgrade", type: "money", weight: 3, title: "智慧校园建设",
      desc: "学校计划引入智慧校园系统。",
      options: [
        { label: "投入 20 万元建设", desc: "提升管理效率", run: (g) => { g.money -= 20; g._teachBoost = (g._teachBoost || 0) + 0.03; return "智慧校园系统上线，管理效率提升。"; } },
        { label: "暂缓", desc: "节省经费", run: () => "建设计划暂缓。" },
      ],
    },
    {
      id: "safety_drill", type: "policy", weight: 3, title: "安全疏散演练",
      desc: "学校将组织一次消防疏散演练。",
      options: [
        { label: "认真组织演练", desc: "提升安全意识", run: (g) => { forAll((s) => { s.health = G.clamp(s.health + 1, 0, 100); }); return "演练秩序井然，学生掌握了逃生要领。"; } },
        { label: "简单走过场", desc: "节省时间", run: () => "演练匆匆结束，效果一般。" },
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
    // 是否处于正常上课日（有在读学生、非假期、非停课）
    const hasStudents = g.students.some((s) => s.status === "在读");
    const isVacation = !!(G.isRestDay(day) || G.isEpidemicStop(day));
    const allowCampus = hasStudents && !isVacation;
    // 节日事件
    const fest = (window.CAL_DATA.yearFestivals || []).filter((f) => f.m === m && f.d === d);
    if (fest.length && hasStudents && Math.random() < 0.2) {
      G.festivalEvent(fest[Math.floor(Math.random() * fest.length)]);
    }
    if (Math.random() < 0.018) {
      let cand = POOL.concat(EXTRA).filter((e) => !e.cond || e.cond(g));
      // 校园类与学生类事件只在上课日、有学生时触发；寒暑假与未开学不出现
      cand = cand.filter((e) => {
        if (e.type === "student" || e.type === "campus") return allowCampus;
        return true;
      });
      if (!cand.length) return;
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
