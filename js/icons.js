/* SVG 图标库（线性风格，跟随文字颜色） */
(function () {
  const G = window.G;
  const wrap = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

  G.ICONS = {
    dashboard: wrap('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    map: wrap('<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>'),
    notice: wrap('<path d="M3 10v4h4l5 4V6L7 10H3z"/><path d="M16 8a6 6 0 010 8"/>'),
    weather: wrap('<circle cx="9" cy="9" r="4"/><path d="M9 2v2M9 14v2M2 9h2M14 9h2M4 4l1.5 1.5M12.5 12.5L14 14"/><path d="M8 19h10a4 4 0 000-8 5 5 0 00-9 2"/>'),
    school: wrap('<rect x="4" y="9" width="16" height="12"/><path d="M2 9l10-6 10 6"/><path d="M9 21v-6h6v6"/><path d="M3 21h18"/>'),
    campus: wrap('<path d="M4 21V10l8-6 8 6v11"/><path d="M9 21v-5h6v5"/><path d="M2 21h20"/>'),
    students: wrap('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0112 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15 20a5 5 0 016-4"/>'),
    needs: wrap('<path d="M12 20s-7-4.5-7-9a4 4 0 017-2.5A4 4 0 0119 11c0 4.5-7 9-7 9z"/>'),
    teachers: wrap('<path d="M4 5h11a3 3 0 013 3v11H7a3 3 0 01-3-3z"/><path d="M4 5v11a3 3 0 003 3"/><path d="M8 9h6M8 13h4"/>'),
    logistics: wrap('<path d="M14 3l7 7-3 3-7-7z"/><path d="M11 6l-8 8v4h4l8-8"/>'),
    leaders: wrap('<path d="M3 8l4 3 5-6 5 6 4-3v9H3z"/><path d="M3 20h18"/>'),
    recruit: wrap('<path d="M14 4h5v16h-5"/><path d="M3 12h11"/><path d="M10 8l4 4-4 4"/>'),
    gaokao: wrap('<path d="M4 20V6M4 20h16"/><path d="M8 16l4-5 3 3 5-7"/>'),
    facilities: wrap('<path d="M3 21V9l9-5 9 5v12"/><path d="M3 21h18"/><path d="M8 21v-6h8v6"/><path d="M9 11h6"/>'),
    plan: wrap('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h3M13 14h3M8 17h3"/>'),
    events: wrap('<path d="M4 5h13a3 3 0 013 3v11H7a3 3 0 01-3-3z"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
    about: wrap('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none"/>'),
    activity: wrap('<path d="M5 4h14v16l-7-4-7 4z"/><path d="M9 8h6M9 11h6"/>'),
    exam: wrap('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'),
    club: wrap('<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M7 10v8a2 2 0 002 2h6a2 2 0 002-2v-8"/>'),
    default: wrap('<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 15h.01"/>'),
  };

  G.FACILITY_ICONS = {
    classroom: wrap('<rect x="4" y="9" width="16" height="12"/><path d="M2 9l10-6 10 6"/><path d="M9 21v-6h6v6"/><path d="M3 21h18"/>'),
    dorm: wrap('<path d="M3 18V8h18v10"/><path d="M3 18h18"/><path d="M6 8V5h12v3"/><path d="M7 12h4"/>'),
    canteen: wrap('<path d="M4 11h16a0 0 010 0 8 8 0 01-16 0z"/><path d="M3 21h18"/><path d="M9 7V5M15 7V5"/>'),
    lab: wrap('<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 001.8 3h10.4A2 2 0 0019 18l-5-9V3"/><path d="M8 15h8"/>'),
    library: wrap('<path d="M4 5h11a3 3 0 013 3v11H7a3 3 0 01-3-3z"/><path d="M4 5v11a3 3 0 003 3"/><path d="M8 9h6"/>'),
    gym: wrap('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/>'),
    field: wrap('<ellipse cx="12" cy="12" rx="9" ry="5"/><ellipse cx="12" cy="12" rx="5" ry="2.5"/>'),
    art: wrap('<path d="M12 3a9 9 0 100 18h2a2 2 0 000-4h-1a2 2 0 010-4h4a4 4 0 000-8z"/><circle cx="8" cy="9" r="1.2"/><circle cx="12" cy="7" r="1.2"/>'),
    clinic: wrap('<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M12 9v6M9 12h6"/>'),
    psych: wrap('<path d="M8 19a4 4 0 01-4-4 4 4 0 012-3.5A4 4 0 019 7a4 4 0 013 2 4 4 0 013 1.5A4 4 0 0116 15a4 4 0 01-4 4z"/><path d="M12 10v5"/>'),
  };

  G.NOTICE_ICONS = {
    weather: wrap('<circle cx="9" cy="9" r="4"/><path d="M9 2v2M9 14v2M2 9h2M14 9h2"/><path d="M8 19h10a4 4 0 000-8 5 5 0 00-9 2"/>'),
    holiday: wrap('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h3M13 14h3M8 17h3"/>'),
    exam: wrap('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'),
    activity: wrap('<path d="M5 4h14v16l-7-4-7 4z"/><path d="M9 9h6"/>'),
    radio: wrap('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M7 7a7 7 0 000 10M17 7a7 7 0 010 10"/>'),
    notice: wrap('<path d="M6 9v6l3 3V6L6 9H3v6h3z"/><path d="M14 8a5 5 0 010 8"/>'),
    stop: wrap('<circle cx="12" cy="12" r="9"/><path d="M8 8l8 8"/>'),
    merit: wrap('<circle cx="12" cy="9" r="5"/><path d="M9 13l-2 8 5-3 5 3-2-8"/>'),
    violation: wrap('<path d="M12 3l9 16H3z"/><path d="M12 9v4M12 16h.01"/>'),
  };
  G.noticeIcon = function (key) {
    return G.NOTICE_ICONS[key] || G.ICONS[key] || G.ICONS.default;
  };

  G.EVENT_ICONS = {
    campus: wrap('<path d="M4 21V10l8-6 8 6v11"/><path d="M9 21v-5h6v5"/><path d="M2 21h20"/>'),
    money: wrap('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a2 2 0 010 4h-4M9.5 13.5h4"/>'),
    student: wrap('<circle cx="12" cy="8" r="3.2"/><path d="M5 20a7 7 0 0114 0"/>'),
    competition: wrap('<path d="M5 4h14l-2 7a5 5 0 01-10 0z"/><path d="M12 13v5M9 21h6"/><path d="M5 6H2M19 6h3"/>'),
    disaster: wrap('<path d="M6 17a4 4 0 010-8 5 5 0 019-2 4 4 0 011 8"/><path d="M8 21l2-3M14 21l2-3"/>'),
    policy: wrap('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'),
    default: wrap('<path d="M5 4h14v16l-7-4-7 4z"/>'),
  };
})();
