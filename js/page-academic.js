/* 页面：招生 / 高考 */
(function () {
  const G = window.G;

  function recruitYearInfo() {
    const g = G.game;
    const t = G.dateFromDay(g.time.day);
    return { year: t.y, month: t.m, day: t.d, r: g.recruit };
  }

  G.pages.recruit = {
    title: "招生",
    desc: "设定中考录取分数线，决定生源质量与数量",
    render() {
      const g = G.game;
      const t = G.dateFromDay(g.time.day);
      const r = g.recruit;
      const year = t.y;
      const inWindow = t.m === 7 && t.d <= 15;
      const pv = r && r.year === year ? G.recruitPreview(g.midLine) : null;
      const isInner = g.cfg.prov === "内蒙古自治区" && year >= 2012;
      const hist = (g.history.recruit || []).slice().reverse();
      return `
        <div class="grid g4" style="margin-bottom:14px">
          <div class="stat-box"><div class="v">${year}</div><div class="l">招生年份</div><div class="sub">${inWindow ? "招生进行中" : "非招生期"}</div></div>
          <div class="stat-box"><div class="v">${g.midLine}</div><div class="l">中考录取线</div><div class="sub">满分 750</div></div>
          <div class="stat-box"><div class="v">${G.studentCapacity()}</div><div class="l">学校总容量</div><div class="sub">现有 ${g.students.filter(s => s.status !== "毕业" && s.status !== "退学" && s.status !== "转校").length} 人 · ${({day:"全走读",mixed:"走宿混校",full:"全住宿"})[g.policies.boarding||"mixed"]}</div></div>
          <div class="stat-box"><div class="v">${G.reputationLabel(g.reputation)}</div><div class="l">学校声誉 ${Math.round(g.reputation)}</div></div>
        </div>

        <div class="card">
          <h2>当年招生 <span class="r">${r && r.year === year ? "7月1日放线 · 7月15日录取" : "尚未开始"}</span></h2>
          ${r && r.year === year ? `
            <div class="row" style="margin-bottom:12px">
              <label class="fld" style="flex:1;min-width:200px"><span>中考录取分数线（300 - 750）</span>
                <input type="number" id="midline" value="${g.midLine}" min="300" max="750" step="5" data-change="setMidLine">
              </label>
              <div class="row">
                <button class="btn sm ghost" data-act="midlineStep" data-d="-10">-10</button>
                <button class="btn sm ghost" data-act="midlineStep" data-d="10">+10</button>
              </div>
            </div>
            <div class="grid g3">
              <div class="stat-box"><div class="v">${r.N}</div><div class="l">本县中考考生</div></div>
              <div class="stat-box"><div class="v">${pv ? pv.pass : "—"}</div><div class="l">预计达线人数</div></div>
              <div class="stat-box"><div class="v">${pv ? pv.admitted : "—"}</div><div class="l">预计录取人数</div><div class="sub">吸引力 ${pv ? Math.round(pv.attract * 100) + "%" : "—"}</div></div>
            </div>
            <div class="hint" style="margin-top:10px">分数线越高，生源质量越好但人数越少；新学校声誉低，即使分数线相同，好学生也更愿意去老牌学校。</div>
            ${r.result ? `<div class="card" style="background:var(--panel2);margin-top:12px">
              <div class="kv"><span class="k">今年录取结果</span><span class="v">实际录取 ${r.result.count} 人（分数线 ${r.result.line}）</span></div>
            </div>` : ""}
          ` : `<div class="empty">当前不在招生期。每年 7 月 1 日开始招生，7 月 15 日统计录取。</div>`}
        </div>

        <div class="card">
          <h2>学费</h2>
          <div class="row">
            <label class="fld"><span>每学期学费（元）</span>
              <input type="number" value="${g.tuition}" min="0" max="8000" step="100" data-change="setTuition">
            </label>
            <div class="hint" style="max-width:360px">${isInner ? "根据自治区政策，2012 年起内蒙古所有公办高中免收学费，本项不产生收入。" : "学费是学校主要收入来源之一，但过高会降低报考意愿。"}</div>
          </div>
          <div class="row" style="margin-top:10px">
            <label class="fld"><span>住宿费（元/学期）</span><input type="number" value="${g.fees.lodging}" min="0" max="5000" step="50" data-change="setFee" data-k="lodging"></label>
            <label class="fld"><span>书本费（元/学期）</span><input type="number" value="${g.fees.books}" min="0" max="3000" step="50" data-change="setFee" data-k="books"></label>
            <div class="hint" style="max-width:320px">住宿费按住宿生收取，书本费按全体学生收取（每学期一次）；${isInner ? "2012 年起内蒙古免收书本费。" : ""}</div>
          </div>
        </div>

        <div class="card">
          <h2>历年录取 <span class="r">${hist.length} 届</span></h2>
          ${hist.length ? `<div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>年份</th><th>分数线</th><th>达线人数</th><th>录取人数</th><th>吸引力</th></tr></thead>
            <tbody>${hist.map(h => `<tr><td>${h.year}</td><td>${h.line}</td><td>${h.pass}</td><td>${h.count}</td><td>${Math.round((h.attract || 0) * 100)}%</td></tr>`).join("")}</tbody>
          </table></div>` : `<div class="empty">暂无录取记录</div>`}
        </div>`;
    },
  };

  G.actions.setMidLine = function (el) {
    const v = G.clamp(+el.value || 480, 300, 750);
    G.game.midLine = v;
    if (G.game.recruit) G.game.recruit.line = v;
    G.refreshView();
  };
  G.actions.midlineStep = function (el) {
    G.game.midLine = G.clamp(G.game.midLine + (+el.dataset.d), 300, 750);
    if (G.game.recruit) G.game.recruit.line = G.game.midLine;
    G.refreshView();
  };
  G.actions.setFee = function (el) {
    G.game.fees[el.dataset.k] = G.clamp(+el.value || 0, 0, 5000);
    G.toast("费用已更新");
  };
  G.actions.setTuition = function (el) {
    G.game.tuition = G.clamp(+el.value || 0, 0, 8000);
    G.toast("学费已更新");
  };

  // ---------- 高考 ----------
  G._gkTab = "score";
  G._gkRankLv = "county";

  function scoreChart(canvas, data) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const padL = 38, padR = 14, padT = 22, padB = 26;
    const minY = 200, maxY = 750;
    const n = data.length;
    const X = (i) => padL + (W - padL - padR) * (n <= 1 ? 0.5 : i / (n - 1));
    const Y = (v) => padT + (H - padT - padB) * (1 - (v - minY) / (maxY - minY));
    ctx.strokeStyle = "rgba(120,90,50,.16)";
    ctx.fillStyle = "#8b7a5e";
    ctx.font = "10px sans-serif";
    for (let v = 300; v <= 750; v += 100) {
      ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(W - padR, Y(v)); ctx.stroke();
      ctx.fillText(v, 6, Y(v) + 3);
    }
    const series = [
      { k: "top", c: "#b07a3a", name: "特殊类型/一本线" },
      { k: "bach", c: "#4f7d4a", name: "本科线" },
    ];
    for (const s of series) {
      ctx.beginPath();
      ctx.strokeStyle = s.c;
      ctx.lineWidth = 2;
      data.forEach((d, i) => {
        const x = X(i), y = Y(d[s.k]);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      // 点
      data.forEach((d, i) => {
        ctx.beginPath();
        ctx.arc(X(i), Y(d[s.k]), 2, 0, Math.PI * 2);
        ctx.fillStyle = s.c; ctx.fill();
      });
    }
    // 年份标签
    const step = Math.max(1, Math.ceil(n / 10));
    data.forEach((d, i) => {
      if (i % step === 0 || i === n - 1) {
        ctx.fillStyle = "#8b7a5e";
        ctx.fillText(d.year, X(i) - 12, H - 8);
      }
    });
    let lx = padL;
    for (const s of series) {
      ctx.fillStyle = s.c; ctx.fillRect(lx, 4, 8, 8);
      ctx.fillStyle = "#8b7a5e"; ctx.fillText(s.name, lx + 12, 12);
      lx += 140;
    }
  }

  G.pages.gaokao = {
    title: "高考档案",
    desc: "分数线、成绩与排行榜",
    render() {
      const g = G.game;
      const t = G.dateFromDay(g.time.day);
      const tab = G._gkTab;
      const tabs = `
        <div class="tabs">
          <div class="tab ${tab === "score" ? "active" : ""}" data-act="gkTab" data-t="score">高考成绩</div>
          <div class="tab ${tab === "line" ? "active" : ""}" data-act="gkTab" data-t="line">分数线</div>
          <div class="tab ${tab === "rank" ? "active" : ""}" data-act="gkTab" data-t="rank">排行榜</div>
          <div class="tab ${tab === "985" ? "active" : ""}" data-act="gkTab" data-t="985">985 录取</div>
        </div>`;
      return tabs + (tab === "score" ? this.scoreTab(yearNow()) : tab === "line" ? this.lineTab(yearNow()) : tab === "rank" ? this.rankTab() : this.nineTab());
    },
    scoreTab(year) {
      const g = G.game;
      const list = g.history.college.slice().reverse();
      return `
        <div class="card">
          <h2>历年高考成绩</h2>
          ${list.length ? `<div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>年份</th><th>参考人数</th><th>一本</th><th>一本率</th><th>本科</th><th>本科率</th><th>985</th><th>平均分</th><th>一本线(史/物)</th></tr></thead>
            <tbody>${list.map(c => `<tr>
              <td>${c.year}</td><td>${c.total}</td><td>${c.ben1}</td><td>${G.pct(c.total ? c.ben1 / c.total : 0)}</td>
              <td>${c.ben2}</td><td>${G.pct(c.total ? c.ben2 / c.total : 0)}</td><td>${c.top985}</td>
              <td>${Math.round(c.avg)}</td><td>${c.lineH[0]} / ${c.lineP[0]}</td>
            </tr>`).join("")}</tbody>
          </table></div>` : `<div class="empty">还没有参加过高考。首届学生于 2003 年参加高考。</div>`}
        </div>
        <div class="card">
          <h2>累计成果</h2>
          <div class="grid g4">
            <div class="stat-box"><div class="v">${g.stats.grads}</div><div class="l">累计毕业生</div></div>
            <div class="stat-box"><div class="v">${g.stats.ben1}</div><div class="l">累计一本</div></div>
            <div class="stat-box"><div class="v">${g.stats.ben2}</div><div class="l">累计本科</div></div>
            <div class="stat-box"><div class="v">${g.stats.top985}</div><div class="l">累计 985</div></div>
          </div>
        </div>`;
    },
    lineTab(year) {
      const g = G.game;
      const prov = g.cfg.prov;
      const stream = G._gkStream || "h";
      const released = g.time.day >= G.releaseDay(year);
      const upto = released ? year : year - 1;
      const data = G.scoreHistory(upto, stream);
      const cur = G.scoreLine(prov, upto, stream);
      const lines = window.SCORE_DATA.data;
      const otherRows = Object.keys(lines).map(p => {
        const d = lines[p];
        const idx = G.clamp(year - 2001, 0, 49);
        return { p, h: d.h[idx], ph: d.p[idx] };
      }).sort((a, b) => b.h[0] - a.h[0]);
      return `
        <div class="card">
          <h2>${G.esc(prov)} 高考分数线走势 <span class="r">仅展示已公布年份</span></h2>
          <div class="row" style="margin-bottom:10px">
            <button class="btn sm ${stream === "h" ? "" : "ghost"}" data-act="gkStream" data-s="h">历史类 / 文科</button>
            <button class="btn sm ${stream === "phys" ? "" : "ghost"}" data-act="gkStream" data-s="phys">物理类 / 理科</button>
          </div>
          ${released ? `<div class="grid g2" style="margin-bottom:10px">
            <div class="stat-box"><div class="v">${cur[0]}</div><div class="l">${year} 年一本/特殊类型线</div></div>
            <div class="stat-box"><div class="v">${cur[1]}</div><div class="l">${year} 年本科线</div></div>
          </div>` : `<div class="hint" style="margin-bottom:10px">今年分数线将在 ${G.monthDay(G.releaseDay(year))} 高考放榜时公布（2020 年为 7 月 23 日）。</div>
          <div class="grid g2" style="margin-bottom:10px">
            <div class="stat-box"><div class="v">${cur[0]}</div><div class="l">${upto} 年一本线</div></div>
            <div class="stat-box"><div class="v">${cur[1]}</div><div class="l">${upto} 年本科线</div></div>
          </div>`}
          <div class="chart-wrap"><canvas id="score-chart" class="chart" width="760" height="250"></canvas></div>
        </div>
        <div class="card">
          <h2>${year} 年各省分数线对比 <span class="r">统一按 750 分制折算</span></h2>
          <div class="tbl-wrap" style="max-height:340px;overflow-y:auto"><table class="tbl">
            <thead><tr><th>省份</th><th>历史类一本</th><th>历史类本科</th><th>物理类一本</th><th>物理类本科</th></tr></thead>
            <tbody>${otherRows.map(r => `<tr ${r.p === prov ? 'style="background:rgba(176,122,58,.12)"' : ""}>
              <td>${r.p}</td><td>${r.h[0]}</td><td>${r.h[1]}</td><td>${r.ph[0]}</td><td>${r.ph[1]}</td>
            </tr>`).join("")}</tbody>
          </table></div>
          <div class="hint" style="margin-top:6px">数据说明：2001-2014 为基于公开数据推算，2015-2026 为整理的实际数据，2027 年及以后为预测值。上海、江苏、浙江、海南等省已按原始总分折算为 750 分制。2003 年与 2022 年使用备用卷、难度最高，当年考生分数会明显偏低。</div>
        </div>`;
    },
    rankTab() {
      const g = G.game;
      const lv = G._gkRankLv;
      const names = { county: "县级", city: "市级", prov: "省级", national: "国家级" };
      const latest = g.history.rank[g.history.rank.length - 1];
      if (!latest) {
        return `<div class="card"><div class="empty">排行榜将在每年 6 月 30 日高考放榜后生成。</div></div>`;
      }
      const r = latest.rank[lv];
      return `
        <div class="card">
          <h2>${latest.year} 年 ${names[lv]}排行榜 <span class="r">按一本率排序</span></h2>
          <div class="map-tabs" style="margin-bottom:12px">
            ${["county", "city", "prov", "national"].map(k => `<button class="${lv === k ? "active" : ""}" data-act="gkRankLv" data-lv="${k}">${names[k]}</button>`).join("")}
          </div>
          <div class="hint" style="margin-bottom:8px">本校一本率排名：第 <b>${r.playerRank}</b> / ${r.playerTotal} 名（一本率 ${G.pct(r.playerRates.ben1)}，本科率 ${G.pct(r.playerRates.ben2)}）</div>
          <div class="tbl-wrap" style="max-height:480px;overflow-y:auto"><table class="tbl">
            <thead><tr><th>名次</th><th>学校</th><th>一本率</th><th>本科率</th></tr></thead>
            <tbody>${r.list.map((row, i) => `<tr ${row.isPlayer ? 'style="background:rgba(176,122,58,.14)"' : ""}>
              <td>${i + 1}</td>
              <td>${row.isPlayer ? "● " : ""}${G.esc(row.name)}</td>
              <td>${G.pct(row.ben1)}</td>
              <td>${G.pct(row.ben2)}</td>
            </tr>`).join("")}</tbody>
          </table></div>
        </div>`;
    },
    nineTab() {
      const g = G.game;
      const year = G._gk985Year || (g.history.college.length ? g.history.college[g.history.college.length - 1].year : null);
      const recs = g.history.college.filter(c => c.list985 && c.list985.length);
      if (!recs.length) return `<div class="card"><div class="empty">还没有学生考入 985 高校。</div></div>`;
      const cur = g.history.college.find(c => c.year === year) || recs[recs.length - 1];
      return `
        <div class="card">
          <h2>985 高校录取名单 <span class="r">${cur.year} 年 · ${cur.list985.length} 人</span></h2>
          <div class="row" style="margin-bottom:10px">
            <select data-change="gk985Year">
              ${recs.slice().reverse().map(c => `<option value="${c.year}" ${c.year === cur.year ? "selected" : ""}>${c.year} 年（${c.list985.length} 人）</option>`).join("")}
            </select>
          </div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>姓名</th><th>性别</th><th>选科</th><th>录取大学</th><th>专业</th><th>高考分</th></tr></thead>
            <tbody>${cur.list985.map(s => `<tr>
              <td><b>${G.esc(s.name)}</b></td><td>${s.gender}</td><td>${s.stream}（${s.subj}）</td>
              <td>${G.esc(s.univ)}</td><td>${G.esc(s.major)}</td><td class="mono">${s.score}</td>
            </tr>`).join("")}</tbody>
          </table></div>
        </div>
        <div class="card">
          <h2>汇总</h2>
          <div class="kv"><span class="k">一本人数</span><span class="v">${cur.ben1} 人</span></div>
          <div class="kv"><span class="k">本科人数</span><span class="v">${cur.ben2} 人</span></div>
          <div class="kv"><span class="k">985 人数</span><span class="v">${cur.top985} 人</span></div>
        </div>`;
    },
  };

  function yearNow() {
    return G.dateFromDay(G.game.time.day).y;
  }

  G.actions.gkTab = function (el) { G._gkTab = el.dataset.t; G.refreshView(); };
  G.actions.gkStream = function (el) { G._gkStream = el.dataset.s; G.refreshView(); };
  G.actions.gkRankLv = function (el) { G._gkRankLv = el.dataset.lv; G.refreshView(); };
  G.actions.gk985Year = function (el) { G._gk985Year = +el.value; G.refreshView(); };

  // 分数线图表在渲染后绘制
  const origAfter = G.pages.gaokao.afterRender;
  G.pages.gaokao.afterRender = function (view) {
    const c = view.querySelector("#score-chart");
    if (c) {
      const year = yearNow();
      const released = G.game.time.day >= G.releaseDay(year);
      const upto = released ? year : year - 1;
      const data = G.scoreHistory(upto, G._gkStream || "h");
      scoreChart(c, data);
    }
    if (origAfter) origAfter.call(this, view);
  };
})();
