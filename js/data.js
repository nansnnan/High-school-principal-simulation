/* 静态常量与内容库 */
(function () {
  const G = window.G;

  G.SUBJECTS = ["语文", "数学", "英语", "物理", "化学", "生物", "政治", "历史", "地理"];
  G.CORE3 = ["语文", "数学", "英语"];
  G.ELECTIVE6 = ["物理", "化学", "生物", "政治", "历史", "地理"];
  G.SUBJECT_FULL = {
    语文: 150, 数学: 150, 英语: 150,
    物理: 100, 化学: 100, 生物: 100, 政治: 100, 历史: 100, 地理: 100,
  };
  G.PSYCH_LEVELS = ["兴奋", "快乐", "平淡", "难过", "绝望", "抑郁"];
  G.PSYCH_COLOR = ["#2e8b57", "#4f8f5a", "#7d8a3a", "#b8862a", "#c0562f", "#7d3b7d"];

  G.FACILITIES = {
    classroom: {
      name: "教学楼", icon: "教", desc: "提供教室与班级容量", max: 6,
      cap: [0, 12, 24, 36, 46, 56, 64],
      cost: [0, 900, 1600, 2600, 3600, 4800, 6000],
      upkeep: [0, 8, 14, 22, 32, 44, 60],
      effect: "每级增加 6 个班级容量",
    },
    dorm: {
      name: "学生宿舍", icon: "宿", desc: "提供住宿床位，改善健康", max: 6,
      cap: [0, 512, 1024, 1536, 2048, 2560, 3072],
      cost: [0, 700, 1200, 2000, 2800, 3800, 4800],
      upkeep: [0, 6, 11, 17, 24, 34, 46],
      effect: "住宿生健康与心理更好",
    },
    canteen: {
      name: "食堂", icon: "食", desc: "保障饮食，提升健康", max: 6,
      cap: [0, 400, 800, 1300, 1900, 2600, 3400],
      cost: [0, 400, 700, 1100, 1600, 2200, 2900],
      upkeep: [0, 4, 7, 11, 16, 22, 30],
      effect: "每级提升饮食质量与健康",
    },
    lab: {
      name: "实验楼", icon: "化", desc: "理化生实验教学", max: 5,
      cap: [0, 10, 20, 32, 46, 60],
      cost: [0, 600, 1100, 1800, 2600, 3500],
      upkeep: [0, 5, 9, 14, 20, 28],
      effect: "提升理科成绩",
    },
    library: {
      name: "图书馆", icon: "书", desc: "自主学习与阅读", max: 5,
      cap: [0, 200, 400, 700, 1000, 1400],
      cost: [0, 500, 900, 1500, 2200, 3000],
      upkeep: [0, 4, 6, 10, 14, 20],
      effect: "提升文科成绩与学习效率",
    },
    gym: {
      name: "体育馆", icon: "体", desc: "体育教学与活动", max: 4,
      cap: [0, 300, 600, 1000, 1500],
      cost: [0, 800, 1400, 2200, 3200],
      upkeep: [0, 7, 12, 19, 27],
      effect: "提升健康与体育课质量",
    },
    field: {
      name: "运动场", icon: "场", desc: "操场与跑道", max: 3,
      cap: [0, 600, 1200, 2000],
      cost: [0, 400, 700, 1200],
      upkeep: [0, 2, 4, 7],
      effect: "提升健康，举办运动会需要",
    },
    art: {
      name: "艺术楼", icon: "艺", desc: "音乐美术教室", max: 3,
      cap: [0, 200, 400, 700],
      cost: [0, 450, 800, 1300],
      upkeep: [0, 3, 5, 8],
      effect: "提升艺术活动效果",
    },
    clinic: {
      name: "医务室", icon: "医", desc: "日常医疗与体检", max: 3,
      cap: [0, 300, 700, 1200],
      cost: [0, 250, 450, 750],
      upkeep: [0, 2, 4, 6],
      effect: "降低病假，提升健康",
    },
    psych: {
      name: "心理咨询室", icon: "心", desc: "心理疏导", max: 3,
      cap: [0, 500, 1200, 2000],
      cost: [0, 200, 380, 650],
      upkeep: [0, 3, 5, 8],
      effect: "明显改善心理状态",
    },
  };
  G.FACILITY_ORDER = ["classroom", "dorm", "canteen", "lab", "library", "gym", "field", "art", "clinic", "psych"];

  G.LEADER_ROLES = [
    { key: "vice", name: "副校长", bonus: "管理效率+6%", need: 1 },
    { key: "dean", name: "教导主任", bonus: "教学效率+6%", need: 1 },
    { key: "moral", name: "德育主任", bonus: "学生心理+4", need: 1 },
    { key: "general", name: "总务主任", bonus: "后勤效率+8%", need: 1 },
    { key: "g1", name: "高一年级主任", bonus: "高一学习效率+4%", need: 1 },
    { key: "g2", name: "高二年级主任", bonus: "高二学习效率+4%", need: 1 },
    { key: "g3", name: "高三年级主任", bonus: "高三学习效率+4%", need: 1 },
  ];

  G.STAFF_ROLES = {
    teacher: { name: "教师", needRatio: 1 / 14 },
    dorm: { name: "宿管", needRatio: 1 / 120 },
    canteen: { name: "食堂员工", needRatio: 1 / 150 },
    security: { name: "保安", needRatio: 1 / 300 },
    cleaner: { name: "保洁", needRatio: 1 / 250 },
    repair: { name: "维修工", needRatio: 1 / 400 },
    doctor: { name: "校医", needRatio: 1 / 600 },
    librarian: { name: "图书管理员", needRatio: 1 / 800 },
  };

  G.EDU_LEVELS = ["专科", "本科", "硕士", "博士"];
  G.TITLES = ["三级教师", "二级教师", "一级教师", "高级教师", "正高级教师"];
  G.SUBJECT_NAMES = {
    语文: "语文", 数学: "数学", 英语: "英语", 物理: "物理", 化学: "化学",
    生物: "生物", 政治: "政治", 历史: "历史", 地理: "地理",
  };

  // 985 大学（39所）。off：相对一本线的录取分差参考
  G.UNIV985 = [
    { n: "清华大学", c: "北京", off: 152, type: "综合" },
    { n: "北京大学", c: "北京", off: 150, type: "综合" },
    { n: "复旦大学", c: "上海", off: 136, type: "综合" },
    { n: "上海交通大学", c: "上海", off: 134, type: "综合" },
    { n: "浙江大学", c: "杭州", off: 128, type: "综合" },
    { n: "中国科学技术大学", c: "合肥", off: 131, type: "理工" },
    { n: "南京大学", c: "南京", off: 125, type: "综合" },
    { n: "中国人民大学", c: "北京", off: 121, type: "综合" },
    { n: "北京航空航天大学", c: "北京", off: 109, type: "理工" },
    { n: "同济大学", c: "上海", off: 105, type: "理工" },
    { n: "武汉大学", c: "武汉", off: 100, type: "综合" },
    { n: "华中科技大学", c: "武汉", off: 98, type: "理工" },
    { n: "中山大学", c: "广州", off: 95, type: "综合" },
    { n: "西安交通大学", c: "西安", off: 92, type: "综合" },
    { n: "哈尔滨工业大学", c: "哈尔滨", off: 89, type: "理工" },
    { n: "南开大学", c: "天津", off: 87, type: "综合" },
    { n: "天津大学", c: "天津", off: 85, type: "理工" },
    { n: "东南大学", c: "南京", off: 83, type: "理工" },
    { n: "北京师范大学", c: "北京", off: 81, type: "师范" },
    { n: "厦门大学", c: "厦门", off: 78, type: "综合" },
    { n: "北京理工大学", c: "北京", off: 76, type: "理工" },
    { n: "四川大学", c: "成都", off: 69, type: "综合" },
    { n: "山东大学", c: "济南", off: 64, type: "综合" },
    { n: "西北工业大学", c: "西安", off: 66, type: "理工" },
    { n: "电子科技大学", c: "成都", off: 67, type: "理工" },
    { n: "华南理工大学", c: "广州", off: 62, type: "理工" },
    { n: "重庆大学", c: "重庆", off: 57, type: "综合" },
    { n: "大连理工大学", c: "大连", off: 55, type: "理工" },
    { n: "吉林大学", c: "长春", off: 49, type: "综合" },
    { n: "湖南大学", c: "长沙", off: 51, type: "综合" },
    { n: "中南大学", c: "长沙", off: 53, type: "综合" },
    { n: "东北大学", c: "沈阳", off: 45, type: "理工" },
    { n: "中国农业大学", c: "北京", off: 42, type: "农林" },
    { n: "中国海洋大学", c: "青岛", off: 40, type: "综合" },
    { n: "西北农林科技大学", c: "咸阳", off: 36, type: "农林" },
    { n: "兰州大学", c: "兰州", off: 43, type: "综合" },
    { n: "中央民族大学", c: "北京", off: 35, type: "民族" },
    { n: "国防科技大学", c: "长沙", off: 73, type: "军事" },
    { n: "华东师范大学", c: "上海", off: 65, type: "师范" },
  ];

  G.MAJORS = {
    sci: ["计算机科学与技术", "软件工程", "人工智能", "电子科学与技术", "自动化", "机械工程",
      "土木工程", "临床医学", "口腔医学", "数学与应用数学", "物理学", "化学", "生物科学",
      "材料科学与工程", "航空航天工程", "能源与动力工程", "电气工程及其自动化", "通信工程",
      "环境工程", "建筑学", "统计学", "金融工程"],
    lib: ["汉语言文学", "法学", "新闻学", "英语", "历史学", "哲学", "社会学", "金融学",
      "经济学", "工商管理", "行政管理", "心理学", "教育学", "会计学", "国际经济与贸易",
      "广告学", "旅游管理", "人力资源管理", "日语", "马克思主义理论"],
  };
  G.UNIV_TYPE_MAJOR = {
    理工: { sci: 0.85, lib: 0.15 },
    综合: { sci: 0.5, lib: 0.5 },
    师范: { sci: 0.35, lib: 0.65 },
    农林: { sci: 0.7, lib: 0.3 },
    民族: { sci: 0.4, lib: 0.6 },
    军事: { sci: 0.9, lib: 0.1 },
  };

  // 学校名后缀
  G.SCHOOL_SUFFIX = ["第一中学", "第二中学", "第三中学", "实验中学", "高级中学", "中学", "实验高级中学", "第四中学", "第五中学"];

  // 初始设施等级
  G.INIT_FACILITIES = {
    classroom: 1, dorm: 0, canteen: 0, lab: 0, library: 0,
    gym: 0, field: 0, art: 0, clinic: 0, psych: 0,
  };

  // 假期模板（月, 日）范围
  G.HOLIDAY_TEMPLATES = [
    { key: "yuandan", name: "元旦", type: "festival", note: "1月1日" },
    { key: "hanjia", name: "寒假", type: "range", note: "约1月下旬至2月中旬" },
    { key: "qingming", name: "清明", type: "festival", note: "4月4日前后" },
    { key: "laodong", name: "劳动节", type: "festival", note: "5月1日" },
    { key: "duanwu", name: "端午节", type: "lunar", note: "农历五月初五" },
    { key: "shujia", name: "暑假", type: "range", note: "7月中旬至8月底" },
    { key: "zhongqiu", name: "中秋节", type: "lunar", note: "农历八月十五" },
    { key: "guoqing", name: "国庆节", type: "festival", note: "10月1日" },
  ];


  // 学生性格：影响压力、心理恢复速度、学习效率与复读倾向
  // stress 压力倍率 / psy 心理恢复倍率 / study 学习效率 / repeat 复读倾向
  // decay 每月心理自然下降 / vuln 需求未满足时的心理受损倍率

  // 学生行为准则（校规）：penalty 为扣分，warn 为仅警告

  // 舆论事件：极低概率发生，但影响范围大，随网络时代放大
  G.PUBLIC_OPINIONS = [
    { k: "rumor_food", n: "食堂谣言", title: "网传食堂使用劣质食材", desc: "有网友发帖称学校食堂使用过期食材，配图在网上迅速传播，家长群议论纷纷。", base: 26 },
    { k: "rumor_abuse", n: "体罚传闻", title: "学生称遭老师体罚，视频在网上流传", desc: "一段疑似教师体罚学生的视频被上传到网络，短时间内获得大量转发。", base: 34 },
    { k: "extreme", n: "极端事件", title: "一名学生在校内做出极端举动", desc: "一名心理状态较差的学生在校内做出极端举动，消息迅速传出，引发广泛关注。", base: 46, requiresLowPsy: true },
    { k: "teacher_word", n: "教师言论", title: "教师不当言论被拍下传播", desc: "一位教师课堂上的不当言论被学生拍下并发到网上，引发争议。", base: 30 },
    { k: "fee", n: "收费质疑", title: "家长质疑学校乱收费", desc: "有家长在网上质疑学校收费不透明，帖子被大量转发。", base: 24 },
    { k: "bully_video", n: "欺凌视频", title: "校园欺凌视频在网络流传", desc: "一段校园欺凌视频在网络流传，网友纷纷指责学校管理不力。", base: 38 },
    { k: "extra_class", n: "违规补课", title: "网传学校违规组织补课", desc: "有网友爆料学校利用假期违规补课并收费，引发热议。", base: 22 },
    { k: "food_poison", n: "食物中毒", title: "多名学生不适，网传食物中毒", desc: "多名学生出现不适，网传食堂发生食物中毒，家长情绪激动。", base: 36 },
    { k: "decoration", n: "装修污染", title: "家长反映新装修教室异味严重", desc: "家长反映新装修教室异味严重，担心影响学生健康，相关话题登上热搜。", base: 28 },
    { k: "dorm_rule", n: "宿舍管理", title: "学生吐槽宿舍管理过于严苛", desc: "有学生发帖吐槽宿舍管理过于严苛，引发大量共鸣。", base: 20 },
    // —— 学生心理类舆论 ——
    { k: "psy_withdraw", n: "心理休学", title: "网传多名学生因心理问题休学", desc: "有帖子称学校多名学生因心理问题休学，家长群开始担忧。", base: 38, requiresLowPsy: true },
    { k: "psy_selfharm", n: "自伤照片", title: "学生自伤照片在网络流传", desc: "一张学生自伤的照片被传上网，网友指责学校没有及时发现和干预。", base: 44, requiresLowPsy: true },
    { k: "psy_suicide", n: "极端倾向", title: "网传有学生产生极端念头", desc: "有学生在社交平台透露极端念头，截图被大量转发，引发恐慌。", base: 48, requiresLowPsy: true },
    { k: "psy_breakdown", n: "情绪崩溃", title: "学生情绪崩溃视频流出", desc: "一段学生在教室情绪崩溃的视频被传开，网友质疑学校压力管理。", base: 40, requiresLowPsy: true },
    { k: "psy_ignore", n: "忽视心理", title: "家长举报学校忽视学生心理问题", desc: "有家长在网上举报学校对学生心理问题视而不见，话题持续发酵。", base: 36, requiresLowPsy: true },
    { k: "psy_counselor", n: "咨询资质", title: "质疑心理老师资质", desc: "网友爆料学校心理辅导老师缺乏专业资质，引发讨论。", base: 32 },
    { k: "psy_anxiety", n: "焦虑被嘲", title: "焦虑学生遭同学嘲笑", desc: "有焦虑症的学生被同学嘲笑，相关聊天记录流出，引发公愤。", base: 34, requiresLowPsy: true },
    { k: "psy_bully_dorm", n: "宿舍霸凌", title: "网传宿舍存在心理霸凌", desc: "有学生匿名爆料宿舍中存在长期的孤立与心理霸凌。", base: 38, requiresLowPsy: true },
    { k: "psy_letter", n: "遗书传闻", title: "网传学生留下遗书", desc: "网传有一名学生留下遗书，消息真假难辨，但家长已人心惶惶。", base: 50, requiresLowPsy: true },
    { k: "psy_crisis", n: "心理危机", title: "校园心理危机传闻", desc: "网络上出现关于学校心理危机的传闻，媒体开始关注。", base: 42, requiresLowPsy: true },
    // —— 其他舆论 ——
    { k: "canteen_photo", n: "食堂卫生", title: "食堂卫生照片引发热议", desc: "有网友晒出食堂后厨的照片，质疑卫生状况，家长群议论纷纷。", base: 28 },
    { k: "teacher_gift", n: "教师收礼", title: "网传教师收受礼物", desc: "有帖子称个别教师收受家长礼物，引发对师德的质疑。", base: 34 },
    { k: "uniform_quality", n: "校服质量", title: "家长质疑校服质量与价格", desc: "家长反映校服质量差、价格高，相关帖子被大量转发。", base: 22 },
    { k: "sports_injury", n: "体育受伤", title: "学生体育课受伤引关注", desc: "一名学生在体育课上受伤，家长质疑学校安全措施不到位。", base: 26 },
    { k: "forced_class", n: "强制补课", title: "网传学校强制学生补课", desc: "有网友爆料学校强制学生参加有偿补课，引发热议。", base: 30 },
    { k: "campus_safety", n: "周边安全", title: "校园周边安全隐患曝光", desc: "有家长发帖称校园周边存在安全隐患，要求学校与有关部门处理。", base: 24 },
    { k: "tuition_rise", n: "学费上涨", title: "传学校将大幅上涨学费", desc: "网传学校将大幅上涨学费，家长情绪激动，纷纷求证。", base: 32 },
    { k: "fake_promo", n: "虚假宣传", title: "质疑学校招生宣传不实", desc: "有网友质疑学校招生宣传夸大其词，晒出对比材料。", base: 28 },
    { k: "teacher_punish", n: "教师体罚", title: "网传教师体罚学生", desc: "有帖子称教师体罚学生，配图在网上流传，引发关注。", base: 36 },
    { k: "facility_hazard", n: "设施隐患", title: "校园设施安全隐患被曝光", desc: "有学生拍下破损的楼梯扶手与电线，质疑学校安全管理。", base: 25 },
    { k: "teacher_moral", n: "师德争议", title: "教师个人生活被曝光引发争议", desc: "一位教师的个人生活被曝光，网友议论纷纷，牵连学校声誉。", base: 26 },
    { k: "exam_fair", n: "考试公平", title: "家长质疑考试评分不公", desc: "有家长发帖质疑学校考试评分存在不公，要求公开说明。", base: 24 },
    { k: "dorm_food", n: "宿舍伙食", title: "住宿生吐槽食堂分量少", desc: "住宿生在网上晒出饭菜照片，吐槽分量少、价格高。", base: 22 },
    { k: "class_rank", n: "分班争议", title: "分班方式引发家长不满", desc: "家长质疑学校分班存在暗箱操作，相关帖子被转发。", base: 28 },
    { k: "bully_cover", n: "隐瞒欺凌", title: "网传学校隐瞒欺凌事件", desc: "有网友爆料学校曾隐瞒一起欺凌事件，引发对学校管理的质疑。", base: 36 },
    { k: "holiday_rule", n: "假期安排", title: "假期补课安排引发争议", desc: "学校假期补课安排被曝光，家长与学生都有怨言。", base: 20 },
    { k: "teacher_leave", n: "师资流失", title: "网传多名骨干教师离职", desc: "有帖子称学校多名骨干教师离职，家长担心教学质量下滑。", base: 30 },
    { k: "campus_fire", n: "消防隐患", title: "校园消防隐患被曝光", desc: "有学生拍下消防通道被占用的照片，引发安全担忧。", base: 32 },
    { k: "fee_refund", n: "退费纠纷", title: "家长投诉退费难", desc: "部分家长投诉学校退费流程缓慢，事情在网上发酵。", base: 23 },
    { k: "student_photo", n: "隐私泄露", title: "学生照片被擅自公开", desc: "有学生的照片被擅自公开在网络上，引发隐私争议。", base: 27 },
    // —— 本轮扩充：4 条学生心理类（含 1 条严重） ——
    { k: "psy_depress", n: "抑郁忽视", title: "网传学校长期忽视学生抑郁", desc: "有帖子称学校对多名学生的抑郁情绪长期不闻不问，引发舆论关注。", base: 34, requiresLowPsy: true },
    { k: "psy_cut", n: "自残传闻", title: "网传有学生出现自残行为", desc: "有学生被发现手腕有伤痕，消息传开后网友指责学校监管不力。", base: 40, requiresLowPsy: true },
    { k: "psy_no_counsel", n: "辅导缺位", title: "家长质疑学校心理辅导形同虚设", desc: "家长反映学校心理咨询室长期无人值守，相关照片在网上流传。", base: 30, requiresLowPsy: true },
    { k: "major_death", n: "重大事件", title: "学生在校突发意外，经抢救无效离世", desc: "一名学生因长期压力过大，在校突发身体异常，紧急送医后抢救无效离世。家长悲痛欲绝，要求学校给出说法，事件迅速引爆网络。", base: 100, major: true, requiresLowPsy: true },
    // —— 本轮扩充：6 条其他类 ——
    { k: "canteen_stale", n: "食材变质", title: "家长曝光食堂食材变质", desc: "家长在接送时拍到食堂后厨的变质食材，照片迅速传播。", base: 30 },
    { k: "fee_extra", n: "额外收费", title: "网传学校巧立名目收费", desc: "有家长晒出多项额外收费单据，质疑学校乱收费。", base: 26 },
    { k: "teacher_insult", n: "言语侮辱", title: "网传教师言语侮辱学生", desc: "有学生称被教师当众言语侮辱，录音在网上流传。", base: 33 },
    { k: "dorm_safety", n: "宿舍安全", title: "宿舍安全隐患被曝光", desc: "有学生拍下宿舍私拉电线、消防设施缺失的照片，引发担忧。", base: 28 },
    { k: "exam_leak", n: "试题泄露", title: "网传考试试题提前泄露", desc: "有网友爆料某次考试试题提前泄露，质疑考试公平。", base: 31 },
    { k: "sports_field", n: "场地争议", title: "学校操场被指挪作他用", desc: "有居民反映学校操场被用于商业活动，学生锻炼受影响。", base: 22 },
    // —— 本轮扩充：4 条学生心理类（含 1 条严重） ——
    { k: "psy_insomnia_wave", n: "失眠蔓延", title: "网传多名学生长期失眠", desc: "有家长发帖称孩子长期失眠、精神恍惚，矛头指向学校过重的课业压力。", base: 33, requiresLowPsy: true },
    { k: "psy_self_harm", n: "自伤流传", title: "学生自伤照片在同学间流传", desc: "一张学生自伤的照片在同学间流传，引发对学校心理关怀的质疑。", base: 41, requiresLowPsy: true },
    { k: "psy_ignored", n: "求救被忽视", title: "学生求助记录曝光", desc: "有学生多次向老师求助的记录被曝光，网友指责学校漠视学生心理。", base: 37, requiresLowPsy: true },
    { k: "major_fall", n: "重大事件", title: "学生在校崩溃后不幸离世", desc: "一名学生在校内情绪崩溃，做出极端举动，经抢救无效不幸离世。消息迅速传遍网络，家长到校讨要说法，舆论一片哗然。", base: 100, major: true, requiresLowPsy: true },
    // —— 本轮扩充：6 条其他类 ——
    { k: "canteen_hygiene", n: "后厨卫生", title: "食堂后厨卫生被曝光", desc: "有学生拍到食堂后厨卫生状况堪忧，照片在网上传播。", base: 27 },
    { k: "teacher_late", n: "教师缺课", title: "网传多名教师长期缺课", desc: "有家长反映部分教师长期缺课，教学质量受影响。", base: 25 },
    { k: "fee_hidden", n: "隐性收费", title: "家长质疑隐性收费", desc: "家长晒出多项未公开的收费项目，质疑学校收费不透明。", base: 28 },
    { k: "dorm_crowd", n: "宿舍拥挤", title: "宿舍拥挤问题被曝光", desc: "有学生晒出拥挤的宿舍照片，引发家长对住宿条件的担忧。", base: 24 },
    { k: "sports_injury2", n: "运动受伤", title: "学生在体育活动受伤引关注", desc: "一名学生在体育活动中受伤，家长质疑学校安全防护不足。", base: 26 },
    { k: "exam_anxiety", n: "考试焦虑", title: "网传学校考试压力过大", desc: "有网友爆料学校频繁考试，学生焦虑情绪蔓延。", base: 23 },
    // —— 本轮扩充：4 条学生心理类（含 1 条严重） ——
    { k: "psy_lonely", n: "孤独传闻", title: "网传多名学生陷入孤独", desc: "有帖子称学校里不少学生长期独来独往、缺乏交流，引发对学生心理健康的担忧。", base: 31, requiresLowPsy: true },
    { k: "psy_sleepless", n: "失眠潮", title: "网传学生集体失眠", desc: "有家长反映孩子近期集体失眠、情绪不稳，怀疑与学校压力有关。", base: 35, requiresLowPsy: true },
    { k: "psy_break", n: "压力崩溃", title: "学生因压力崩溃的视频流出", desc: "一名学生在教室外掩面痛哭的视频被传开，网友指责学校施压过重。", base: 39, requiresLowPsy: true },
    { k: "major_loss", n: "重大事件", title: "学生因压力过大不幸离世", desc: "一名学生因长期承受过重压力，身体出现严重状况，紧急送医后仍不幸离世。家长悲痛万分，事件迅速在网络发酵。", base: 100, major: true, requiresLowPsy: true },
    // —— 本轮扩充：6 条其他类 ——
    { k: "canteen_rot", n: "食材腐坏", title: "食堂食材腐坏被曝光", desc: "有学生拍到食堂存放的食材已经腐坏，照片在网上流传。", base: 29 },
    { k: "teacher_absent2", n: "教师缺勤", title: "网传教师长期缺勤", desc: "有家长反映个别教师长期缺勤、由代课老师顶替，质疑教学质量。", base: 26 },
    { k: "fee_refund2", n: "退费拖延", title: "家长投诉退费长期拖延", desc: "部分家长投诉学校退费流程长期拖延，事情在网上发酵。", base: 24 },
    { k: "dorm_heat", n: "宿舍条件", title: "住宿生吐槽宿舍条件差", desc: "住宿生在网上晒出闷热拥挤的宿舍照片，引发家长担忧。", base: 27 },
    { k: "sports_hurt3", n: "运动受伤", title: "学生在体育活动中受伤", desc: "一名学生在体育活动中受伤，家长质疑学校安全防护不足。", base: 25 },
    { k: "exam_unfair", n: "考试不公", title: "网传考试评分存在不公", desc: "有家长质疑考试评分存在暗箱操作，要求学校公开说明。", base: 28 },
    // —— 本轮扩充：4 条学生心理类（含 1 条严重） ——
    { k: "psy_hollow", n: "空虚感", title: "网传学生普遍感到迷茫", desc: "有帖子称不少学生对未来感到迷茫、缺乏动力，引发对学生心理状态的关注。", base: 30, requiresLowPsy: true },
    { k: "psy_eat", n: "情绪性进食", title: "网传学生用暴食缓解压力", desc: "有家长发现孩子靠暴饮暴食缓解压力，相关讨论在网上扩散。", base: 32, requiresLowPsy: true },
    { k: "psy_selfblame", n: "自我否定", title: "学生自责言论被曝光", desc: "有学生在网络上写下大量自责的内容，被同学截图传播，引发担忧。", base: 36, requiresLowPsy: true },
    { k: "major_fall2", n: "重大事件", title: "学生在校突发状况不幸离世", desc: "一名学生因长期压力在校突发严重状况，紧急送医后仍不幸离世，事件迅速引爆网络，家长到校追责。", base: 100, major: true, requiresLowPsy: true },
    // —— 本轮扩充：6 条其他类 ——
    { k: "canteen_stink", n: "食堂异味", title: "食堂异味引发家长担忧", desc: "家长反映食堂附近有异味，担心食品安全，照片在网上传播。", base: 25 },
    { k: "teacher_sleep", n: "课堂失职", title: "网传教师上课看手机", desc: "有学生拍到教师在课堂上长时间看手机，质疑教学态度。", base: 27 },
    { k: "fee_extra2", n: "额外费用", title: "家长质疑学校额外收费", desc: "家长晒出未公示的收费项目，质疑学校乱收费。", base: 26 },
    { k: "dorm_noise", n: "宿舍噪音", title: "宿舍噪音影响休息", desc: "住宿生反映宿舍噪音大、影响睡眠，相关帖子引发共鸣。", base: 22 },
    { k: "sports_hurt4", n: "运动安全", title: "学生运动受伤家长追责", desc: "学生在体育活动中受伤，家长在网络上追责学校安全防护不足。", base: 28 },
    { k: "exam_burden", n: "课业负担", title: "网传学生课业负担过重", desc: "有网友爆料学生作业量过大，休息时间严重不足，引发讨论。", base: 24 },
    // —— 本轮扩充：4 条学生心理类（含 1 条严重） ——
    { k: "psy_daydream", n: "走神失神", title: "网传学生上课频繁走神", desc: "有家长反映孩子上课经常走神、记不住东西，怀疑与压力有关。", base: 29, requiresLowPsy: true },
    { k: "psy_withdraw", n: "自我封闭", title: "网传有学生长期自我封闭", desc: "有帖子称部分学生长期独处、拒绝交流，引发对学生心理状态的担忧。", base: 33, requiresLowPsy: true },
    { k: "psy_anxiety2", n: "焦虑蔓延", title: "学生焦虑情绪蔓延", desc: "有学生反映周围同学普遍焦虑、易怒，相关讨论在网上扩散。", base: 35, requiresLowPsy: true },
    { k: "major_winter", n: "重大事件", title: "学生在校突发意外不幸离世", desc: "一名学生因长期心理压力在校突发严重状况，紧急送医后仍不幸离世。家长到校追责，事件迅速引爆网络。", base: 100, major: true, requiresLowPsy: true },
    // —— 本轮扩充：6 条其他类 ——
    { k: "canteen_clean2", n: "餐具卫生", title: "食堂餐具卫生被质疑", desc: "有学生拍到食堂餐具清洗不彻底，照片在网上传播。", base: 27 },
    { k: "teacher_late2", n: "教师迟到", title: "网传教师经常迟到", desc: "有家长反映部分教师经常迟到、课堂无人管理。", base: 25 },
    { k: "fee_unclear2", n: "收费不明", title: "家长要求公开收费明细", desc: "家长要求学校公开各项收费明细，相关讨论持续升温。", base: 26 },
    { k: "dorm_cold", n: "宿舍供暖", title: "住宿生反映宿舍供暖不足", desc: "住宿生在网上反映宿舍供暖不足、夜里冻得睡不着。", base: 28 },
    { k: "sports_hurt5", n: "运动受伤", title: "学生在体育课受伤引关注", desc: "一名学生在体育课受伤，家长质疑学校防护措施不足。", base: 26 },
    { k: "exam_stress2", n: "考试压力", title: "网传考试压力导致学生失眠", desc: "有家长反映孩子因考试压力长期失眠，相关帖子引发共鸣。", base: 24 },
    // —— 本轮扩充：4 条学生心理类（含 1 条严重） ——
    { k: "psy_numb", n: "麻木", title: "网传学生对学习失去兴趣", desc: "有帖子称不少学生变得麻木、对什么都提不起兴趣，引发关注。", base: 30, requiresLowPsy: true },
    { k: "psy_hate", n: "厌学", title: "网传学生出现厌学情绪", desc: "有家长反映孩子开始厌学、抗拒到校，相关讨论在网上扩散。", base: 34, requiresLowPsy: true },
    { k: "psy_isolation", n: "自我隔离", title: "学生长期自我隔离被曝光", desc: "有学生被拍到长期独自待在角落、拒绝与人交流，引发担忧。", base: 36, requiresLowPsy: true },
    { k: "major_fall3", n: "重大事件", title: "学生在校突发状况不幸离世", desc: "一名学生因长期心理压力在校突发严重状况，紧急送医后仍不幸离世。家长到校追责，事件迅速引爆网络。", base: 100, major: true, requiresLowPsy: true },
    // —— 本轮扩充：6 条其他类 ——
    { k: "canteen_slow", n: "食堂排队", title: "食堂排队时间过长", desc: "学生反映食堂排队时间过长，经常来不及吃饭，照片在网上流传。", base: 23 },
    { k: "teacher_phone", n: "教师玩手机", title: "网传教师上课玩手机", desc: "有学生拍到教师在课堂上玩手机，质疑教学态度。", base: 26 },
    { k: "fee_extra3", n: "乱收费", title: "家长举报学校乱收费", desc: "家长在网络举报学校存在乱收费现象，要求公开说明。", base: 27 },
    { k: "dorm_water", n: "宿舍热水", title: "住宿生反映热水供应不足", desc: "住宿生在网上反映宿舍热水供应不足，冬天洗澡成问题。", base: 25 },
    { k: "sports_hurt6", n: "运动受伤", title: "学生在体育活动中受伤", desc: "一名学生在体育活动中受伤，家长质疑学校安全防护不足。", base: 26 },
    { k: "exam_copy", n: "抄袭传闻", title: "网传考试存在抄袭", desc: "有网友爆料考试中存在抄袭现象，质疑考试公平。", base: 28 },
    // —— 本轮扩充：4 条学生心理类（含 1 条严重） ——
    { k: "psy_worldweary", n: "厌世言论", title: "网传学生发表厌世言论", desc: "有学生在网络上发表厌世言论，被同学截图传播，引发担忧。", base: 33, requiresLowPsy: true },
    { k: "psy_selfhurt2", n: "自我伤害", title: "网传学生出现自我伤害行为", desc: "有学生被发现身上有伤痕，消息传开后网友指责学校失察。", base: 42, requiresLowPsy: true },
    { k: "psy_absent", n: "长期缺课", title: "网传有学生长期不到校", desc: "有家长反映部分学生长期不到校，学校未有效干预。", base: 31, requiresLowPsy: true },
    { k: "major_tragedy3", n: "重大事件", title: "学生在校发生意外不幸离世", desc: "一名学生因长期心理压力在校发生意外，经抢救无效不幸离世。家长到校追责，事件迅速引爆网络。", base: 100, major: true, requiresLowPsy: true },
    // —— 本轮扩充：6 条其他类 ——
    { k: "canteen_quality", n: "饭菜质量", title: "家长吐槽食堂饭菜质量", desc: "家长在网上晒出食堂饭菜照片，吐槽质量差、分量少。", base: 24 },
    { k: "teacher_attitude", n: "教师态度", title: "网传教师态度恶劣", desc: "有学生反映个别教师态度恶劣，相关聊天记录流出。", base: 27 },
    { k: "fee_notice", n: "收费通知", title: "收费通知引发质疑", desc: "学校一份收费通知在网上流传，家长质疑收费依据。", base: 25 },
    { k: "dorm_clean", n: "宿舍卫生", title: "宿舍卫生问题被曝光", desc: "有学生拍下宿舍卫生状况差的照片，引发家长不满。", base: 23 },
    { k: "sports_safety", n: "运动安全", title: "学生运动受伤引质疑", desc: "学生在体育活动中受伤，家长在网络上质疑学校安全措施。", base: 26 },
    { k: "exam_pressure2", n: "考试压力", title: "网传考试压力过大", desc: "有网友爆料学生因考试压力过大出现身体不适，引发讨论。", base: 25 },
  ];


  G.RULES = [
    { k: "uniform", n: "校服不整洁", text: "不穿校服或校服不整洁", penalty: 0, warn: true, weight: 14 },
    { k: "sleepy", n: "课堂违纪", text: "上课睡觉或说话影响纪律", penalty: 0, warn: true, weight: 14 },
    { k: "late", n: "迟到", text: "上学迟到", penalty: 5, weight: 14 },
    { k: "eat", n: "课上进食", text: "携带食物并在上课期间食用", penalty: 5, weight: 10 },
    { k: "hair", n: "仪容不端", text: "染发、烫发、佩戴耳环等不符合学生形象", penalty: 10, weight: 8 },
    { k: "novel", n: "课上小说", text: "上课或自习课看小说", penalty: 10, weight: 8, confiscate: "小说没收至本学期结束" },
    { k: "phone", n: "携带手机", text: "携带手机等智能设备进入校园", penalty: 20, weight: 6, confiscate: "物品没收至本学期结束" },
    { k: "cards", n: "携带娱乐品", text: "携带扑克牌等影响学习效率的娱乐物品", penalty: 25, weight: 5, confiscate: "物品没收，永不归还" },
    { k: "cigarette", n: "携带违禁品", text: "携带香烟、化妆品等严重影响学习的物品", penalty: 30, weight: 4, confiscate: "物品没收，永不归还" },
    { k: "puppyLove", n: "早恋", text: "与同学早恋", penalty: 30, weight: 5, both: true },
    { k: "cheat", n: "考试作弊", text: "考试作弊", penalty: 30, weight: 5, cheat: true },
    { k: "argue", n: "顶撞老师", text: "在课堂上与老师发生争执", penalty: 50, weight: 3, callParent: true },
    { k: "fight", n: "同学冲突", text: "与其他同学吵架或动手", penalty: 70, weight: 2, callParent: true, both: true },
    { k: "bullyWord", n: "言语欺凌", text: "言语辱骂或孤立他人等欺凌行为", penalty: 80, weight: 1.5, callParent: true, apology: true },
    { k: "bullyHurt", n: "欺凌致轻伤", text: "动手打骂造成被欺凌者轻伤和严重心理伤害", penalty: 90, weight: 1, callParent: true, apology: true, compensate: true },
    { k: "bullyHeavy", n: "欺凌致重伤", text: "动手打骂造成被欺凌者重伤和严重心理伤害", penalty: 100, weight: 0.4, immediateExpel: true, callParent: true, apology: true, compensate: true },
    { k: "bullyDeath", n: "严重后果", text: "动手打骂造成被欺凌者严重重伤或死亡", penalty: 100, weight: 0.1, immediateExpel: true, police: true },
  ];

  // 有贡献的行为（加分）
  G.MERITS = [
    { text: "帮助低年级同学搬运物品", score: 5 },
    { text: "在校园里拾金不昧", score: 6 },
    { text: "主动维护校园环境", score: 4 },
    { text: "在学科竞赛中获奖", score: 12 },
    { text: "在运动会上为班级争光", score: 8 },
    { text: "帮助生病的同学去医务室", score: 5 },
    { text: "在文艺活动中表现突出", score: 6 },
    { text: "制止了一起校园欺凌", score: 15 },
    { text: "捡到贵重物品主动上交", score: 8 },
    { text: "在社区志愿服务中受到表扬", score: 7 },
  ];

  G.PERSONALITIES = [
    { k: "cheerful", n: "开朗", desc: "性格外向，心理恢复快，压力影响较小。", stress: 0.9, psy: 1.2, study: 1.0, repeat: 1.0, decay: 0, vuln: 0.85 },
    { k: "introvert", n: "内向", desc: "安静少言，心理波动小但恢复较慢。", stress: 0.95, psy: 0.85, study: 1.02, repeat: 1.0, decay: 0.05, vuln: 1.1 },
    { k: "disciplined", n: "自律", desc: "作息规律，学习效率高，压力积累慢。", stress: 0.85, psy: 1.1, study: 1.06, repeat: 0.9, decay: 0, vuln: 0.9 },
    { k: "careless", n: "散漫", desc: "随性自由，学习效率较低，但心态放松。", stress: 0.8, psy: 1.05, study: 0.94, repeat: 1.1, decay: 0, vuln: 0.8 },
    { k: "optimistic", n: "乐观", desc: "凡事往好处想，心理恢复快，抗压能力强。", stress: 0.88, psy: 1.25, study: 0.99, repeat: 0.95, decay: 0, vuln: 0.8 },
    { k: "sensitive", n: "敏感", desc: "心思细腻，心理波动大，容易受外界影响。", stress: 1.15, psy: 0.8, study: 1.02, repeat: 1.05, decay: 0.1, vuln: 1.45 },
    { k: "resilient", n: "坚韧", desc: "能吃苦，低谷中也能坚持，成绩稳步提升。", stress: 0.9, psy: 1.15, study: 1.04, repeat: 0.85, decay: 0, vuln: 0.8 },
    { k: "impatient", n: "急躁", desc: "性子急，压力上升快，但行动力强。", stress: 1.12, psy: 0.95, study: 1.03, repeat: 1.0, decay: 0.05, vuln: 1.2 },
    { k: "quiet", n: "文静", desc: "安静专注，学习稳定，社交较少。", stress: 0.95, psy: 1.0, study: 1.03, repeat: 1.0, decay: 0.05, vuln: 1.05 },
    { k: "ambitious", n: "要强", desc: "目标感强，学习效率高，但对自己要求高、压力大。", stress: 1.18, psy: 0.9, study: 1.07, repeat: 1.05, decay: 0.05, vuln: 1.25 },
    { k: "chill", n: "佛系", desc: "心态平和，压力小，但学习动力不足。", stress: 0.75, psy: 1.1, study: 0.92, repeat: 1.2, decay: 0, vuln: 0.85 },
    { k: "stubborn", n: "倔强", desc: "认准的事不轻易放弃，压力下容易钻牛角尖。", stress: 1.05, psy: 0.92, study: 1.03, repeat: 1.1, decay: 0.03, vuln: 1.15 },
    { k: "melancholy", n: "多愁善感", desc: "情绪起伏大，容易陷入低落，恢复很慢。", stress: 1.08, psy: 0.6, study: 0.98, repeat: 1.0, decay: 0.3, vuln: 1.5 },
    { k: "solitary", n: "孤僻", desc: "习惯独来独往，心理很难被外界抚平。", stress: 1.0, psy: 0.5, study: 1.0, repeat: 1.0, decay: 0.3, vuln: 1.4 },
    { k: "gloomy", n: "阴郁", desc: "长期心事重重，心理几乎难以自行恢复，甚至会持续下滑。", stress: 1.1, psy: 0.3, study: 0.96, repeat: 1.1, decay: 0.55, vuln: 1.6 },
    { k: "easygoing", n: "随和", desc: "不争不抢，与人相处融洽，心态平稳。", stress: 0.9, psy: 1.15, study: 1.0, repeat: 1.0, decay: 0, vuln: 0.9 },
    { k: "humorous", n: "幽默", desc: "爱开玩笑，能自我调节情绪，恢复很快。", stress: 0.85, psy: 1.3, study: 0.98, repeat: 0.9, decay: 0, vuln: 0.8 },
    { k: "steady", n: "稳重", desc: "不急不躁，情绪稳定，遇事沉着。", stress: 0.95, psy: 1.1, study: 1.03, repeat: 1.0, decay: 0, vuln: 0.95 },
    { k: "competitive", n: "好胜", desc: "凡事想争第一，动力足但压力大。", stress: 1.15, psy: 0.95, study: 1.05, repeat: 1.05, decay: 0.03, vuln: 1.2 },
    { k: "idealist", n: "理想主义", desc: "心怀理想，现实受挫时容易失落，恢复偏慢。", stress: 0.95, psy: 0.7, study: 1.0, repeat: 1.0, decay: 0.2, vuln: 1.3 },
    { k: "practical", n: "务实", desc: "注重实际，情绪平稳，善于调整。", stress: 1.0, psy: 1.05, study: 1.02, repeat: 0.95, decay: 0, vuln: 1.0 },
    { k: "careful", n: "细心", desc: "做事一丝不苟，学习扎实，情绪温和。", stress: 0.95, psy: 1.05, study: 1.05, repeat: 0.95, decay: 0, vuln: 1.0 },
    { k: "impulsive", n: "冲动", desc: "情绪来得快去得也快，但容易做出后悔的决定。", stress: 1.1, psy: 0.9, study: 1.0, repeat: 1.0, decay: 0.08, vuln: 1.25 },
    { k: "warmhearted", n: "热心", desc: "乐于助人，在集体中获得支持，恢复快。", stress: 0.9, psy: 1.2, study: 1.0, repeat: 0.95, decay: 0, vuln: 0.85 },
    { k: "perfectionist", n: "完美主义", desc: "追求极致，容不得瑕疵，压力极大且恢复慢。", stress: 1.22, psy: 0.75, study: 1.06, repeat: 1.1, decay: 0.15, vuln: 1.4 },
    { k: "sociable", n: "合群", desc: "喜欢热闹，朋友多，情绪调节能力强。", stress: 0.88, psy: 1.18, study: 0.99, repeat: 0.95, decay: 0, vuln: 0.9 },
    { k: "confident", n: "自信", desc: "相信自己的判断，遇挫也能很快调整。", stress: 0.9, psy: 1.2, study: 1.03, repeat: 0.9, decay: 0, vuln: 0.85 },
    { k: "composed", n: "沉稳", desc: "不慌不忙，情绪稳定，考试时也不容易紧张。", stress: 0.9, psy: 1.15, study: 1.02, repeat: 0.95, decay: 0, vuln: 0.9 },
    { k: "passionate", n: "热情", desc: "对什么都充满干劲，感染身边的人。", stress: 0.88, psy: 1.25, study: 1.0, repeat: 0.95, decay: 0, vuln: 0.85 },
    { k: "openminded", n: "豁达", desc: "看得开，不斤斤计较，心理恢复极快。", stress: 0.8, psy: 1.3, study: 0.98, repeat: 0.95, decay: 0, vuln: 0.75 },
    { k: "anxious", n: "焦虑", desc: "总是担心事情做不好，压力大且难以释怀。", stress: 1.2, psy: 0.7, study: 0.99, repeat: 1.05, decay: 0.2, vuln: 1.5 },
    { k: "pessimistic", n: "悲观", desc: "习惯往坏处想，情绪低落时很难走出来。", stress: 1.1, psy: 0.55, study: 0.97, repeat: 1.1, decay: 0.35, vuln: 1.5 },
    { k: "inferior", n: "自卑", desc: "总觉得自己不如别人，容易自我否定。", stress: 1.15, psy: 0.65, study: 0.98, repeat: 1.05, decay: 0.25, vuln: 1.55 },
    { k: "irritable", n: "易怒", desc: "一点就着，情绪起伏大，事后又常常后悔。", stress: 1.18, psy: 0.85, study: 1.0, repeat: 1.0, decay: 0.1, vuln: 1.3 },
  ];
  G.PERSON_MAP = {};
  for (const x of G.PERSONALITIES) G.PERSON_MAP[x.k] = x;

  // 性格专属行为
  G.PERSON_FEED = {
    cheerful: ["在走廊里和同学说笑", "主动帮同学讲题", "带头组织了一场课间小游戏"],
    introvert: ["一个人静静看书", "在角落默默做题", "课间很少说话，只是听着"],
    disciplined: ["按计划完成了今天的复习", "提前预习了明天的课程", "把错题整理进本子"],
    careless: ["作业又拖到最后才写", "上课时偷偷玩了会儿手机", "把课本落在宿舍了"],
    optimistic: ["考砸了也笑着说下次再来", "鼓励同桌别灰心", "哼着歌走进教室"],
    sensitive: ["因为一句玩笑闷闷不乐", "在意同学对自己的看法", "眼圈有点红"],
    resilient: ["模拟考失利后继续埋头苦学", "膝盖擦伤了还在坚持跑操", "失败了也不肯服输"],
    impatient: ["做题卡住时急得抓头发", "催着同学快点去食堂", "因为排队和同学拌了嘴"],
    quiet: ["安静地在图书馆自习", "认真做着手抄笔记", "轻声问了老师一道题"],
    ambitious: ["熬夜刷完了整套理综", "给自己定了更高的目标", "盯着成绩单发了很久的呆"],
    chill: ["趴在栏杆上放空", "看了一节课外闲书", "对排名不太在意"],
    stubborn: ["为一道题和老师争了半天", "坚持用自己的一套方法复习", "别人劝也不听"],
    melancholy: ["望着窗外发了很久的呆", "听着一首慢歌红了眼眶", "把心事都写进了日记"],
    solitary: ["独自在操场角落坐着", "避开人群自己吃饭", "戴上了耳机不想说话"],
    gloomy: ["一整天都提不起精神", "把自己关在宿舍里", "对什么都提不起兴趣"],
    easygoing: ["和谁都能聊上几句", "笑着答应了帮同学的忙", "安静地看别人打闹"],
    humorous: ["讲了句笑话逗笑全班", "把老师的口误编成了段子", "模仿同学逗得大家前仰后合"],
    steady: ["不急不缓地完成作业", "把复习计划排得井井有条", "面对考试显得很从容"],
    competitive: ["暗暗把同桌当成了对手", "名次下滑后加倍努力", "盯着排行榜看自己第几"],
    idealist: ["谈起未来时眼睛发亮", "为一次失利的考试失落很久", "在作文里写下了自己的理想"],
    practical: ["算着时间安排复习", "把错题按类型分类整理", "和同学讨论志愿填报"],
    careful: ["把笔记整理得整整齐齐", "检查了三遍才交卷", "发现并订正了一个小错误"],
    impulsive: ["一时冲动和同学吵了几句", "没想清楚就报名了竞赛", "下课后冲去打球忘了吃饭"],
    warmhearted: ["帮同学打了一壶热水", "主动留下来擦黑板", "给生病的同桌带了药"],
    perfectionist: ["因为一道错题懊恼了半天", "把作文改了第五遍", "对自己的作业要求近乎苛刻"],
    sociable: ["组织大家一起去食堂", "在班级群里活跃气氛", "和几个同学约好周末出去玩"],
    confident: ["在辩论赛上侃侃而谈", "第一个举手报名了竞赛", "被质疑时依然坚持自己的答案"],
    composed: ["考试前依然按部就班复习", "遇到突发状况也能冷静处理", "不慌不忙地整理着试卷"],
    passionate: ["报名参加了三项比赛", "在班会课上讲得眉飞色舞", "拉着同学一起晨跑"],
    openminded: ["被误会后一笑而过", "把失利当作一次经验", "主动和闹别扭的同学和解"],
    anxious: ["反复检查自己的作业", "担心明天的考试到睡不着", "总觉得自己哪里没做好"],
    pessimistic: ["觉得这次肯定又考砸了", "对什么都提不起兴趣", "提前做好了最坏的打算"],
    inferior: ["不敢举手回答老师的问题", "觉得自己拖了班级后腿", "低着头躲开同学的目光"],
    irritable: ["因为一点小事和同桌发了火", "摔了一下笔又捡起来", "排队时不耐烦地催促前面的人"],
  };
  G.BOARDING_TYPES = [
    { k: "day", n: "全走读（无住宿）", desc: "所有学生每天通勤，不受宿舍床位限制。" },
    { k: "mixed", n: "走宿混校（有住宿但不全住）", desc: "宿舍床位有限，部分学生住宿、部分走读。" },
    { k: "full", n: "全住宿（无走读）", desc: "所有学生住校，容量同时受教学楼与宿舍限制。" },
  ];

  G.WEEK_TYPES = [
    { k: "weekly_double", n: "每周双休（周六、周日）" },
    { k: "weekly_single", n: "每周单休（周日）" },
    { k: "biweekly_double", n: "每两周双休（单周单休、双周双休）" },
    { k: "biweekly_single", n: "每两周单休（单周不休、双周周日休）" },
  ];

  // 运动会项目：base 为高中组常见成绩区间
  G.SPORTS_EVENTS = [
    { k: "m100", n: "100米", unit: "秒", lo: 11.2, hi: 13.8, lower: true },
    { k: "m200", n: "200米", unit: "秒", lo: 23.0, hi: 28.5, lower: true },
    { k: "m400", n: "400米", unit: "秒", lo: 51.0, hi: 63.0, lower: true },
    { k: "m800", n: "800米", unit: "秒", lo: 122.0, hi: 165.0, lower: true },
    { k: "m1500", n: "1500米", unit: "秒", lo: 265.0, hi: 345.0, lower: true },
    { k: "relay", n: "4×100米接力", unit: "秒", lo: 44.5, hi: 52.5, lower: true },
    { k: "hurdle", n: "110米栏", unit: "秒", lo: 14.8, hi: 19.5, lower: true },
    { k: "longjump", n: "跳远", unit: "米", lo: 5.4, hi: 6.9, lower: false },
    { k: "triplejump", n: "三级跳远", unit: "米", lo: 11.2, hi: 13.8, lower: false },
    { k: "highjump", n: "跳高", unit: "米", lo: 1.45, hi: 1.88, lower: false },
    { k: "shotput", n: "铅球", unit: "米", lo: 8.5, hi: 14.5, lower: false },
    { k: "javelin", n: "标枪", unit: "米", lo: 33.0, hi: 56.0, lower: false },
    { k: "discus", n: "铁饼", unit: "米", lo: 28.0, hi: 46.0, lower: false },
    { k: "medicine", n: "实心球", unit: "米", lo: 10.0, hi: 17.0, lower: false },
  ];

  G.COLORS = ["#3b7ddd", "#e05b5b", "#e0a13b", "#3ba86b", "#8e5be0", "#5bb6e0", "#d05bb0", "#6b8e23"];
})();
