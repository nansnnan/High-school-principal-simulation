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
      name: "教学楼", icon: "🏫", desc: "提供教室与班级容量", max: 6,
      cap: [0, 8, 16, 26, 34, 42, 48],
      cost: [0, 900, 1600, 2600, 3600, 4800, 6000],
      upkeep: [0, 8, 14, 22, 32, 44, 60],
      effect: "每级增加 6 个班级容量",
    },
    dorm: {
      name: "学生宿舍", icon: "🛏️", desc: "提供住宿床位，改善健康", max: 6,
      cap: [0, 512, 1024, 1536, 2048, 2560, 3072],
      cost: [0, 700, 1200, 2000, 2800, 3800, 4800],
      upkeep: [0, 6, 11, 17, 24, 34, 46],
      effect: "住宿生健康与心理更好",
    },
    canteen: {
      name: "食堂", icon: "🍚", desc: "保障饮食，提升健康", max: 6,
      cap: [0, 400, 800, 1300, 1900, 2600, 3400],
      cost: [0, 400, 700, 1100, 1600, 2200, 2900],
      upkeep: [0, 4, 7, 11, 16, 22, 30],
      effect: "每级提升饮食质量与健康",
    },
    lab: {
      name: "实验楼", icon: "🔬", desc: "理化生实验教学", max: 5,
      cap: [0, 10, 20, 32, 46, 60],
      cost: [0, 600, 1100, 1800, 2600, 3500],
      upkeep: [0, 5, 9, 14, 20, 28],
      effect: "提升理科成绩",
    },
    library: {
      name: "图书馆", icon: "📚", desc: "自主学习与阅读", max: 5,
      cap: [0, 200, 400, 700, 1000, 1400],
      cost: [0, 500, 900, 1500, 2200, 3000],
      upkeep: [0, 4, 6, 10, 14, 20],
      effect: "提升文科成绩与学习效率",
    },
    gym: {
      name: "体育馆", icon: "🏀", desc: "体育教学与活动", max: 4,
      cap: [0, 300, 600, 1000, 1500],
      cost: [0, 800, 1400, 2200, 3200],
      upkeep: [0, 7, 12, 19, 27],
      effect: "提升健康与体育课质量",
    },
    field: {
      name: "运动场", icon: "🏃", desc: "操场与跑道", max: 3,
      cap: [0, 600, 1200, 2000],
      cost: [0, 400, 700, 1200],
      upkeep: [0, 2, 4, 7],
      effect: "提升健康，举办运动会需要",
    },
    art: {
      name: "艺术楼", icon: "🎨", desc: "音乐美术教室", max: 3,
      cap: [0, 200, 400, 700],
      cost: [0, 450, 800, 1300],
      upkeep: [0, 3, 5, 8],
      effect: "提升艺术活动效果",
    },
    clinic: {
      name: "医务室", icon: "🏥", desc: "日常医疗与体检", max: 3,
      cap: [0, 300, 700, 1200],
      cost: [0, 250, 450, 750],
      upkeep: [0, 2, 4, 6],
      effect: "降低病假，提升健康",
    },
    psych: {
      name: "心理咨询室", icon: "🧠", desc: "心理疏导", max: 3,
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
