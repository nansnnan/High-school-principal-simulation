/* 天气与气候系统 */
(function () {
  const G = window.G;

  // 天气类型：名称、符号、影响
  G.WEATHER_TYPES = {
    sunny: { n: "晴", s: "晴", mood: 0.12, health: 0 },
    cloudy: { n: "多云", s: "云", mood: 0.02, health: 0 },
    overcast: { n: "阴", s: "阴", mood: -0.05, health: 0 },
    lightRain: { n: "小雨", s: "雨", mood: -0.12, health: 0 },
    rain: { n: "中雨", s: "雨", mood: -0.18, health: 0 },
    heavyRain: { n: "大雨", s: "雨", mood: -0.28, health: -0.04 },
    thunder: { n: "雷阵雨", s: "雷", mood: -0.3, health: -0.04 },
    lightSnow: { n: "小雪", s: "雪", mood: -0.08, health: -0.03 },
    snow: { n: "中雪", s: "雪", mood: -0.14, health: -0.05 },
    heavySnow: { n: "大雪", s: "雪", mood: -0.22, health: -0.08 },
    fog: { n: "雾", s: "雾", mood: -0.12, health: -0.05 },
    haze: { n: "霾", s: "霾", mood: -0.25, health: -0.1 },
    wind: { n: "大风", s: "风", mood: -0.1, health: -0.03 },
    dust: { n: "沙尘", s: "沙", mood: -0.3, health: -0.12 },
    hail: { n: "冰雹", s: "雹", mood: -0.35, health: -0.1 },
    freezingRain: { n: "冻雨", s: "冻", mood: -0.3, health: -0.08 },
    typhoon: { n: "台风", s: "台", mood: -0.5, health: -0.2 },
  };

  // 气候区：月均温（mid + amp*cos），湿度基准，是否为北方（有冬季校服）
  G.climateOf = function (provCode, cityCode) {
    const p = String(provCode).slice(0, 2);
    // 极寒地区：呼伦贝尔、大兴安岭（漠河）、黑河，冬季平均低于 -30℃
    if (["150700", "232700", "231100"].includes(String(cityCode))) {
      return { zone: "freeze", name: "极寒", mid: -4, amp: 28, humid: 50, north: true, winter: true, extreme: true };
    }
    if (["21", "22", "23"].includes(p)) return { zone: "northeast", name: "东北", mid: 4, amp: 20, humid: 62, north: true, winter: true };
    if (p === "15") return { zone: "neimenggu", name: "内蒙古", mid: 3, amp: 20, humid: 48, north: true, winter: true };
    if (["11", "12", "13", "14", "37"].includes(p)) return { zone: "north", name: "华北", mid: 11, amp: 15, humid: 56, north: true, winter: true };
    if (["61", "62", "63", "64", "65"].includes(p)) return { zone: "northwest", name: "西北", mid: 8, amp: 16, humid: 42, north: true, winter: true };
    if (["54"].includes(p)) return { zone: "tibet", name: "青藏", mid: 4, amp: 10, humid: 45, north: true, winter: true };
    return { zone: "south", name: "南方", mid: 19, amp: 9, humid: 76, north: false, winter: false };
  };

  function pickWeighted(dict, rnd) {
    let total = 0;
    for (const k in dict) total += dict[k];
    if (total <= 0) return "sunny";
    let r = rnd() * total;
    for (const k in dict) {
      r -= dict[k];
      if (r <= 0) return k;
    }
    return "sunny";
  }

  // 生成某天天气（确定性，可预报）
  G.weatherOf = function (day) {
    const g = G.game;
    const t = G.dateFromDay(day);
    const clim = G.climateOf(g.cfg.provCode, g.cfg.cityCode);
    const rnd = G.seeded("weather-" + g.cfg.provCode + "-" + day);
    const seasonal = Math.cos(((t.m - 7) / 12) * Math.PI * 2);
    const base = clim.mid + clim.amp * seasonal;

    const w = {
      sunny: 30, cloudy: 24, overcast: 14, lightRain: 8, rain: 4.5,
      heavyRain: 2, thunder: 2.5, lightSnow: 2, snow: 1.2, heavySnow: 0.6,
      fog: 2, haze: 2.5, wind: 3, dust: 0.6, hail: 0.4, freezingRain: 0.4,
    };
    // 冬季：降雨转为降雪
    if (base < 1) {
      const snowTotal = w.lightRain + w.rain + w.heavyRain * 0.6 + w.thunder * 0.3 + w.freezingRain + w.lightSnow + w.snow + w.heavySnow;
      w.lightRain = 0; w.rain = 0; w.heavyRain = 0; w.thunder = 0;
      w.lightSnow = snowTotal * 0.45; w.snow = snowTotal * 0.35; w.heavySnow = snowTotal * 0.2;
      w.freezingRain = 1.2;
    }
    if (base > 18) { w.lightSnow = 0; w.snow = 0; w.heavySnow = 0; w.freezingRain = 0; }
    if (base < -8) { w.haze *= 0.4; w.fog *= 1.3; w.thunder = 0; }
    // 西北春季沙尘、冬季大风
    if (clim.zone === "northwest" && t.m >= 3 && t.m <= 5) { w.dust *= 4; w.wind *= 1.5; }
    if (t.m >= 11 || t.m <= 2) w.wind *= 1.3;
    if (clim.zone === "tibet") { w.dust *= 0.5; w.snow *= 1.4; w.rain *= 0.6; }
    // 沿海地区夏季台风
    const coastal = ["11", "12", "13", "21", "32", "33", "34", "35", "37", "44", "45", "46"].includes(String(g.cfg.provCode).slice(0, 2));
    if (coastal && t.m >= 7 && t.m <= 9) w.typhoon = 1.1;
    // 极寒地区冬季偶发极端低温
    if (clim.extreme && base < -15 && rnd() < 0.1) w.majorCold = true;

    const type = pickWeighted(w, rnd);
    const rainish = /rain|thunder|snow|hail|freezing/.test(type);
    let hi = Math.round(base + rnd() * 6 - 2.5 + (rainish ? -1.5 : 0));
    if (clim.extreme && base < -15 && rnd() < 0.1) hi -= Math.round(6 + rnd() * 8); // 极端寒潮，最低约 -50℃
    const lo = Math.round(hi - (5 + rnd() * 6));
    const humid = G.clamp(Math.round(clim.humid + (rainish ? 14 : -4) + rnd() * 12 - 6), 20, 100);
    return { type, n: G.WEATHER_TYPES[type].n, s: G.WEATHER_TYPES[type].s, hi, lo, humid, clim };
  };

  // 今日天气缓存
  G.todayWeather = function () {
    const day = G.game.time.day;
    if (!G._weatherCache || G._weatherCache.day !== day) {
      G._weatherCache = { day, w: G.weatherOf(day) };
    }
    return G._weatherCache.w;
  };

  // 未来 7 天预报
  G.forecast = function (days) {
    const out = [];
    const today = G.game.time.day;
    for (let i = 0; i < (days || 7); i++) {
      const d = today + i;
      out.push({ day: d, date: G.dateFromDay(d), w: G.weatherOf(d) });
    }
    return out;
  };

  // 校服配置：南方两套，北方三套（冬季棉服）
  G.uniformInfo = function () {
    const clim = G.climateOf(G.game.cfg.provCode, G.game.cfg.cityCode);
    if (clim.winter) {
      return {
        sets: 3, fee: 520,
        items: ["夏季校服（短袖+短裤/短裙）", "秋季校服（长袖+长裤）", "冬季校服（厚棉服，不含裤装）"],
        note: `${clim.name}地区冬季寒冷，需额外配备厚棉服。`,
      };
    }
    return {
      sets: 2, fee: 300,
      items: ["夏季校服（短袖+短裤/短裙）", "秋季校服（长袖+长裤）"],
      note: `${clim.name}地区气候温暖，无需冬季棉服。`,
    };
  };

  // 日出日落（按经纬度近似计算）
  G.sunTimes = function (day) {
    const g = G.game;
    const meta = G.findCounty(g.cfg.countyCode) || { c: [105, 35] };
    const lon = meta.c ? meta.c[0] : 105;
    const lat = meta.c ? meta.c[1] : 35;
    const t = G.dateFromDay(day);
    const start = G.dayFromDate(t.y, 1, 1);
    const N = day - start + 1;
    const decl = (23.44 * Math.sin((2 * Math.PI / 365) * (N - 81))) * Math.PI / 180;
    const latR = lat * Math.PI / 180;
    let cosO = -Math.tan(latR) * Math.tan(decl);
    cosO = G.clamp(cosO, -1, 1);
    const omega = Math.acos(cosO);
    const dayHours = (2 * omega / Math.PI) * 12;
    const solarNoon = 12 + (120 - lon) / 15; // 东八区 120° 基准
    const sunrise = solarNoon - dayHours / 2;
    const sunset = solarNoon + dayHours / 2;
    return {
      sunrise: Math.round(G.clamp(sunrise, 0, 24) * 60),
      sunset: Math.round(G.clamp(sunset, 0, 24) * 60),
      dayHours: Math.round(dayHours * 10) / 10,
    };
  };

  // 极端天气停课
  G.isWeatherStop = function (day) {
    const w = G.weatherOf(day);
    if (w.type === "typhoon" || w.type === "heavyRain" || w.type === "heavySnow" || w.type === "dust") return w;
    if (w.hi > 42 || w.lo < -45) return w;
    return null;
  };

  // 天气对学生心情与健康的影响（每日）
  G.applyWeatherEffect = function (day) {
    const g = G.game;
    const w = G.weatherOf(day);
    const info = G.WEATHER_TYPES[w.type] || { mood: 0, health: 0 };
    let mood = info.mood;
    let health = info.health;
    if (w.hi >= 35) { mood -= 0.15; health -= 0.08; }
    if (w.lo <= -10) { mood -= 0.1; health -= 0.06; }
    if (w.humid >= 90) mood -= 0.05;
    // 日照时长影响心情
    const sun = G.sunTimes(day);
    mood += G.clamp((sun.dayHours - 12) * 0.012, -0.12, 0.12);
    for (const s of g.students) {
      if (s.status !== "在读") continue;
      s.psych = G.clamp(s.psych + mood, 0, 100);
      if (health) s.health = G.clamp(s.health + health, 0, 100);
    }
    return w;
  };
})();
