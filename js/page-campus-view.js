/* 页面：校园布局（canvas 绘图） */
(function () {
  const G = window.G;
  G.pages = G.pages || {};

  G.pages.school = {
    title: "校园",
    desc: "校园布局与设施分布",
    render() {
      const g = G.game;
      const f = g.facilities;
      const items = [
        ["教学楼", f.classroom, "决定班级容量"],
        ["宿舍", f.dorm, "提供住宿床位"],
        ["食堂", f.canteen, "提供三餐、补充饮食"],
        ["实验楼", f.lab, "提升理科"],
        ["图书馆", f.library, "提升文科"],
        ["体育馆", f.gym, "提升健康"],
        ["运动场", f.field, "举办运动会"],
        ["艺术楼", f.art, "艺术活动"],
        ["医务室", f.clinic, "降低病假"],
        ["心理咨询室", f.psych, "改善心理"],
      ];
      return `
        <div class="card">
          <h2>校园设施 <span class="r">当前 ${G.allClasses().length} 个班级</span></h2>
          <div class="grid g3">
            ${items.map(([n, lv, d]) => `<div class="stat-box"><div class="v" style="font-size:15px">${n} ${lv ? "Lv." + lv : "未建"}</div><div class="l">${d}</div></div>`).join("")}
          </div>
        </div>`;
    },
  };
})();
