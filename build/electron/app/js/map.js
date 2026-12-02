/* 地图渲染：县 / 市 / 省 / 全国，支持缩放与拖拽 */
(function () {
  const G = window.G;

  const COLORS = {
    bg: "#d7e4ec",
    land: "#f4e6c5",
    landAlt: "#ead7b0",
    stroke: "#a8874f",
    strokeHi: "#7d6136",
    school: "#8a6a3a",
    player: "#b3452f",
    text: "#4a3b26",
  };

  G._mapView = { zoom: 1, x: 0, y: 0 };

  function project(lon, lat, bbox, W, H, pad) {
    const midLat = (bbox[1] + bbox[3]) / 2;
    const kx = Math.cos((midLat * Math.PI) / 180) || 1;
    const w = (bbox[2] - bbox[0]) * kx || 1;
    const h = bbox[3] - bbox[1] || 1;
    const s = Math.min((W - pad * 2) / w, (H - pad * 2) / h);
    const ox = (W - w * s) / 2;
    const oy = (H - h * s) / 2;
    return [
      ox + (lon - bbox[0]) * kx * s,
      oy + (bbox[3] - lat) * s,
    ];
  }

  function bboxOf(features) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const f of features) {
      x0 = Math.min(x0, f.b[0]); y0 = Math.min(y0, f.b[1]);
      x1 = Math.max(x1, f.b[2]); y1 = Math.max(y1, f.b[3]);
    }
    if (x0 > x1) return [73, 18, 135, 54];
    return [x0, y0, x1, y1];
  }

  G.mapData = function (level) {
    const g = G.game;
    let features = [], schools = [], label = "";
    if (level === "national") {
      features = window.GEO.provinces;
      schools = G.candidatePool("national");
      label = "全国";
    } else if (level === "prov") {
      features = G.citiesOfProvince(g.cfg.provCode);
      if (!features.length) features = G.countiesOfProvince(g.cfg.provCode);
      schools = G.candidatePool("prov");
      label = g.cfg.prov;
    } else if (level === "city") {
      features = G.countiesOfCity(g.cfg.cityCode);
      schools = G.candidatePool("city");
      label = g.cfg.city;
    } else {
      features = window.GEO.counties.filter((c) => c.code === g.cfg.countyCode);
      schools = G.candidatePool("county");
      label = g.cfg.county;
    }
    return { features, schools, label, level };
  };

  function pointInRings(x, y, g) {
    let inside = false;
    for (const flat of g) {
      const n = flat.length / 2;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = flat[i * 2], yi = flat[i * 2 + 1];
        const xj = flat[j * 2], yj = flat[j * 2 + 1];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
    return inside;
  }

  function pointOf(school, f) {
    const rnd = G.seeded("pt" + school.id);
    const cx = f && f.c ? f.c[0] : (school.x != null ? school.x : 105);
    const cy = f && f.c ? f.c[1] : (school.y != null ? school.y : 35);
    if (!f || !f.g || !f.g.length) return [cx, cy];
    const span = Math.min(f.b[2] - f.b[0], f.b[3] - f.b[1]) * 0.28;
    // 在区域内随机取点，确保不落到境外或海里
    for (let k = 0; k < 40; k++) {
      const p = [cx + (rnd() - 0.5) * span, cy + (rnd() - 0.5) * span];
      if (pointInRings(p[0], p[1], f.g)) return p;
    }
    if (pointInRings(cx, cy, f.g)) return [cx, cy];
    // 以大范围的随机点做兜底，仍限制在区域内
    const b = f.b;
    for (let k = 0; k < 80; k++) {
      const p = [b[0] + rnd() * (b[2] - b[0]), b[1] + rnd() * (b[3] - b[1])];
      if (pointInRings(p[0], p[1], f.g)) return p;
    }
    return null;
  }

  function draw(canvas) {
    if (!canvas || !window.GEO || !G.game) return;
    const level = canvas._level || "county";
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(240, rect.width);
    const H = Math.max(240, rect.height || 420);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const { features, schools, label } = G.mapData(level);
    if (!features.length) {
      ctx.fillStyle = COLORS.text;
      ctx.font = "13px sans-serif";
      ctx.fillText("暂无地图数据", 16, 30);
      return;
    }
    const bbox = bboxOf(features);
    const pad = 24;
    const v = G._mapView;

    const proj = (lon, lat) => {
      const p = project(lon, lat, bbox, W, H, pad);
      return [
        (p[0] - W / 2) * v.zoom + W / 2 + v.x,
        (p[1] - H / 2) * v.zoom + H / 2 + v.y,
      ];
    };

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);

    let idx = 0;
    for (const f of features) {
      ctx.beginPath();
      for (const flat of f.g) {
        const n = flat.length / 2;
        for (let i = 0; i < n; i++) {
          const p = proj(flat[i * 2], flat[i * 2 + 1]);
          if (i === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.closePath();
      }
      ctx.fillStyle = idx % 2 ? COLORS.landAlt : COLORS.land;
      ctx.fill("evenodd");
      ctx.strokeStyle = COLORS.stroke;
      ctx.lineWidth = Math.min(2.2, 0.9 + v.zoom * 0.16);
      ctx.stroke();
      idx++;
    }

    const hits = [];
    const fmap = {};
    for (const f of features) if (f.code) fmap[f.code] = f;
    const featBySchool = (s) => {
      if (s.countyCode && fmap[s.countyCode]) return fmap[s.countyCode];
      if (s.cityCode && fmap[s.cityCode]) return fmap[s.cityCode];
      if (s.provCode && fmap[s.provCode]) return fmap[s.provCode];
      return null;
    };
    const showLabels = schools.length <= 60 || v.zoom > 1.9;
    for (const s of schools) {
      const f = featBySchool(s);
      const pos = pointOf(s, f);
      if (!pos) continue;
      const p = proj(pos[0], pos[1]);
      const r = 2.4 + Math.min(3, v.zoom * 0.5);
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.school;
      ctx.fill();
      hits.push({ x: p[0], y: p[1], school: s, player: false });
      if (showLabels && s.level === "county") {
        ctx.fillStyle = "rgba(74,59,38,0.85)";
        ctx.font = "9px sans-serif";
        ctx.fillText(s.name, p[0] + 4, p[1] - 3);
      }
    }

    const playerFeat = level === "county"
      ? window.GEO.counties.find((c) => c.code === G.game.cfg.countyCode)
      : level === "city"
        ? window.GEO.counties.find((c) => c.code === G.game.cfg.countyCode)
        : level === "prov"
          ? G.findCity(G.game.cfg.cityCode)
          : G.findProvince(G.game.cfg.provCode);
    if (playerFeat) {
      const [lon, lat] = playerFeat.c;
      const p = proj(lon, lat);
      drawStar(ctx, p[0], p[1], 7 + Math.min(4, v.zoom), COLORS.player);
      ctx.fillStyle = COLORS.player;
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(G.game.cfg.name, p[0] + 9, p[1] + 3);
      hits.push({ x: p[0], y: p[1], player: true, school: { name: G.game.cfg.name, level: "player" } });
    }

    ctx.fillStyle = COLORS.text;
    ctx.font = "12px sans-serif";
    ctx.fillText(label + " · 共 " + schools.length + " 所其他学校 · 缩放 " + v.zoom.toFixed(1) + "x", 10, 18);
    ctx.fillStyle = COLORS.player;
    ctx.fillText("● 本校", W - 70, 18);

    canvas._hits = hits;

    if (!canvas._bound) {
      canvas._bound = true;
      canvas.style.cursor = "grab";
      canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.25 : 0.8;
        G._mapView.zoom = G.clamp(G._mapView.zoom * factor, 1, 12);
        if (G._mapView.zoom <= 1) { G._mapView.x = 0; G._mapView.y = 0; }
        draw(canvas);
      }, { passive: false });
      let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
      canvas.addEventListener("pointerdown", (e) => {
        dragging = true; sx = e.clientX; sy = e.clientY;
        ox = G._mapView.x; oy = G._mapView.y;
        canvas.style.cursor = "grabbing";
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        G._mapView.x = ox + (e.clientX - sx);
        G._mapView.y = oy + (e.clientY - sy);
        draw(canvas);
      });
      const endDrag = () => { dragging = false; canvas.style.cursor = "grab"; };
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);
      canvas.addEventListener("pointerleave", endDrag);
    }

    canvas.onclick = (e) => {
      if (!canvas._onPick) return;
      const rect2 = canvas.getBoundingClientRect();
      const mx = e.clientX - rect2.left, my = e.clientY - rect2.top;
      let best = null, bd = 18;
      for (const h of (canvas._hits || [])) {
        const d = Math.hypot(h.x - mx, h.y - my);
        if (d < bd) { bd = d; best = h; }
      }
      if (best) canvas._onPick(best);
    };
  }

  G.renderMap = function (canvas, level, onPick) {
    canvas._level = level;
    canvas._onPick = onPick || null;
    draw(canvas);
  };

  function drawStar(ctx, cx, cy, r, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const x = cx + Math.cos(ang) * rr;
      const y = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgba(90,70,40,0.55)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
})();
