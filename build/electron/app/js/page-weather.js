/* 页面：天气与气候 */
(function () {
  const G = window.G;
  G.pages = G.pages || {};

  G.pages.weather = {
    title: "天气与气候",
    desc: "未来七日天气、气候与校服",
    render() {
      const g = G.game;
      const today = G.todayWeather();
      const clim = G.climateOf(g.cfg.provCode, g.cfg.cityCode);
      const fc = G.forecast(7);
      const uni = G.uniformInfo();
      return `
        <div class="card">
          <h2>今日天气 <span class="r">${clim.name}地区</span></h2>
          <div class="grid g3">
            <div class="stat-box"><div class="v">${today.n}</div><div class="l">天气</div></div>
            <div class="stat-box"><div class="v">${today.lo} ~ ${today.hi}°C</div><div class="l">气温</div></div>
            <div class="stat-box"><div class="v">${today.humid}%</div><div class="l">湿度</div></div>
          </div>
        </div>
        <div class="card">
          <h2>未来七日预报</h2>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>日期</th><th>天气</th><th>气温</th><th>湿度</th></tr></thead>
            <tbody>${fc.map((x, i) => `<tr><td>${i === 0 ? "今天" : x.date.m + "月" + x.date.d + "日"}</td><td>${G.esc(x.w.n)}</td><td>${x.w.lo} ~ ${x.w.hi}°C</td><td>${x.w.humid}%</td></tr>`).join("")}</tbody>
          </table></div>
        </div>
        <div class="card">
          <h2>校服 <span class="r">${uni.sets} 套 · ${uni.fee} 元/人</span></h2>
          ${uni.items.map((x) => `<div class="kv"><span class="k">${G.esc(x)}</span></div>`).join("")}
          <div class="hint" style="margin-top:8px">${G.esc(uni.note)} 高一入学时一次性收取校服费，计入学校收入。</div>
        </div>
        <div class="card">
          <h2>气候说明</h2>
          <div class="hint">${clim.name}地区：湿度基准约 ${clim.humid}%，冬季${clim.winter ? "寒冷，需要冬季棉服" : "温和，无需冬季棉服"}。不同天气会影响学生的心情与健康，可在总览的「学生动态」中看到相关反应。</div>
        </div>`;
    },
  };
})();
