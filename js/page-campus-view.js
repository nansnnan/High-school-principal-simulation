/* 页面：校园布局（canvas 绘图） */
(function () {
  const G = window.G;
  G.pages = G.pages || {};

  G.drawCampus = function (canvas) {
    if (!canvas || !G.game) return;
    const g = G.game;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(320, rect.width);
    const H = Math.max(300, rect.height || 460);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 草地
    ctx.fillStyle = "#dbe9c8"; ctx.fillRect(0, 0, W, H);
    // 道路（十字）
    ctx.fillStyle = "#e7dcc2";
    ctx.fillRect(W * 0.46, 0, W * 0.08, H);
    ctx.fillRect(0, H * 0.46, W, H * 0.08);

    const f = g.facilities;
    const put = (x, y, w, h, label, lv, color) => {
      if (!lv) return;
      ctx.fillStyle = color || "#cbb98e";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = "#4a3b26"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(label, x + w / 2, y + h / 2 + 4);
      // 等级小点
      for (let i = 0; i < lv; i++) { ctx.fillStyle = "#8a6a3a"; ctx.fillRect(x + 4 + i * 6, y + 4, 4, 4); }
    };
    // 教学楼（左上）
    const cl = f.classroom || 0;
    put(W * 0.04, H * 0.06, W * 0.34, H * 0.3, "教学楼", cl, "#d8c49a");
    // 实验楼 / 图书馆（右上）
    put(W * 0.6, H * 0.05, W * 0.16, H * 0.16, "实验楼", f.lab || 0, "#c8d4b0");
    put(W * 0.79, H * 0.05, W * 0.16, H * 0.16, "图书馆", f.library || 0, "#c8d4b0");
    // 食堂 / 体育馆（右下）
    put(W * 0.6, H * 0.62, W * 0.16, H * 0.16, "食堂", f.canteen || 0, "#e2c9a4");
    put(W * 0.79, H * 0.62, W * 0.16, H * 0.16, "体育馆", f.gym || 0, "#bfcfd8");
    // 宿舍（左下，多栋）
    const dLv = f.dorm || 0;
    if (dLv) {
      ctx.fillStyle = "#cfc1a0";
      const cols = Math.min(3, dLv);
      for (let i = 0; i < cols; i++) {
        ctx.fillRect(W * 0.05 + i * W * 0.11, H * 0.62, W * 0.09, H * 0.16);
        ctx.strokeStyle = "#8a6a3a"; ctx.strokeRect(W * 0.05 + i * W * 0.11, H * 0.62, W * 0.09, H * 0.16);
      }
      ctx.fillStyle = "#4a3b26"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("宿舍", W * 0.05 + W * 0.09, H * 0.82);
    }
    // 运动场（中央椭圆跑道）
    ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(W * 0.55, H * 0.3, W * 0.2, H * 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#b7cfa0"; ctx.beginPath();
    ctx.ellipse(W * 0.55, H * 0.3, W * 0.17, H * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a3b26"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(f.field ? "运动场" : "操场（未建）", W * 0.55, H * 0.3 + 4);

    // 医务室 / 心理室（小方块）
    put(W * 0.36, H * 0.62, W * 0.09, H * 0.1, "医务", f.clinic || 0, "#e6d6b8");
    put(W * 0.36, H * 0.75, W * 0.09, H * 0.1, "心理", f.psych || 0, "#d8cbe6");

    // 学生小点
    const active = g.students.filter((s) => s.status === "在读");
    const n = Math.min(80, active.length);
    for (let i = 0; i < n; i++) {
      const seed = G.seeded("campus" + i + g.time.day);
      const x = 20 + seed() * (W - 40), y = 20 + seed() * (H - 40);
      ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(179,69,47,.7)"; ctx.fill();
    }
    ctx.fillStyle = "#4a3b26"; ctx.font = "12px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${g.cfg.name} · 在校 ${active.length} 人`, 12, 20);
  };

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
        <div class="map-wrap"><canvas id="campus-canvas"></canvas></div>
        <div class="card" style="margin-top:12px">
          <h2>校园设施 <span class="r">当前 ${G.allClasses().length} 个班级</span></h2>
          <div class="grid g3">
            ${items.map(([n, lv, d]) => `<div class="stat-box"><div class="v" style="font-size:15px">${n} ${lv ? "Lv." + lv : "未建"}</div><div class="l">${d}</div></div>`).join("")}
          </div>
        </div>`;
    },
    afterRender(view) {
      G.drawCampus(view.querySelector("#campus-canvas"));
    },
  };
})();
