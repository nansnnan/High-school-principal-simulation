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
    const H = Math.max(320, rect.height || 460);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 草地渐变
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, "#dbeac6"); grd.addColorStop(1, "#c6dbaa");
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);

    // 道路（带边线）
    const roadW = W * 0.07;
    ctx.fillStyle = "#e7dcc2";
    ctx.fillRect(W * 0.465, 0, roadW, H);
    ctx.fillRect(0, H * 0.47, W, W * 0.045);
    ctx.strokeStyle = "#cdbb98"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W * 0.465, 0); ctx.lineTo(W * 0.465, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, H * 0.47); ctx.lineTo(W, H * 0.47); ctx.stroke();

    const f = g.facilities;
    // 建筑绘制：墙体 + 屋顶 + 窗户 + 门
    const building = (x, y, w, h, label, lv, color) => {
      if (!lv) return;
      // 阴影
      ctx.fillStyle = "rgba(0,0,0,.08)";
      ctx.fillRect(x + 3, y + 3, w, h);
      // 墙体
      ctx.fillStyle = color || "#d7c39a";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#9a7b4f"; ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, w, h);
      // 屋顶
      ctx.fillStyle = "#8f6b3f";
      ctx.beginPath();
      ctx.moveTo(x - 4, y); ctx.lineTo(x + w / 2, y - Math.max(8, h * 0.22)); ctx.lineTo(x + w + 4, y);
      ctx.closePath(); ctx.fill();
      // 窗户
      ctx.fillStyle = "#bcd3e0";
      const cols = Math.max(2, Math.floor(w / 22));
      const rows = Math.max(1, Math.floor(h / 26));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = x + 8 + c * ((w - 16) / cols) + 3;
          const wy = y + 8 + r * ((h - 16) / Math.max(1, rows));
          if (wy + 8 > y + h - 8) continue;
          ctx.fillRect(wx, wy, (w - 16) / cols - 6, Math.min(8, (h - 16) / Math.max(1, rows) - 6));
        }
      }
      // 门
      ctx.fillStyle = "#6b4e2a";
      ctx.fillRect(x + w / 2 - 6, y + h - 14, 12, 14);
      // 标签
      ctx.fillStyle = "#3f3427"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(label + (lv ? " Lv." + lv : ""), x + w / 2, y + h / 2 + 4);
      // 等级点
      for (let i = 0; i < lv; i++) { ctx.fillStyle = "#8a6a3a"; ctx.fillRect(x + 4 + i * 6, y + 4, 4, 4); }
    };

    building(W * 0.04, H * 0.08, W * 0.34, H * 0.28, "教学楼", f.classroom || 0, "#dcc79c");
    building(W * 0.6, H * 0.06, W * 0.16, H * 0.15, "实验楼", f.lab || 0, "#c8d4b0");
    building(W * 0.79, H * 0.06, W * 0.16, H * 0.15, "图书馆", f.library || 0, "#c8d4b0");
    building(W * 0.6, H * 0.62, W * 0.16, H * 0.15, "食堂", f.canteen || 0, "#e3caa5");
    building(W * 0.79, H * 0.62, W * 0.16, H * 0.15, "体育馆", f.gym || 0, "#bfcfd8");
    // 宿舍多栋
    const dLv = f.dorm || 0;
    if (dLv) {
      const cols = Math.min(3, dLv);
      for (let i = 0; i < cols; i++) {
        building(W * 0.04 + i * W * 0.115, H * 0.62, W * 0.095, H * 0.15, i === 0 ? "宿舍" : "", dLv, "#d0c2a1");
      }
    }
    building(W * 0.36, H * 0.62, W * 0.09, H * 0.1, "医务", f.clinic || 0, "#e6d6b8");
    building(W * 0.36, H * 0.76, W * 0.09, H * 0.1, "心理", f.psych || 0, "#dccbe8");

    // 运动场（跑道 + 内场 + 分道线 + 球门）
    const ox = W * 0.56, oy = H * 0.34, rx = W * 0.2, ry = H * 0.11;
    ctx.fillStyle = "#c96d4a";
    ctx.beginPath(); ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5f9b52";
    ctx.beginPath(); ctx.ellipse(ox, oy, rx * 0.82, ry * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath(); ctx.ellipse(ox, oy, rx * (0.82 + i * 0.06), ry * (0.75 + i * 0.08), 0, 0, Math.PI * 2); ctx.stroke();
    }
    // 球门
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.strokeRect(ox - rx * 0.82, oy - 6, 6, 12);
    ctx.strokeRect(ox + rx * 0.82 - 6, oy - 6, 6, 12);
    ctx.fillStyle = "#3f3427"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(f.field ? "运动场" : "操场（未建运动场）", ox, oy + 4);

    // 篮球场
    const bx = W * 0.34, by = H * 0.4;
    ctx.fillStyle = "#c9a06a"; ctx.fillRect(bx, by, W * 0.09, H * 0.13);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1;
    ctx.strokeRect(bx + 2, by + 2, W * 0.09 - 4, H * 0.13 - 4);
    ctx.beginPath(); ctx.moveTo(bx + W * 0.045, by + 2); ctx.lineTo(bx + W * 0.045, by + H * 0.13 - 2); ctx.stroke();

    // 旗杆
    ctx.strokeStyle = "#8a8a8a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W * 0.52, H * 0.08); ctx.lineTo(W * 0.52, H * 0.2); ctx.stroke();
    ctx.fillStyle = "#c0392b"; ctx.fillRect(W * 0.52, H * 0.08, 16, 10);

    // 树
    for (let i = 0; i < 14; i++) {
      const seed = G.seeded("tree" + i);
      const tx = 10 + seed() * (W - 20), ty = 10 + seed() * (H - 20);
      ctx.fillStyle = "#6b4a2a"; ctx.fillRect(tx - 1, ty, 3, 8);
      ctx.beginPath(); ctx.arc(tx, ty - 4, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#4f8f4a"; ctx.fill();
    }

    // 学生小点
    const active = g.students.filter((s) => s.status === "在读");
    const n = Math.min(90, active.length);
    for (let i = 0; i < n; i++) {
      const seed = G.seeded("campus" + i + g.time.day);
      const x = 20 + seed() * (W - 40), y = 20 + seed() * (H - 40);
      ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(179,69,47,.75)"; ctx.fill();
    }
    ctx.fillStyle = "#3f3427"; ctx.font = "12px sans-serif"; ctx.textAlign = "left";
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
