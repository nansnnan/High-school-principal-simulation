/* 启动 */
(function () {
  const G = window.G;

  function boot() {
    const loading = document.getElementById("loading");
    if (!window.GEO || !window.SCORE_DATA || !window.CAL_DATA) {
      loading.innerHTML = "数据加载失败，请确认 data/ 目录完整。";
      return;
    }
    if (!window.GEO.counties || !window.GEO.counties.length) {
      loading.innerHTML = "地图数据为空，请重新构建 data/geo.js。";
      return;
    }
    // 绑定顶栏按钮
    document.getElementById("btn-pause").onclick = () => G.togglePause();
    document.getElementById("btn-slow").onclick = () => G.changeSpeed(-1);
    document.getElementById("btn-fast").onclick = () => G.changeSpeed(1);
    document.getElementById("clock-time").onclick = () => G.togglePause();

    window.addEventListener("resize", () => {
      if (G.page === "map" && G.game && G.refreshView) G.refreshView(true);
    });
    // 键盘快捷键：空格暂停
    document.addEventListener("keydown", (e) => {
      if (!G.game) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.code === "Space") { e.preventDefault(); G.togglePause(); }
    });

    if (G.hasSave()) {
      // 有存档时仍展示开局界面，供选择继续或新开
      G.showSetup();
    } else {
      G.showSetup();
    }
    loading.classList.add("hidden");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
