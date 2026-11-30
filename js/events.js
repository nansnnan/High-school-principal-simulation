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
      const cand = POOL.concat(EXTRA).filter((e) => !e.cond || e.cond(g));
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
