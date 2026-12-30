/* Kobo & iPad Multi-Page Daily Dashboard Logic (ES5 compatible) */
(function () {
  'use strict';

  var FINNHUB_KEY = 'dcp8779r01qmk0lug2t0dcp8779r01qmk0lug2tg';
  var TOTAL_PAGES = 8;
  var currentPage = 0;

  var DEFAULT_BUS_ROUTES = [
    {
      id: 'bus-101-kt',
      route: '101',
      dest: '往觀塘',
      stopName: '軍器廠街',
      joint: true,
      sources: [
        { co: '城', type: 'ctb', stopId: '002427', route: '101', dir: 'O' },
        { co: '九', type: 'kmb', stopId: '60012869923EEE68', route: '101', dir: 'I' }
      ]
    },
    {
      id: 'bus-101-ktn',
      route: '101',
      dest: '往堅尼地城',
      stopName: '金鐘 · 太古廣場',
      joint: true,
      sources: [
        { co: '城', type: 'ctb', stopId: '001140', route: '101', dir: 'I' },
        { co: '九', type: 'kmb', stopId: 'FDC2D737183E7C09', route: '101', dir: 'O' }
      ]
    },
    {
      id: 'bus-10-ktn',
      route: '10',
      dest: '往堅尼地城',
      stopName: '太古廣場三座',
      joint: false,
      sources: [
        { co: '城', type: 'ctb', stopId: '002489', route: '10', dir: 'I' }
      ]
    },
    {
      id: 'bus-10-np',
      route: '10',
      dest: '往北角碼頭',
      stopName: '太古廣場三座',
      joint: false,
      sources: [
        { co: '城', type: 'ctb', stopId: '002479', route: '10', dir: 'O' }
      ]
    },
    {
      id: 'bus-10-np-davis',
      route: '10',
      dest: '往北角碼頭',
      stopName: '爹核士街 · 吉席街',
      joint: false,
      sources: [
        { co: '城', type: 'ctb', stopId: '001022', route: '10', dir: 'O' }
      ]
    }
  ];

  var INDEX_STOCKS = [
    { sym: 'SPY', name: 'S&P 500' },
    { sym: 'QQQ', name: 'Nasdaq 100' }
  ];

  var DEFAULT_EQUITY_STOCKS = [
    { sym: 'AAPL', name: 'Apple' },
    { sym: 'TSLA', name: 'Tesla' },
    { sym: 'PLTR', name: 'Palantir' },
    { sym: 'CRWD', name: 'CrowdStrike' },
    { sym: 'JPM', name: 'JPMorgan' },
    { sym: 'V', name: 'Visa' }
  ];

  var FX_LIST = [
    { code: 'JPY', flag: 'JP', name: '日圓', mode: 'per100', sym: '¥' },
    { code: 'USD', flag: 'US', name: '美元', mode: 'per1', sym: 'US$' },
    { code: 'GBP', flag: 'UK', name: '英鎊', mode: 'per1', sym: '£' },
    { code: 'EUR', flag: 'EU', name: '歐元', mode: 'per1', sym: '€' },
    { code: 'CNY', flag: 'CN', name: '人民幣', mode: 'per1', sym: '¥' },
    { code: 'TWD', flag: 'TW', name: '新台幣', mode: 'hkdTo', sym: 'NT$' }
  ];

  var CRYPTO_LIST = [
    { sym: 'BTC', pair: 'BTCUSDT', name: 'Bitcoin' },
    { sym: 'ETH', pair: 'ETHUSDT', name: 'Ethereum' },
    { sym: 'SOL', pair: 'SOLUSDT', name: 'Solana' },
    { sym: 'XRP', pair: 'XRPUSDT', name: 'XRP' }
  ];

  // Curated VariFlight-style sample flights (used when no AirLabs API key is set)
  var DEMO_FLIGHTS = {
    CX251: {
      flt: 'CX251', airline: '國泰航空', airlineColor: '#006564', aircraft: 'B77W', age: '13.2年',
      depCode: 'HKG', depCity: '香港', depTerm: 'T1', depTz: 'GMT+8',
      depActual: '23:17', depSched: '23:00', depLabel: '實際起飛', pushNote: '實際推出 22:58',
      arrCode: 'LHR', arrCity: '倫敦希斯羅', arrTerm: 'T3', arrTz: 'GMT+0',
      arrEst: '05:17', arrSched: '05:25', arrLabel: '預計抵達',
      statusBig: '起飛', statusSub: '巡航中', etaHeadline: '預計 4小時5分鐘後到達',
      distKm: '9,608', duration: '14h18m', progress: 0.71, speedKmh: 832, altM: 10363,
      checkin: 'A, C', checkinSub: '經濟艙 · 1號門', gate: '23', gateSub: '靠廊橋',
      baggage: '待定', baggageSub: '抵港大堂', stateText: '準點', stateSub: '香港–倫敦正常'
    },
    CX500: {
      flt: 'CX500', airline: '國泰航空', airlineColor: '#006564', aircraft: 'B773', age: '11.4年',
      depCode: 'HKG', depCity: '香港', depTerm: 'T1', depTz: 'GMT+8',
      depActual: '15:18', depSched: '15:10', depLabel: '實際起飛', pushNote: '實際推出 15:06',
      arrCode: 'NRT', arrCity: '東京成田', arrTerm: 'T2', arrTz: 'GMT+9',
      arrEst: '20:15', arrSched: '20:20', arrLabel: '預計抵達',
      statusBig: '起飛', statusSub: '巡航中', etaHeadline: '預計 1小時42分鐘後到達',
      distKm: '2,962', duration: '3h57m', progress: 0.56, speedKmh: 912, altM: 11278,
      checkin: 'B, C', checkinSub: '南大堂', gate: '34', gateSub: '靠廊橋',
      baggage: '21', baggageSub: 'T2 抵港', stateText: '準點', stateSub: '香港–東京正常'
    },
    CX840: {
      flt: 'CX840', airline: '國泰航空', airlineColor: '#006564', aircraft: 'A35K', age: '5.8年',
      depCode: 'HKG', depCity: '香港', depTerm: 'T1', depTz: 'GMT+8',
      depActual: '16:25', depSched: '16:15', depLabel: '實際起飛', pushNote: '實際推出 16:11',
      arrCode: 'JFK', arrCity: '紐約甘迺迪', arrTerm: 'T8', arrTz: 'GMT-5',
      arrEst: '19:08', arrSched: '19:15', arrLabel: '預計抵達',
      statusBig: '起飛', statusSub: '巡航中', etaHeadline: '預計 6小時20分鐘後到達',
      distKm: '12,990', duration: '15h43m', progress: 0.60, speedKmh: 874, altM: 10970,
      checkin: 'A, B', checkinSub: '北面大堂', gate: '62', gateSub: '靠廊橋',
      baggage: '待定', baggageSub: 'T8 行李區', stateText: '準點', stateSub: '香港–紐約正常'
    },
    UO624: {
      flt: 'UO624', airline: '香港快運', airlineColor: '#5c2d91', aircraft: 'A321N', age: '3.1年',
      depCode: 'HKG', depCity: '香港', depTerm: 'T1', depTz: 'GMT+8',
      depActual: '23:52', depSched: '23:45', depLabel: '計劃起飛', pushNote: '登機口開放中',
      arrCode: 'HND', arrCity: '東京羽田', arrTerm: 'T3', arrTz: 'GMT+9',
      arrEst: '04:40', arrSched: '04:45', arrLabel: '預計抵達',
      statusBig: '計劃', statusSub: '候機中', etaHeadline: '預計準點起飛 · 飛行約 3h48m',
      distKm: '2,894', duration: '3h48m', progress: 0.08, speedKmh: 0, altM: 0,
      checkin: 'H', checkinSub: '自助寄艙', gate: '205', gateSub: '中場客運廊',
      baggage: '待定', baggageSub: 'T3 抵港', stateText: '準點', stateSub: '前序航班已就位'
    },
    SQ883: {
      flt: 'SQ883', airline: '新加坡航空', airlineColor: '#1d3c78', aircraft: 'A359', age: '6.4年',
      depCode: 'HKG', depCity: '香港', depTerm: 'T1', depTz: 'GMT+8',
      depActual: '14:32', depSched: '14:25', depLabel: '實際起飛', pushNote: '實際推出 14:21',
      arrCode: 'SIN', arrCity: '新加坡樟宜', arrTerm: 'T3', arrTz: 'GMT+8',
      arrEst: '18:20', arrSched: '18:25', arrLabel: '預計抵達',
      statusBig: '起飛', statusSub: '巡航中', etaHeadline: '預計 1小時18分鐘後到達',
      distKm: '2,566', duration: '3h48m', progress: 0.65, speedKmh: 848, altM: 11580,
      checkin: 'F', checkinSub: 'T1 離境大堂', gate: '15', gateSub: '靠廊橋',
      baggage: '43', baggageSub: 'T3 抵港', stateText: '準點', stateSub: '香港–新加坡正常'
    }
  };

  var WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  var HKO_ICON_TEXT = {
    50: '陽光充沛', 51: '間有陽光', 52: '短暫陽光',
    53: '陽光驟雨', 54: '短暫驟雨',
    60: '多雲', 61: '密雲', 62: '微雨', 63: '有雨', 64: '大雨', 65: '雷暴',
    70: '天色良好', 71: '天色良好', 72: '天色良好', 73: '天色良好',
    74: '天色良好', 75: '天色良好', 76: '大致多雲', 77: '天色大致良好',
    80: '大風', 81: '乾燥', 82: '潮濕', 83: '霧', 84: '薄霧', 85: '煙霞',
    90: '酷熱', 91: '炎熱', 92: '清涼', 93: '寒冷'
  };

  // Runtime state for interactive modules
  var fxRatesFromHKD = null;
  var fxLoaded = false;
  var cryptoLoaded = false;
  var flightLoaded = false;
  var lastSearchedStock = null;

  var busLookupState = {
    co: 'ctb',
    route: '',
    dir: 'outbound',
    stops: [],
    selectedStopId: '',
    selectedStopName: '',
    destName: ''
  };

  // ==================== UTILITIES ====================
  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function storageGet(key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {}
  }

  function storageGetJSON(key, fallback) {
    var raw = storageGet(key, '');
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function parseISOTime(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return NaN;
    var m = isoStr.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})?$/);
    if (!m) return Date.parse(isoStr);
    var utcMs = Date.UTC(
      parseInt(m[1], 10),
      parseInt(m[2], 10) - 1,
      parseInt(m[3], 10),
      parseInt(m[4], 10),
      parseInt(m[5], 10),
      parseInt(m[6], 10)
    );
    if (m[7] && m[7] !== 'Z') {
      var sign = m[7].charAt(0) === '+' ? 1 : -1;
      var offH = parseInt(m[7].substring(1, 3), 10);
      var offM = parseInt(m[7].substring(4, 6), 10);
      utcMs -= sign * (offH * 60 + offM) * 60000;
    }
    return utcMs;
  }

  function getJSON(url, onSuccess, onError) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 10000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            onSuccess(JSON.parse(xhr.responseText));
          } catch (e) {
            if (onError) onError(e);
          }
        } else {
          if (onError) onError(new Error('HTTP ' + xhr.status));
        }
      }
    };
    xhr.ontimeout = function () {
      if (onError) onError(new Error('timeout'));
    };
    xhr.onerror = function () {
      if (onError) onError(new Error('network'));
    };
    xhr.send();
  }

  function formatNumber(n, decimals) {
    var fixed = Number(n).toFixed(decimals);
    var parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  // ==================== PINNED CUSTOM ITEMS ====================
  function getPinnedStocks() {
    var list = storageGetJSON('kobo_dash_pinned_stocks', []);
    return list && list.length ? list : [];
  }

  function savePinnedStocks(list) {
    storageSet('kobo_dash_pinned_stocks', JSON.stringify(list));
  }

  function isStockPinned(sym) {
    var list = getPinnedStocks();
    for (var i = 0; i < list.length; i++) {
      if (list[i].sym === sym) return true;
    }
    return false;
  }

  function getPinnedBuses() {
    var list = storageGetJSON('kobo_dash_pinned_buses', []);
    return list && list.length ? list : [];
  }

  function savePinnedBuses(list) {
    storageSet('kobo_dash_pinned_buses', JSON.stringify(list));
  }

  function isBusPinned(id) {
    var list = getPinnedBuses();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return true;
    }
    return false;
  }

  // ==================== THEME, SCALE & NATIVE LANDSCAPE CONTROLLER ====================
  var currentTheme = 'color';
  var scaleMode = 'md'; // 'sm' = 精簡, 'md' = 標準, 'lg' = 放大
  var isLandscapeMode = false;
  var stockQuoteCache = {};

  function computeIsLandscape() {
    var w = window.innerWidth || document.documentElement.clientWidth || 800;
    var h = window.innerHeight || document.documentElement.clientHeight || 1000;
    return w > h && w >= 680;
  }

  function syncRootClasses() {
    var cls = [];
    if (currentTheme === 'mono') cls.push('theme-mono');
    if (scaleMode === 'sm') cls.push('scale-sm');
    if (scaleMode === 'lg') cls.push('scale-lg');
    if (isLandscapeMode) cls.push('is-landscape');
    var clsStr = cls.join(' ');
    document.documentElement.className = clsStr;
    document.body.className = clsStr;
  }

  function applyTheme(mode) {
    currentTheme = mode === 'mono' ? 'mono' : 'color';
    syncRootClasses();
    var btn = document.getElementById('theme-btn');
    if (btn) {
      btn.innerHTML = currentTheme === 'mono' ? '◈ 彩色' : '◐ 黑白';
    }
    storageSet('kobo_dash_theme', currentTheme);
  }

  function initTheme() {
    applyTheme(storageGet('kobo_dash_theme', 'color'));
    var btn = document.getElementById('theme-btn');
    if (btn) {
      btn.onclick = function () {
        applyTheme(currentTheme === 'mono' ? 'color' : 'mono');
      };
    }
  }

  function applyScale(mode) {
    scaleMode = (mode === 'sm' || mode === 'lg') ? mode : 'md';
    storageSet('kobo_dash_scale', scaleMode);
    syncRootClasses();
    var sBtn = document.getElementById('scale-btn');
    if (sBtn) {
      sBtn.innerHTML = scaleMode === 'sm' ? 'A 精簡' : (scaleMode === 'lg' ? 'A 放大' : 'A 標準');
    }
  }

  function syncLayoutOrientation(skipGridRerender) {
    var prevLand = isLandscapeMode;
    isLandscapeMode = computeIsLandscape();
    syncRootClasses();
    if (!skipGridRerender && prevLand !== isLandscapeMode) {
      renderMarketFromCache();
      if (fxRatesFromHKD) renderFXGrid();
      if (cashmateDataCache) renderCashMateUI();
    }
  }

  function initRotation() {
    // Clear any legacy CSS-rotated state that breaks Kobo QtWebKit text rendering
    try { window.localStorage.removeItem('kobo_dash_rotate'); } catch (e) {}
    var stage = document.getElementById('swipe-root');
    if (stage) {
      stage.style.width = '';
      stage.style.height = '';
      stage.style.webkitTransform = '';
      stage.style.transform = '';
    }

    applyScale(storageGet('kobo_dash_scale', 'md'));
    syncLayoutOrientation(true);

    var sBtn = document.getElementById('scale-btn');
    if (sBtn) {
      sBtn.onclick = function () {
        var next = scaleMode === 'md' ? 'lg' : (scaleMode === 'lg' ? 'sm' : 'md');
        applyScale(next);
      };
    }

    var resizeTimer = null;
    window.onresize = function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        syncLayoutOrientation(false);
      }, 150);
    };
  }

  // ==================== MULTI-PAGE NAVIGATION & TOUCH SWIPE ====================
  function switchPage(idx) {
    var next = ((idx % TOTAL_PAGES) + TOTAL_PAGES) % TOTAL_PAGES;
    currentPage = next;
    storageSet('kobo_dash_page', '' + next);

    var tabs = document.getElementById('nav-tabs').getElementsByTagName('button');
    for (var i = 0; i < tabs.length; i++) {
      var p = parseInt(tabs[i].getAttribute('data-page'), 10);
      tabs[i].className = p === next ? 'nav-tab active' : 'nav-tab';
    }

    for (var j = 0; j < TOTAL_PAGES; j++) {
      var panel = document.getElementById('panel-' + j);
      if (panel) {
        panel.className = j === next ? 'page-panel active' : 'page-panel';
      }
    }

    var dots = document.getElementById('page-dots-bar').getElementsByTagName('span');
    for (var d = 0; d < dots.length; d++) {
      if (dots[d].className.indexOf('p-dot') !== -1) {
        var dp = parseInt(dots[d].getAttribute('data-page'), 10);
        dots[d].className = dp === next ? 'p-dot active' : 'p-dot';
      }
    }

    // Lazy load pages 4 (FX/Crypto), 5 (Flight), and clear alerts when visiting Page 7 (Social Trends)
    if (next === 3) {
      if (!fxLoaded) loadFX();
      if (!cryptoLoaded) loadCrypto();
    } else if (next === 4) {
      if (!flightLoaded) {
        flightLoaded = true;
        lookupFlight(storageGet('kobo_dash_last_flight', 'CX251'));
      }
    } else if (next === 6) {
      setTrendsTabDot(false);
      hideTrendAlertBanner();
      if (trendsDataCache && trendsDataCache.alerts) {
        markTrendAlertsSeen(trendsDataCache.alerts);
      }
      if (!trendsLoaded) loadSocialTrends(false);
    } else if (next === 7) {
      if (!cashmateLoaded) loadCashMate();
    }
  }

  function initNavigation() {
    var tabs = document.getElementById('nav-tabs').getElementsByTagName('button');
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          switchPage(parseInt(btn.getAttribute('data-page'), 10));
        };
      })(tabs[i]);
    }

    var dots = document.getElementById('page-dots-bar').getElementsByTagName('span');
    for (var d = 0; d < dots.length; d++) {
      if (dots[d].className.indexOf('p-dot') !== -1) {
        (function (dot) {
          dot.onclick = function () {
            switchPage(parseInt(dot.getAttribute('data-page'), 10));
          };
        })(dots[d]);
      }
    }

    document.getElementById('nav-prev').onclick = function () {
      switchPage(currentPage - 1);
    };
    document.getElementById('nav-next').onclick = function () {
      switchPage(currentPage + 1);
    };

    var stockSearchShortcut = document.getElementById('goto-stock-search-btn');
    if (stockSearchShortcut) {
      stockSearchShortcut.onclick = function () {
        switchPage(2);
        var inp = document.getElementById('stock-search-input');
        if (inp && inp.focus) {
          try { inp.focus(); } catch (e) {}
        }
      };
    }

    // Touch swipe for iPad / mobile
    var touchStartX = 0;
    var touchStartY = 0;
    var swipeRoot = document.getElementById('swipe-root');
    if (swipeRoot && swipeRoot.addEventListener) {
      swipeRoot.addEventListener('touchstart', function (e) {
        if (!e.touches || e.touches.length !== 1) return;
        var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
          touchStartX = 0;
          return;
        }
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, false);

      swipeRoot.addEventListener('touchend', function (e) {
        if (!touchStartX || !e.changedTouches || e.changedTouches.length !== 1) return;
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        touchStartX = 0;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) {
            switchPage(currentPage + 1);
          } else {
            switchPage(currentPage - 1);
          }
        }
      }, false);
    }

    // Keyboard Left/Right arrow support (ignore when typing in input)
    document.onkeydown = function (e) {
      var ev = e || window.event;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ev.keyCode === 37) switchPage(currentPage - 1);
      if (ev.keyCode === 39) switchPage(currentPage + 1);
    };

    // Restore saved page (or deep-link #trends / #finance)
    var savedPage = parseInt(storageGet('kobo_dash_page', '0'), 10);
    if (window.location && window.location.hash === '#trends') {
      savedPage = 6;
    } else if (window.location && (window.location.hash === '#finance' || window.location.hash === '#cashmate')) {
      savedPage = 7;
    }
    if (isNaN(savedPage) || savedPage < 0 || savedPage >= TOTAL_PAGES) savedPage = 0;
    switchPage(savedPage);
  }

  // ==================== CLOCK (HKT UTC+8) ====================
  function getHKToday() {
    var hk = new Date(new Date().getTime() + 8 * 3600000);
    return {
      year: hk.getUTCFullYear(),
      month: hk.getUTCMonth() + 1,
      day: hk.getUTCDate(),
      dow: hk.getUTCDay(),
      hh: pad2(hk.getUTCHours()),
      mm: pad2(hk.getUTCMinutes()),
      ss: pad2(hk.getUTCSeconds())
    };
  }

  function updateClock() {
    var hk = getHKToday();
    document.getElementById('clock').innerHTML = hk.hh + '<span class="clock-colon">:</span>' + hk.mm;
    document.getElementById('date-text').innerHTML =
      hk.year + '年' + hk.month + '月' + hk.day + '日';
    document.getElementById('weekday-badge').innerHTML = WEEKDAYS[hk.dow];
    document.getElementById('sync-status').innerHTML = '已同步 ' + hk.hh + ':' + hk.mm + ' HKT';
    document.getElementById('footer-updated').innerHTML = '最後更新：' + hk.hh + ':' + hk.mm + ':' + hk.ss + ' HKT';

    // Update masthead lunar & Ganzhi summary
    var lunarBtn = document.getElementById('masthead-lunar-btn');
    if (lunarBtn && window.LunarCal) {
      var info = window.LunarCal.getDayInfo(hk.year, hk.month, hk.day);
      var termBadge = info.termToday
        ? '<span class="term-mini-pill">節氣 · ' + escapeHTML(info.termToday) + '</span>'
        : '';
      lunarBtn.innerHTML =
        '農曆' + escapeHTML(info.lunar.monthText + info.lunar.dayText) + ' · ' +
        escapeHTML(info.yearGZ + '年 ' + info.monthGZ + '月 ' + info.dayGZ + '日') +
        termBadge + ' ▸';
    }
  }

  // ==================== SVG WEATHER ICONS ====================
  function getWeatherSVG(code) {
    var c = parseInt(code, 10);
    var sun = '#c27d1a';
    var ink = '#1e3a5f';
    var rain = '#2b5f8f';
    if (c === 50 || c === 90 || c === 91) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke="' + sun + '" stroke-width="3" stroke-linecap="round">' +
        '<circle cx="24" cy="24" r="9" fill="' + sun + '"/>' +
        '<line x1="24" y1="5" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="43"/>' +
        '<line x1="5" y1="24" x2="10" y2="24"/><line x1="38" y1="24" x2="43" y2="24"/>' +
        '<line x1="10.6" y1="10.6" x2="14.1" y2="14.1"/><line x1="33.9" y1="33.9" x2="37.4" y2="37.4"/>' +
        '<line x1="37.4" y1="10.6" x2="33.9" y2="14.1"/><line x1="14.1" y1="33.9" x2="10.6" y2="37.4"/>' +
        '</svg>';
    }
    if (c === 51 || c === 52) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="18" cy="18" r="6" fill="' + sun + '" stroke="' + sun + '"/>' +
        '<line x1="18" y1="6" x2="18" y2="9" stroke="' + sun + '"/>' +
        '<line x1="6" y1="18" x2="9" y2="18" stroke="' + sun + '"/>' +
        '<line x1="9.5" y1="9.5" x2="11.8" y2="11.8" stroke="' + sun + '"/>' +
        '<line x1="26.5" y1="9.5" x2="24.2" y2="11.8" stroke="' + sun + '"/>' +
        '<path d="M16 36h18a7 7 0 0 0 1.4-13.8A9 9 0 0 0 18 20.5a6.5 6.5 0 0 0-2 15.5z" fill="#ffffff" stroke="' + ink + '"/>' +
        '</svg>';
    }
    if (c === 53 || c === 54 || (c >= 62 && c <= 64)) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M13 28h22a7 7 0 0 0 1.4-13.8A9.5 9.5 0 0 0 18.2 12 7 7 0 0 0 13 28z" fill="#e8eef5" stroke="' + ink + '"/>' +
        '<line x1="17" y1="33" x2="14" y2="41" stroke="' + rain + '"/>' +
        '<line x1="25" y1="33" x2="22" y2="41" stroke="' + rain + '"/>' +
        '<line x1="33" y1="33" x2="30" y2="41" stroke="' + rain + '"/>' +
        '</svg>';
    }
    if (c === 65) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M13 26h22a7 7 0 0 0 1.4-13.8A9.5 9.5 0 0 0 18.2 10 7 7 0 0 0 13 26z" fill="#e8eef5" stroke="' + ink + '"/>' +
        '<polygon points="24,26 18,36 23,36 21,44 31,32 25,32" fill="#b8422b" stroke="none"/>' +
        '</svg>';
    }
    if (c >= 70 && c <= 77) {
      return '<svg viewBox="0 0 48 48" fill="none">' +
        '<path d="M31 11A13 13 0 1 0 37 33 10.5 10.5 0 0 1 31 11z" fill="' + ink + '"/>' +
        '</svg>';
    }
    return '<svg viewBox="0 0 48 48" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 34h24a7.5 7.5 0 0 0 1.5-14.8A10 10 0 0 0 18.3 16.5 7.5 7.5 0 0 0 12 34z" fill="#e8eef5"/>' +
      '</svg>';
  }

  // ==================== PAGE 1: WEATHER ====================
  function loadWeather() {
    var uvText = '';
    var rainText = '';

    function renderExtra() {
      var parts = [];
      if (uvText) parts.push(uvText);
      if (rainText) parts.push(rainText);
      document.getElementById('weather-extra').innerHTML = parts.length > 0 ? parts.join(' · ') : '--';
    }

    document.getElementById('weather-icon').innerHTML = getWeatherSVG(51);

    getJSON('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc', function (data) {
      if (data.temperature && data.temperature.data && data.temperature.data.length > 0) {
        var picked = data.temperature.data[0];
        for (var i = 0; i < data.temperature.data.length; i++) {
          if (data.temperature.data[i].place === '香港天文台') {
            picked = data.temperature.data[i];
            break;
          }
        }
        document.getElementById('weather-temp').innerHTML = picked.value + '°';
        document.getElementById('eyebrow-weather-station').innerHTML = escapeHTML(picked.place);
      }

      if (data.icon && data.icon.length > 0) {
        var iconCode = data.icon[0];
        document.getElementById('weather-icon').innerHTML = getWeatherSVG(iconCode);
        document.getElementById('weather-cond').innerHTML = HKO_ICON_TEXT[iconCode] || '香港天氣';
      }

      if (data.humidity && data.humidity.data && data.humidity.data.length > 0) {
        document.getElementById('weather-hum').innerHTML = data.humidity.data[0].value + '%';
      }

      if (data.uvindex && data.uvindex.data && data.uvindex.data.length > 0) {
        var uv = data.uvindex.data[0];
        uvText = 'UV ' + uv.value;
        renderExtra();
      }

      var warnings = [];
      if (data.warningMessage) {
        if (typeof data.warningMessage === 'string' && data.warningMessage.length > 0) {
          warnings.push(data.warningMessage);
        } else if (data.warningMessage.length > 0) {
          for (var w = 0; w < data.warningMessage.length; w++) {
            if (data.warningMessage[w]) warnings.push(data.warningMessage[w]);
          }
        }
      }
      var banner = document.getElementById('warning-banner');
      if (warnings.length > 0) {
        banner.innerHTML = '▲ 天文台警告：' + escapeHTML(warnings.join(' ｜ '));
        banner.className = 'warning-banner visible';
      } else {
        banner.className = 'warning-banner';
      }
    }, function () {
      document.getElementById('weather-cond').innerHTML = '天氣暫時未能載入';
    });

    getJSON('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=tc', function (data) {
      var list = data.weatherForecast;
      if (!list || list.length === 0) return;

      var today = list[0];
      if (today.forecastMintemp && today.forecastMaxtemp) {
        document.getElementById('weather-range').innerHTML =
          today.forecastMintemp.value + '° / ' + today.forecastMaxtemp.value + '°';
      }
      if (today.PSR) {
        rainText = '雨' + escapeHTML(today.PSR);
        renderExtra();
      }
      if (today.forecastWeather) {
        document.getElementById('forecast-summary').innerHTML = '今日：' + escapeHTML(today.forecastWeather);
      }

      var cardsHTML = '';
      var maxDays = Math.min(4, list.length);
      for (var d = 1; d < maxDays; d++) {
        var day = list[d];
        var label = d === 1 ? '明日' : escapeHTML(day.week);
        var minT = day.forecastMintemp ? day.forecastMintemp.value : '--';
        var maxT = day.forecastMaxtemp ? day.forecastMaxtemp.value : '--';
        var psr = day.PSR ? '降雨 ' + escapeHTML(day.PSR) : '';
        cardsHTML +=
          '<div class="f-day-card">' +
            '<div class="f-day-name">' + label + '</div>' +
            '<div class="f-day-icon">' + getWeatherSVG(day.ForecastIcon) + '</div>' +
            '<div class="f-day-temp">' + minT + '°–' + maxT + '°</div>' +
            '<div class="f-day-psr">' + psr + '</div>' +
          '</div>';
      }
      document.getElementById('forecast-cards').innerHTML = cardsHTML;
    }, function () {
      document.getElementById('forecast-summary').innerHTML = '預報資料暫時未能載入';
      document.getElementById('forecast-cards').innerHTML = '';
    });
  }

  // ==================== PAGE 1: BUS ETA (DEFAULT + PINNED) ====================
  function getAllBusRoutes() {
    var all = [];
    for (var i = 0; i < DEFAULT_BUS_ROUTES.length; i++) all.push(DEFAULT_BUS_ROUTES[i]);
    var pinned = getPinnedBuses();
    for (var j = 0; j < pinned.length; j++) all.push(pinned[j]);
    return all;
  }

  function renderBusSkeleton(routes) {
    var html = '';
    for (var i = 0; i < routes.length; i++) {
      var b = routes[i];
      var isRed = b.joint || b.badgeColor === 'red';
      var badgeCls = isRed ? 'route-badge route-joint' : 'route-badge route-island';
      var tagHTML = b.joint
        ? '<span class="joint-pill">聯營</span>'
        : (b.custom ? '<span class="joint-pill">自訂</span>' : '');
      html +=
        '<tr class="bus-row">' +
          '<td class="bus-badge-cell"><span class="' + badgeCls + '">' + escapeHTML(b.route) + '</span></td>' +
          '<td class="bus-meta-cell">' +
            '<div class="bus-dest">' + escapeHTML(b.dest) + tagHTML + '</div>' +
            '<div class="bus-stop">' + escapeHTML(b.stopName) + '</div>' +
          '</td>' +
          '<td class="bus-etas-cell" id="' + escapeHTML(b.id) + '"><span class="eta-empty">載入中...</span></td>' +
        '</tr>';
    }
    document.getElementById('bus-tbody').innerHTML = html;
  }

  function renderArrivalsHTML(arrivals, showCo) {
    arrivals.sort(function (a, b) { return a.etaMs - b.etaMs; });
    var unique = [];
    for (var i = 0; i < arrivals.length; i++) {
      var cur = arrivals[i];
      var dup = false;
      for (var j = 0; j < unique.length; j++) {
        if (unique[j].hhmm === cur.hhmm && unique[j].co === cur.co) {
          dup = true;
          break;
        }
      }
      if (!dup) unique.push(cur);
      if (unique.length >= 3) break;
    }

    if (unique.length === 0) {
      return '<span class="eta-empty">暫無班次</span>';
    }

    var html = '';
    for (var k = 0; k < unique.length; k++) {
      var item = unique[k];
      var minLabel = item.mins <= 0 ? '即將' : (item.mins + ' 分');
      var cls = k === 0 ? 'eta-chip eta-first' : 'eta-chip';
      var coSuffix = showCo ? (' ' + item.co) : '';
      html +=
        '<span class="' + cls + '">' +
          '<span class="eta-min">' + minLabel + '</span>' +
          '<span class="eta-clock">' + item.hhmm + coSuffix + '</span>' +
        '</span>';
    }
    return html;
  }

  function fetchBusSources(sources, callback) {
    var pending = sources.length;
    var collected = [];

    function onDone() {
      pending -= 1;
      if (pending <= 0) callback(collected);
    }

    for (var s = 0; s < sources.length; s++) {
      (function (src) {
        var url = src.type === 'ctb'
          ? 'https://rt.data.gov.hk/v2/transport/citybus/eta/CTB/' + src.stopId + '/' + src.route
          : 'https://data.etabus.gov.hk/v1/transport/kmb/eta/' + src.stopId + '/' + src.route + '/1';

        getJSON(url, function (resp) {
          var refMs = parseISOTime(resp.generated_timestamp);
          if (isNaN(refMs)) refMs = new Date().getTime();

          var list = resp.data || [];
          for (var i = 0; i < list.length; i++) {
            var e = list[i];
            if (src.dir && e.dir !== src.dir) continue;
            if (!e.eta) continue;
            var etaMs = parseISOTime(e.eta);
            if (isNaN(etaMs)) continue;
            var mins = Math.round((etaMs - refMs) / 60000);
            if (mins < -1) continue;
            if (mins < 0) mins = 0;
            collected.push({
              etaMs: etaMs,
              mins: mins,
              hhmm: e.eta.substring(11, 16),
              co: src.co
            });
          }
          onDone();
        }, function () {
          onDone();
        });
      })(sources[s]);
    }
  }

  function loadBuses() {
    var routes = getAllBusRoutes();
    renderBusSkeleton(routes);
    for (var i = 0; i < routes.length; i++) {
      (function (cfg) {
        fetchBusSources(cfg.sources, function (arrivals) {
          var cell = document.getElementById(cfg.id);
          if (cell) {
            cell.innerHTML = renderArrivalsHTML(arrivals, !!cfg.joint);
          }
        });
      })(routes[i]);
    }
  }

  // ==================== INLINE SVG LOGOS (STOCKS & CRYPTO) ====================
  function getStockLogoSVG(sym) {
    var logos = {
      SPY: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#136f3e"/>' +
        '<polyline points="5,22 11,17 16,19 23,11 27,13" fill="none" stroke="#8de0b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<text x="16" y="13" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="8.5" font-weight="800" fill="#ffffff" letter-spacing="0.4">S&amp;P</text>' +
        '<text x="16" y="28" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="7.5" font-weight="800" fill="#d9f5e5">500</text>' +
        '</svg>',

      QQQ: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#0082c8"/>' +
        '<path d="M8 23 L13 9 H16.5 L11.5 23 Z" fill="#ffffff"/>' +
        '<path d="M15.5 23 L20.5 9 H24 L19 23 Z" fill="#8fd4f7"/>' +
        '<path d="M13 9 L19 23 H15.5 L9.5 9 Z" fill="#ffffff" opacity="0.92"/>' +
        '</svg>',

      AAPL: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#1d1d1f"/>' +
        '<path d="M19.7 8.4c.7-.9 1.2-2.1 1.1-3.3-1 .1-2.3.7-3 1.6-.6.7-1.2 2-1 3.2 1.1.1 2.2-.6 2.9-1.5z" fill="#ffffff"/>' +
        '<path d="M23.2 17.5c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.7-2.8-.7-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.4-.1 0-2.5-1-2.5-3.4z" fill="#ffffff"/>' +
        '</svg>',

      TSLA: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#cc0000"/>' +
        '<path d="M6.5 9.8c3.2-1.4 6.5-1.8 9.5-1.8s6.3.4 9.5 1.8l-.8 1.6c-2.6-1-5.4-1.3-8.7-1.3s-6.1.3-8.7 1.3l-.8-1.6z" fill="#ffffff"/>' +
        '<path d="M8.8 12.6c2.2-.6 4.4-.9 6.2-.9l1 1.4 1-1.4c1.8 0 4 .3 6.2.9-.7 1-1.5 1.6-2.7 1.8-.9-.5-2-.7-3-.7L16 25.5l-1.5-11.8c-1 0-2.1.2-3 .7-1.2-.2-2-.8-2.7-1.8z" fill="#ffffff"/>' +
        '</svg>',

      PLTR: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#111317"/>' +
        '<circle cx="16" cy="13" r="5.6" fill="none" stroke="#ffffff" stroke-width="2.5"/>' +
        '<path d="M8.5 21.5 L16 25.4 L23.5 21.5" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"/>' +
        '</svg>',

      CRWD: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#e01f26"/>' +
        '<path d="M6 12.5 L16.2 15.2 L26 9.5 L20.5 17.6 L25 20.8 L16 19.6 L11.5 24 L12.8 18.2 L6 12.5 Z" fill="#ffffff"/>' +
        '</svg>',

      JPM: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#0d4f96"/>' +
        '<polygon points="12.5,6 19.5,6 19.5,11 12.5,11" fill="#ffffff"/>' +
        '<polygon points="21,12.5 26,12.5 26,19.5 21,19.5" fill="#ffffff"/>' +
        '<polygon points="12.5,21 19.5,21 19.5,26 12.5,26" fill="#ffffff"/>' +
        '<polygon points="6,12.5 11,12.5 11,19.5 6,19.5" fill="#ffffff"/>' +
        '<polygon points="12.5,6 11,11 6,12.5 11,12.5" fill="#9bc5f2"/>' +
        '<polygon points="19.5,6 21,11 26,12.5 21,12.5" fill="#9bc5f2"/>' +
        '<polygon points="26,19.5 21,21 19.5,26 19.5,21" fill="#9bc5f2"/>' +
        '<polygon points="6,19.5 11,21 12.5,26 12.5,21" fill="#9bc5f2"/>' +
        '</svg>',

      V: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#1a1f71"/>' +
        '<polygon points="7.5,9.5 12.5,9.5 14,13 9.5,11.2" fill="#f7b600"/>' +
        '<polygon points="10.2,9.5 14.2,9.5 17.1,19.5 21.4,9.5 25.2,9.5 18.7,23.5 14.8,23.5" fill="#ffffff"/>' +
        '</svg>',

      NVDA: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#76b900"/>' +
        '<path d="M7 16c2.5-4.5 7-6.5 12.5-5.5-2.5 1.5-4.5 3.5-5 5.5 2 2 5 2.5 8 1-2.5 4-7 5.5-12 4C8.5 20.2 7 18.2 7 16z" fill="#ffffff"/>' +
        '<circle cx="17.5" cy="15.5" r="2.2" fill="#76b900"/>' +
        '</svg>',

      MSFT: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#2b2f36"/>' +
        '<rect x="7" y="7" width="8" height="8" fill="#f25022"/>' +
        '<rect x="17" y="7" width="8" height="8" fill="#7fba00"/>' +
        '<rect x="7" y="17" width="8" height="8" fill="#00a4ef"/>' +
        '<rect x="17" y="17" width="8" height="8" fill="#ffb900"/>' +
        '</svg>',

      GOOGL: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#ffffff" stroke="#d5cfc3"/>' +
        '<text x="16" y="22.5" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="19" font-weight="800" fill="#4285f4">G</text>' +
        '</svg>',

      META: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#0668e1"/>' +
        '<path d="M7 19c0-4 2.5-8 5-8 2 0 3.2 2 4 4 .8-2 2-4 4-4 2.5 0 5 4 5 8 0 2.5-1.5 4-3.5 4-2 0-3.5-2-5.5-5-2 3-3.5 5-5.5 5C8.5 23 7 21.5 7 19z" fill="none" stroke="#ffffff" stroke-width="2.5"/>' +
        '</svg>',

      AMZN: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#232f3e"/>' +
        '<text x="16" y="19" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="15" font-weight="800" fill="#ffffff">a</text>' +
        '<path d="M8 22.5c4.5 2.5 11.5 2.5 16 0" fill="none" stroke="#ff9900" stroke-width="2.4" stroke-linecap="round"/>' +
        '</svg>',

      BTC: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#f7931a"/>' +
        '<text x="16" y="22" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="18" font-weight="800" fill="#ffffff">₿</text>' +
        '</svg>',

      ETH: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#627eea"/>' +
        '<polygon points="16,5 9.5,16 16,19.5 22.5,16" fill="#ffffff"/>' +
        '<polygon points="16,27 9.5,18 16,21.5 22.5,18" fill="#d0dbfb"/>' +
        '</svg>',

      SOL: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#14181f"/>' +
        '<polygon points="9,10 24,10 22,13 7,13" fill="#14f195"/>' +
        '<polygon points="7,15 22,15 24,18 9,18" fill="#5ce1e6"/>' +
        '<polygon points="9,20 24,20 22,23 7,23" fill="#9945ff"/>' +
        '</svg>',

      XRP: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#23292f"/>' +
        '<path d="M8 9l5.5 5.2c1.4 1.3 3.6 1.3 5 0L24 9" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M8 23l5.5-5.2c1.4-1.3 3.6-1.3 5 0L24 23" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>' +
        '</svg>'
    };
    if (logos[sym]) return logos[sym];
    var palette = ['#1e3a5f', '#1e6b45', '#b8422b', '#4a3b69', '#2b5f8f', '#8c5319'];
    var code = sym.charCodeAt(0) + (sym.length > 1 ? sym.charCodeAt(1) : 0);
    var bg = palette[code % palette.length];
    var lbl = sym.length > 3 ? sym.substring(0, 3) : sym;
    return '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="32" height="32" fill="' + bg + '"/>' +
      '<text x="16" y="20" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="' + (lbl.length > 2 ? '9.5' : '12') + '" font-weight="800" fill="#ffffff">' + escapeHTML(lbl) + '</text>' +
      '</svg>';
  }

  // ==================== PAGE 2: US MARKETS (DEFAULT + PINNED) ====================
  function getAllEquityStocks() {
    var all = [];
    for (var i = 0; i < DEFAULT_EQUITY_STOCKS.length; i++) all.push(DEFAULT_EQUITY_STOCKS[i]);
    var pinned = getPinnedStocks();
    for (var j = 0; j < pinned.length; j++) {
      var exists = false;
      for (var k = 0; k < all.length; k++) {
        if (all[k].sym === pinned[j].sym) { exists = true; break; }
      }
      if (!exists) all.push(pinned[j]);
    }
    return all;
  }

  function renderMarketSkeleton(equities) {
    var idxHTML = '';
    for (var i = 0; i < INDEX_STOCKS.length; i++) {
      var idx = INDEX_STOCKS[i];
      idxHTML +=
        '<div class="index-tile">' +
          '<div class="index-inner">' +
            '<div class="index-id">' +
              '<div class="ticker-head">' +
                '<div class="ticker-logo-cell"><span class="ticker-logo index-logo">' + getStockLogoSVG(idx.sym) + '</span></div>' +
                '<div class="ticker-text-cell">' +
                  '<span class="index-sym">' + escapeHTML(idx.sym) + '</span>' +
                  '<span class="index-name">' + escapeHTML(idx.name) + '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="index-quote">' +
              '<span class="index-price" id="sp-' + idx.sym + '">--</span>' +
              '<span class="index-chg flat" id="sc-' + idx.sym + '">--</span>' +
            '</div>' +
          '</div>' +
        '</div>';
    }
    document.getElementById('index-strip').innerHTML = idxHTML;

    var cols = 3;
    var eqHTML = '';
    for (var r = 0; r < equities.length; r += cols) {
      eqHTML += '<tr>';
      for (var c = 0; c < cols; c++) {
        var st = equities[r + c];
        if (st) {
          var safeId = st.sym.replace(/[^A-Za-z0-9]/g, '_');
          eqHTML +=
            '<td class="equity-card">' +
              '<div class="eq-top">' +
                '<div class="eq-sym-wrap">' +
                  '<div class="ticker-head">' +
                    '<div class="ticker-logo-cell"><span class="ticker-logo">' + getStockLogoSVG(st.sym) + '</span></div>' +
                    '<div class="ticker-text-cell">' +
                      '<span class="eq-sym">' + escapeHTML(st.sym) + '</span>' +
                      '<span class="eq-name">' + escapeHTML(st.name) + '</span>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<div class="eq-badge-wrap">' +
                  '<span class="eq-chg flat" id="sc-' + safeId + '">--</span>' +
                '</div>' +
              '</div>' +
              '<div class="eq-bottom">' +
                '<span class="eq-price" id="sp-' + safeId + '">--</span>' +
                '<span class="eq-delta" id="sd-' + safeId + '">--</span>' +
              '</div>' +
            '</td>';
        } else {
          eqHTML += '<td class="equity-card" style="visibility:hidden;"></td>';
        }
      }
      eqHTML += '</tr>';
    }
    document.getElementById('equity-tbody').innerHTML = eqHTML;
  }

  function applyQuoteToDOM(sym, data, isIndex) {
    var safeId = sym.replace(/[^A-Za-z0-9]/g, '_');
    var priceEl = document.getElementById('sp-' + safeId);
    var chgEl = document.getElementById('sc-' + safeId);
    var deltaEl = document.getElementById('sd-' + safeId);
    if (!priceEl || !chgEl) return;

    if (data && typeof data.c === 'number' && data.c > 0) {
      priceEl.innerHTML = '$' + data.c.toFixed(2);
      var dp = typeof data.dp === 'number' ? data.dp : 0;
      var dVal = typeof data.d === 'number' ? data.d : 0;
      var baseCls = isIndex ? 'index-chg ' : 'eq-chg ';
      var dPrefix = dVal >= 0 ? '+$' : '-$';
      var dStr = dPrefix + Math.abs(dVal).toFixed(2);

      if (dp > 0.004) {
        chgEl.className = baseCls + 'up';
        chgEl.innerHTML = (isIndex ? (dStr + ' · ') : '') + '▲ +' + dp.toFixed(2) + '%';
      } else if (dp < -0.004) {
        chgEl.className = baseCls + 'down';
        chgEl.innerHTML = (isIndex ? (dStr + ' · ') : '') + '▼ ' + dp.toFixed(2) + '%';
      } else {
        chgEl.className = baseCls + 'flat';
        chgEl.innerHTML = '0.00%';
      }

      if (deltaEl) deltaEl.innerHTML = dStr;
    } else {
      priceEl.innerHTML = 'N/A';
      chgEl.innerHTML = '--';
    }
  }

  function renderMarketFromCache() {
    var equities = getAllEquityStocks();
    renderMarketSkeleton(equities);
    for (var i = 0; i < INDEX_STOCKS.length; i++) {
      var isym = INDEX_STOCKS[i].sym;
      if (stockQuoteCache[isym]) applyQuoteToDOM(isym, stockQuoteCache[isym], true);
    }
    for (var j = 0; j < equities.length; j++) {
      var esym = equities[j].sym;
      if (stockQuoteCache[esym]) applyQuoteToDOM(esym, stockQuoteCache[esym], false);
    }
  }

  function fetchQuote(stock, isIndex) {
    var safeId = stock.sym.replace(/[^A-Za-z0-9]/g, '_');
    var url = 'https://finnhub.io/api/v1/quote?symbol=' + encodeURIComponent(stock.sym) + '&token=' + FINNHUB_KEY;
    getJSON(url, function (data) {
      stockQuoteCache[stock.sym] = data;
      applyQuoteToDOM(stock.sym, data, isIndex);
    }, function () {
      var priceEl = document.getElementById('sp-' + safeId);
      if (priceEl && !stockQuoteCache[stock.sym]) priceEl.innerHTML = 'ERR';
    });
  }

  function loadMarkets() {
    var equities = getAllEquityStocks();
    renderMarketSkeleton(equities);
    for (var i = 0; i < INDEX_STOCKS.length; i++) {
      if (stockQuoteCache[INDEX_STOCKS[i].sym]) applyQuoteToDOM(INDEX_STOCKS[i].sym, stockQuoteCache[INDEX_STOCKS[i].sym], true);
      fetchQuote(INDEX_STOCKS[i], true);
    }
    for (var j = 0; j < equities.length; j++) {
      if (stockQuoteCache[equities[j].sym]) applyQuoteToDOM(equities[j].sym, stockQuoteCache[equities[j].sym], false);
      fetchQuote(equities[j], false);
    }
  }

  // ==================== PAGE 3: AD-HOC STOCK SEARCH & PINNING ====================
  function renderPinnedStocksBar() {
    var bar = document.getElementById('pinned-stocks-bar');
    var list = getPinnedStocks();
    if (!list.length) {
      bar.innerHTML = '';
      return;
    }
    var html = '已釘選到美股頁：';
    for (var i = 0; i < list.length; i++) {
      html += '<span class="pinned-chip">' + escapeHTML(list[i].sym) +
        '<span class="pinned-x" data-unpin-stock="' + escapeHTML(list[i].sym) + '">×</span></span>';
    }
    bar.innerHTML = html;

    var xs = bar.getElementsByTagName('span');
    for (var j = 0; j < xs.length; j++) {
      var sym = xs[j].getAttribute('data-unpin-stock');
      if (sym) {
        (function (s) {
          xs[j].onclick = function () {
            togglePinStock(s, s);
          };
        })(sym);
      }
    }
  }

  function togglePinStock(sym, name) {
    var list = getPinnedStocks();
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].sym === sym) { idx = i; break; }
    }
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push({ sym: sym, name: name || sym });
    }
    savePinnedStocks(list);
    renderPinnedStocksBar();
    loadMarkets();
    if (lastSearchedStock && lastSearchedStock.sym === sym) {
      renderStockLookupCard(lastSearchedStock.sym, lastSearchedStock.name, lastSearchedStock.data);
    }
  }

  function renderStockLookupCard(sym, name, data) {
    var box = document.getElementById('stock-lookup-result');
    var dp = typeof data.dp === 'number' ? data.dp : 0;
    var dVal = typeof data.d === 'number' ? data.d : 0;
    var dStr = (dVal >= 0 ? '+$' : '-$') + Math.abs(dVal).toFixed(2);
    var chgCls = dp > 0.004 ? 'eq-chg up' : (dp < -0.004 ? 'eq-chg down' : 'eq-chg flat');
    var chgTxt = dp > 0.004 ? ('▲ +' + dp.toFixed(2) + '%') : (dp < -0.004 ? ('▼ ' + dp.toFixed(2) + '%') : '0.00%');
    var pinned = isStockPinned(sym);

    box.innerHTML =
      '<div class="lookup-stock-head">' +
        '<div class="lookup-stock-left">' +
          '<div class="ticker-head">' +
            '<div class="ticker-logo-cell"><span class="ticker-logo index-logo">' + getStockLogoSVG(sym) + '</span></div>' +
            '<div class="ticker-text-cell">' +
              '<div class="eq-sym" style="font-size:18px;">' + escapeHTML(sym) + '</div>' +
              '<div class="eq-name" style="font-size:11px;">' + escapeHTML(name) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lookup-stock-right">' +
          '<span class="lookup-big-price">$' + data.c.toFixed(2) + '</span>' +
          '<span class="' + chgCls + '">' + chgTxt + ' (' + dStr + ')</span>' +
        '</div>' +
      '</div>' +
      '<div class="lookup-stats-grid">' +
        '<div class="lookup-stat"><span class="lookup-stat-lbl">開市 Open</span><span class="lookup-stat-val">$' + (data.o || 0).toFixed(2) + '</span></div>' +
        '<div class="lookup-stat"><span class="lookup-stat-lbl">日高 High</span><span class="lookup-stat-val">$' + (data.h || 0).toFixed(2) + '</span></div>' +
        '<div class="lookup-stat"><span class="lookup-stat-lbl">日低 Low</span><span class="lookup-stat-val">$' + (data.l || 0).toFixed(2) + '</span></div>' +
        '<div class="lookup-stat"><span class="lookup-stat-lbl">前收 Prev</span><span class="lookup-stat-val">$' + (data.pc || 0).toFixed(2) + '</span></div>' +
      '</div>' +
      '<div>' +
        '<button type="button" class="action-btn ' + (pinned ? 'unpin-btn' : 'primary pin-btn') + '" id="stock-pin-action">' +
          (pinned ? '✓ 已釘選於美股頁（點擊移除）' : '＋ 釘選到美股頁名單') +
        '</button>' +
      '</div>';

    document.getElementById('stock-pin-action').onclick = function () {
      togglePinStock(sym, name);
    };
  }

  function lookupStock(rawSym) {
    var sym = (rawSym || '').replace(/^\s+|\s+$/g, '').toUpperCase();
    if (!sym) return;
    document.getElementById('stock-search-input').value = sym;
    var box = document.getElementById('stock-lookup-result');
    box.innerHTML = '<div class="lookup-placeholder">正在查詢 ' + escapeHTML(sym) + ' 即時報價...</div>';

    var quoteUrl = 'https://finnhub.io/api/v1/quote?symbol=' + encodeURIComponent(sym) + '&token=' + FINNHUB_KEY;
    getJSON(quoteUrl, function (data) {
      if (!data || typeof data.c !== 'number' || data.c <= 0) {
        box.innerHTML = '<div class="lookup-placeholder">找不到「' + escapeHTML(sym) + '」嘅美股即時報價，請確認股票代號（例如 NVDA、MSFT、META）。</div>';
        return;
      }
      var friendlyNames = {
        NVDA: 'NVIDIA', MSFT: 'Microsoft', META: 'Meta Platforms', GOOGL: 'Alphabet',
        AMZN: 'Amazon', AMD: 'AMD', 'BRK.B': 'Berkshire Hathaway', AAPL: 'Apple',
        TSLA: 'Tesla', PLTR: 'Palantir', CRWD: 'CrowdStrike', JPM: 'JPMorgan', V: 'Visa'
      };
      var displayName = friendlyNames[sym] || 'US Equity';
      lastSearchedStock = { sym: sym, name: displayName, data: data };
      renderStockLookupCard(sym, displayName, data);
    }, function () {
      box.innerHTML = '<div class="lookup-placeholder">查詢失敗，請稍後再試。</div>';
    });
  }

  // ==================== PAGE 2: AD-HOC HK BUS LOOKUP & PINNING ====================
  function renderPinnedBusesBar() {
    var bar = document.getElementById('pinned-buses-bar');
    var list = getPinnedBuses();
    if (!list.length) {
      bar.innerHTML = '';
      return;
    }
    var html = '已釘選巴士站：';
    for (var i = 0; i < list.length; i++) {
      html += '<span class="pinned-chip">' + escapeHTML(list[i].route + ' ' + list[i].stopName) +
        '<span class="pinned-x" data-unpin-bus="' + escapeHTML(list[i].id) + '">×</span></span>';
    }
    bar.innerHTML = html;

    var xs = bar.getElementsByTagName('span');
    for (var j = 0; j < xs.length; j++) {
      var bid = xs[j].getAttribute('data-unpin-bus');
      if (bid) {
        (function (id) {
          xs[j].onclick = function () {
            removePinnedBus(id);
          };
        })(bid);
      }
    }
  }

  function removePinnedBus(id) {
    var list = getPinnedBuses();
    var next = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) next.push(list[i]);
    }
    savePinnedBuses(next);
    renderPinnedBusesBar();
    loadBuses();
    if (busLookupState.selectedStopId) loadSelectedBusStopETA();
  }

  function togglePinCurrentBus() {
    var st = busLookupState;
    if (!st.route || !st.selectedStopId) return;
    var dirCode = st.dir === 'outbound' ? 'O' : 'I';
    var id = 'custom-' + st.co + '-' + st.route + '-' + st.selectedStopId + '-' + dirCode;
    if (isBusPinned(id)) {
      removePinnedBus(id);
      return;
    }
    var list = getPinnedBuses();
    list.push({
      id: id,
      route: st.route,
      dest: st.destName ? ('往' + st.destName) : (st.dir === 'outbound' ? '去程' : '回程'),
      stopName: st.selectedStopName || ('車站 ' + st.selectedStopId),
      joint: false,
      custom: true,
      badgeColor: st.co === 'kmb' ? 'red' : 'blue',
      sources: [
        { co: st.co === 'kmb' ? '九' : '城', type: st.co, stopId: st.selectedStopId, route: st.route, dir: dirCode }
      ]
    });
    savePinnedBuses(list);
    renderPinnedBusesBar();
    loadBuses();
    loadSelectedBusStopETA();
  }

  function loadSelectedBusStopETA() {
    var st = busLookupState;
    var box = document.getElementById('bus-lookup-result');
    if (!st.selectedStopId) return;

    var dirCode = st.dir === 'outbound' ? 'O' : 'I';
    var customId = 'custom-' + st.co + '-' + st.route + '-' + st.selectedStopId + '-' + dirCode;
    var coLabel = st.co === 'kmb' ? '九巴 KMB' : '城巴 CTB';
    box.innerHTML = '<div class="lookup-placeholder">正在讀取 ' + escapeHTML(st.route + ' · ' + st.selectedStopName) + ' 實時到站時間...</div>';

    fetchBusSources([{ co: st.co === 'kmb' ? '九' : '城', type: st.co, stopId: st.selectedStopId, route: st.route, dir: dirCode }], function (arrivals) {
      var pinned = isBusPinned(customId);
      var badgeCls = st.co === 'kmb' ? 'route-badge route-joint' : 'route-badge route-island';
      box.innerHTML =
        '<div class="lookup-stock-head">' +
          '<div class="lookup-stock-left">' +
            '<span class="' + badgeCls + '" style="margin-right:10px;vertical-align:middle;">' + escapeHTML(st.route) + '</span>' +
            '<span style="display:inline-block;vertical-align:middle;">' +
              '<div class="bus-dest">' + escapeHTML(st.destName ? ('往' + st.destName) : coLabel) + '</div>' +
              '<div class="bus-stop">' + escapeHTML(st.selectedStopName + ' · ' + coLabel) + '</div>' +
            '</span>' +
          '</div>' +
          '<div class="lookup-stock-right">' + renderArrivalsHTML(arrivals, false) + '</div>' +
        '</div>' +
        '<div>' +
          '<button type="button" class="action-btn ' + (pinned ? 'unpin-btn' : 'primary pin-btn') + '" id="bus-pin-action">' +
            (pinned ? '✓ 已釘選於總覽頁（點擊移除）' : '＋ 釘選此站到總覽頁巴士看板') +
          '</button>' +
        '</div>';

      document.getElementById('bus-pin-action').onclick = togglePinCurrentBus;
    });
  }

  function loadBusStopsForDirection() {
    var st = busLookupState;
    var box = document.getElementById('bus-lookup-result');
    var picker = document.getElementById('bus-stop-picker');
    var sel = document.getElementById('bus-stop-select');
    picker.style.display = 'none';
    box.innerHTML = '<div class="lookup-placeholder">正在載入 ' + escapeHTML(st.route) + ' 沿途車站...</div>';

    // Load route meta (origin / dest)
    var metaUrl = st.co === 'ctb'
      ? 'https://rt.data.gov.hk/v2/transport/citybus/route/CTB/' + encodeURIComponent(st.route)
      : 'https://data.etabus.gov.hk/v1/transport/kmb/route/' + encodeURIComponent(st.route) + '/' + st.dir + '/1';

    getJSON(metaUrl, function (meta) {
      if (meta && meta.data) {
        if (st.co === 'ctb') {
          var oName = meta.data.orig_tc || '';
          var dName = meta.data.dest_tc || '';
          document.getElementById('bus-dir-out').innerHTML = dName ? ('往 ' + escapeHTML(dName)) : '去程';
          document.getElementById('bus-dir-in').innerHTML = oName ? ('往 ' + escapeHTML(oName)) : '回程';
          st.destName = st.dir === 'outbound' ? dName : oName;
        } else {
          var kDest = meta.data.dest_tc || '';
          st.destName = kDest;
          if (st.dir === 'outbound' && kDest) {
            document.getElementById('bus-dir-out').innerHTML = '往 ' + escapeHTML(kDest);
          } else if (st.dir === 'inbound' && kDest) {
            document.getElementById('bus-dir-in').innerHTML = '往 ' + escapeHTML(kDest);
          }
        }
      }
    });

    // Load stop sequence
    var stopsUrl = st.co === 'ctb'
      ? 'https://rt.data.gov.hk/v2/transport/citybus/route-stop/CTB/' + encodeURIComponent(st.route) + '/' + st.dir
      : 'https://data.etabus.gov.hk/v1/transport/kmb/route-stop/' + encodeURIComponent(st.route) + '/' + st.dir + '/1';

    getJSON(stopsUrl, function (resp) {
      var list = resp && resp.data ? resp.data : [];
      if (!list.length) {
        box.innerHTML = '<div class="lookup-placeholder">找不到「' + escapeHTML(st.route) + '」（' + (st.co === 'kmb' ? '九巴' : '城巴') + ' / ' + (st.dir === 'outbound' ? '去程' : '回程') + '）車站資料，可嘗試切換城巴／九巴或另一個方向。</div>';
        return;
      }

      st.stops = list;
      sel.innerHTML = '';
      for (var i = 0; i < list.length; i++) {
        var opt = document.createElement('option');
        opt.value = list[i].stop;
        opt.text = (i + 1) + '. 載入站名中 (' + list[i].stop + ')';
        sel.appendChild(opt);
      }
      picker.style.display = 'block';
      st.selectedStopId = list[0].stop;
      st.selectedStopName = '第 1 站';

      // Resolve human-readable stop names asynchronously
      for (var j = 0; j < list.length; j++) {
        (function (idx, stopId) {
          var sUrl = st.co === 'ctb'
            ? 'https://rt.data.gov.hk/v2/transport/citybus/stop/' + stopId
            : 'https://data.etabus.gov.hk/v1/transport/kmb/stop/' + stopId;
          getJSON(sUrl, function (sResp) {
            var nm = sResp && sResp.data && sResp.data.name_tc ? sResp.data.name_tc : stopId;
            if (sel.options[idx]) {
              sel.options[idx].text = (idx + 1) + '. ' + nm;
            }
            if (idx === sel.selectedIndex) {
              st.selectedStopName = nm;
              loadSelectedBusStopETA();
            }
          });
        })(j, list[j].stop);
      }

      loadSelectedBusStopETA();
    }, function () {
      box.innerHTML = '<div class="lookup-placeholder">無法連接巴士 API，請稍後再試。</div>';
    });
  }

  function lookupBusRoute(co, rawRoute) {
    var r = (rawRoute || '').replace(/^\s+|\s+$/g, '').toUpperCase();
    if (!r) return;
    busLookupState.co = co;
    busLookupState.route = r;
    busLookupState.dir = 'outbound';
    busLookupState.destName = '';

    document.getElementById('bus-route-input').value = r;
    var segBtns = document.getElementById('bus-co-group').getElementsByTagName('button');
    for (var i = 0; i < segBtns.length; i++) {
      segBtns[i].className = segBtns[i].getAttribute('data-co') === co ? 'seg-btn active' : 'seg-btn';
    }

    document.getElementById('bus-dir-row').style.display = 'block';
    document.getElementById('bus-dir-out').className = 'dir-tab active';
    document.getElementById('bus-dir-in').className = 'dir-tab';
    document.getElementById('bus-dir-out').innerHTML = '去程方向';
    document.getElementById('bus-dir-in').innerHTML = '回程方向';
    loadBusStopsForDirection();
  }

  function initInteractiveSearch() {
    // Stock form
    document.getElementById('stock-search-form').onsubmit = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      lookupStock(document.getElementById('stock-search-input').value);
      return false;
    };

    var sPills = document.getElementById('stock-quick-pills').getElementsByTagName('button');
    for (var i = 0; i < sPills.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          lookupStock(btn.getAttribute('data-sym'));
        };
      })(sPills[i]);
    }
    renderPinnedStocksBar();

    // Bus operator toggle
    var segBtns = document.getElementById('bus-co-group').getElementsByTagName('button');
    for (var b = 0; b < segBtns.length; b++) {
      (function (btn) {
        btn.onclick = function () {
          busLookupState.co = btn.getAttribute('data-co');
          for (var k = 0; k < segBtns.length; k++) {
            segBtns[k].className = segBtns[k] === btn ? 'seg-btn active' : 'seg-btn';
          }
          if (busLookupState.route) loadBusStopsForDirection();
        };
      })(segBtns[b]);
    }

    // Bus form
    document.getElementById('bus-search-form').onsubmit = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      lookupBusRoute(busLookupState.co, document.getElementById('bus-route-input').value);
      return false;
    };

    var bPills = document.getElementById('bus-quick-pills').getElementsByTagName('button');
    for (var p = 0; p < bPills.length; p++) {
      (function (btn) {
        btn.onclick = function () {
          lookupBusRoute(btn.getAttribute('data-co'), btn.getAttribute('data-route'));
        };
      })(bPills[p]);
    }

    document.getElementById('bus-dir-out').onclick = function () {
      busLookupState.dir = 'outbound';
      document.getElementById('bus-dir-out').className = 'dir-tab active';
      document.getElementById('bus-dir-in').className = 'dir-tab';
      loadBusStopsForDirection();
    };
    document.getElementById('bus-dir-in').onclick = function () {
      busLookupState.dir = 'inbound';
      document.getElementById('bus-dir-in').className = 'dir-tab active';
      document.getElementById('bus-dir-out').className = 'dir-tab';
      loadBusStopsForDirection();
    };

    document.getElementById('bus-stop-select').onchange = function () {
      var sel = this;
      busLookupState.selectedStopId = sel.value;
      var txt = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '';
      busLookupState.selectedStopName = txt.replace(/^\d+\.\s*/, '');
      loadSelectedBusStopETA();
    };

    renderPinnedBusesBar();
  }

  // ==================== PAGE 3: FX & CRYPTO ====================
  function updateFXCalculator() {
    var out = document.getElementById('fx-calc-out');
    if (!fxRatesFromHKD) {
      out.innerHTML = '--';
      return;
    }
    var amt = parseFloat(document.getElementById('fx-amount-input').value);
    var ccy = document.getElementById('fx-ccy-select').value;
    if (isNaN(amt) || amt < 0) {
      out.innerHTML = '--';
      return;
    }
    if (ccy === 'HKD') {
      var jpy = amt * (fxRatesFromHKD.JPY || 0);
      var usd = amt * (fxRatesFromHKD.USD || 0);
      out.innerHTML = '¥' + formatNumber(jpy, 0) + ' JPY ｜ US$' + formatNumber(usd, 2);
    } else {
      var rate = fxRatesFromHKD[ccy];
      var hkd = rate ? (amt / rate) : 0;
      out.innerHTML = 'HK$ ' + formatNumber(hkd, 2);
    }
  }

  function renderFXGrid() {
    if (!fxRatesFromHKD) return;
    var cols = isLandscapeMode ? 2 : 3;
    var html = '';
    for (var r = 0; r < FX_LIST.length; r += cols) {
      html += '<tr>';
      for (var c = 0; c < cols; c++) {
        var fx = FX_LIST[r + c];
        if (!fx) {
          html += '<td class="fx-card" style="visibility:hidden;"></td>';
          continue;
        }
        var rate = fxRatesFromHKD[fx.code];
        var mainStr = '--';
        var subStr = '--';
        if (rate) {
          if (fx.mode === 'per100') {
            mainStr = 'HK$ ' + (100 / rate).toFixed(2);
            subStr = '每 100 ' + fx.code + ' ｜ HK$1 = ' + fx.sym + rate.toFixed(2);
          } else if (fx.mode === 'hkdTo') {
            mainStr = fx.sym + ' ' + rate.toFixed(2);
            subStr = '每 1 HKD ｜ 100 ' + fx.code + ' = HK$' + (100 / rate).toFixed(2);
          } else {
            mainStr = 'HK$ ' + (1 / rate).toFixed(3);
            subStr = '每 1 ' + fx.code + ' ｜ HK$100 = ' + fx.sym + (100 * rate).toFixed(2);
          }
        }
        html +=
          '<td class="fx-card">' +
            '<div class="fx-top">' +
              '<span class="fx-code"><span class="fx-flag">' + fx.flag + '</span>' + fx.code + '</span>' +
              '<span class="fx-cname">' + fx.name + '</span>' +
            '</div>' +
            '<div class="fx-main-rate">' + mainStr + '</div>' +
            '<div class="fx-sub-rate">' + subStr + '</div>' +
          '</td>';
      }
      html += '</tr>';
    }
    document.getElementById('fx-tbody').innerHTML = html;
  }

  function loadFX() {
    getJSON('https://open.er-api.com/v6/latest/HKD', function (data) {
      if (!data || !data.rates) return;
      fxLoaded = true;
      fxRatesFromHKD = data.rates;
      renderFXGrid();
      updateFXCalculator();
    }, function () {
      document.getElementById('fx-tbody').innerHTML = '<tr><td colspan="3" class="eta-empty">外匯匯率暫時未能載入</td></tr>';
    });
  }

  function renderCryptoSkeleton() {
    var html = '';
    for (var r = 0; r < CRYPTO_LIST.length; r += 2) {
      html += '<tr>';
      for (var c = 0; c < 2; c++) {
        var cr = CRYPTO_LIST[r + c];
        html +=
          '<td class="crypto-card">' +
            '<div class="eq-top">' +
              '<div class="eq-sym-wrap">' +
                '<div class="ticker-head">' +
                  '<div class="ticker-logo-cell"><span class="ticker-logo index-logo">' + getStockLogoSVG(cr.sym) + '</span></div>' +
                  '<div class="ticker-text-cell">' +
                    '<span class="eq-sym" style="font-size:17px;">' + cr.sym + '</span>' +
                    '<span class="eq-name">' + cr.name + '</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="eq-badge-wrap">' +
                '<span class="eq-chg flat" id="cc-' + cr.sym + '">--</span>' +
              '</div>' +
            '</div>' +
            '<div class="eq-bottom">' +
              '<span class="eq-price" id="cp-' + cr.sym + '">--</span>' +
              '<span class="eq-delta" id="cd-' + cr.sym + '">--</span>' +
            '</div>' +
            '<div class="crypto-hl" id="chl-' + cr.sym + '">24H 高/低：--</div>' +
          '</td>';
      }
      html += '</tr>';
    }
    document.getElementById('crypto-tbody').innerHTML = html;
  }

  function loadCrypto() {
    renderCryptoSkeleton();
    cryptoLoaded = true;
    for (var i = 0; i < CRYPTO_LIST.length; i++) {
      (function (cr) {
        var productId = cr.sym + '-USD';
        var url = 'https://api.exchange.coinbase.com/products/' + productId + '/stats';
        getJSON(url, function (d) {
          var pEl = document.getElementById('cp-' + cr.sym);
          var cEl = document.getElementById('cc-' + cr.sym);
          var dEl = document.getElementById('cd-' + cr.sym);
          var hlEl = document.getElementById('chl-' + cr.sym);
          if (!pEl || !d || !d.last) return;

          var price = parseFloat(d.last);
          var open = parseFloat(d.open || d.last);
          var chg = price - open;
          var pct = open > 0 ? ((chg / open) * 100) : 0;
          var hi = parseFloat(d.high || d.last);
          var lo = parseFloat(d.low || d.last);
          var dec = price >= 100 ? 2 : 4;

          pEl.innerHTML = '$' + formatNumber(price, dec);
          if (pct > 0.004) {
            cEl.className = 'eq-chg up';
            cEl.innerHTML = '▲ +' + pct.toFixed(2) + '%';
          } else if (pct < -0.004) {
            cEl.className = 'eq-chg down';
            cEl.innerHTML = '▼ ' + pct.toFixed(2) + '%';
          } else {
            cEl.className = 'eq-chg flat';
            cEl.innerHTML = '0.00%';
          }
          dEl.innerHTML = (chg >= 0 ? '+$' : '-$') + formatNumber(Math.abs(chg), dec);
          hlEl.innerHTML = '24H 低 $' + formatNumber(lo, dec) + ' · 高 $' + formatNumber(hi, dec);
        });
      })(CRYPTO_LIST[i]);
    }
  }

  // ==================== PAGE 4: VARIFLIGHT (飛常準) FLIGHT TRACKER ====================
  function buildFlightArcSVG(f) {
    var prog = typeof f.progress === 'number' ? f.progress : 0.5;
    if (prog < 0.05) prog = 0.05;
    if (prog > 0.95) prog = 0.95;

    // Quadratic Bezier curve from (55, 86) through control (340, 12) to (625, 86)
    var x0 = 55, y0 = 86;
    var cx = 340, cy = 12;
    var x2 = 625, y2 = 86;
    var t = prog;
    var px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x2;
    var py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y2;
    var tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x2 - cx);
    var ty = 2 * (1 - t) * (cy - y0) + 2 * t * (y2 - cy);
    var angle = Math.atan2(ty, tx) * 180 / Math.PI;

    // Sub-bezier for flown solid blue segment
    var qx1 = x0 + t * (cx - x0);
    var qy1 = y0 + t * (cy - y0);

    // Floating telemetry pill position (avoid edges)
    var pillX = Math.max(95, Math.min(500, px - 58));
    var pillY = Math.min(62, py + 12);
    var speedStr = f.speedKmh > 0 ? (f.speedKmh + ' km/h') : '地面待命';
    var altStr = f.altM > 0 ? (formatNumber(f.altM, 0) + ' m') : '0 m';

    return '<svg viewBox="0 0 680 112" xmlns="http://www.w3.org/2000/svg">' +
      // Subtle aviation map grid
      '<line x1="20" y1="28" x2="660" y2="28" stroke="#d5e0ee" stroke-width="1"/>' +
      '<line x1="20" y1="58" x2="660" y2="58" stroke="#d5e0ee" stroke-width="1"/>' +
      '<line x1="20" y1="86" x2="660" y2="86" stroke="#c8d6e8" stroke-width="1"/>' +
      '<line x1="170" y1="8" x2="170" y2="104" stroke="#dde6f2" stroke-width="1"/>' +
      '<line x1="340" y1="8" x2="340" y2="104" stroke="#dde6f2" stroke-width="1"/>' +
      '<line x1="510" y1="8" x2="510" y2="104" stroke="#dde6f2" stroke-width="1"/>' +
      // Remaining dotted arc
      '<path d="M ' + x0 + ' ' + y0 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="#85a8d8" stroke-width="2.4" stroke-dasharray="5,5"/>' +
      // Flown solid blue arc
      '<path d="M ' + x0 + ' ' + y0 + ' Q ' + qx1.toFixed(1) + ' ' + qy1.toFixed(1) + ' ' + px.toFixed(1) + ' ' + py.toFixed(1) + '" fill="none" stroke="#0b6ef6" stroke-width="3.2" stroke-linecap="round"/>' +
      // Departure & Arrival dots + codes
      '<circle cx="' + x0 + '" cy="' + y0 + '" r="5" fill="#0b6ef6" stroke="#ffffff" stroke-width="2"/>' +
      '<text x="' + x0 + '" y="106" text-anchor="middle" font-family="-apple-system,Helvetica,sans-serif" font-size="11" font-weight="800" fill="#161a20">' + escapeHTML(f.depCode) + '</text>' +
      '<circle cx="' + x2 + '" cy="' + y2 + '" r="5" fill="#161a20" stroke="#ffffff" stroke-width="2"/>' +
      '<text x="' + x2 + '" y="106" text-anchor="middle" font-family="-apple-system,Helvetica,sans-serif" font-size="11" font-weight="800" fill="#161a20">' + escapeHTML(f.arrCode) + '</text>' +
      // Plane vector rotated along flight trajectory
      '<g transform="translate(' + px.toFixed(1) + ',' + py.toFixed(1) + ') rotate(' + angle.toFixed(1) + ')">' +
        '<path d="M11 0 L-5 -7 L-2 -1.5 L-10 -3 L-10 3 L-2 1.5 L-5 7 Z" fill="#ffffff" stroke="#0b6ef6" stroke-width="1.6" stroke-linejoin="round"/>' +
      '</g>' +
      // VariFlight floating dark telemetry pill (Speed + Altitude with crisp vector icons)
      '<g transform="translate(' + pillX.toFixed(0) + ',' + pillY.toFixed(0) + ')">' +
        '<rect x="0" y="0" width="128" height="40" rx="6" fill="#2c3442" opacity="0.94"/>' +
        '<path d="M11 16 a5 5 0 0 1 10 0" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>' +
        '<line x1="16" y1="16" x2="19" y2="12.5" stroke="#7cc0ff" stroke-width="1.4" stroke-linecap="round"/>' +
        '<text x="27" y="17" font-family="-apple-system,Helvetica,sans-serif" font-size="11" font-weight="700" fill="#ffffff">' + escapeHTML(speedStr) + '</text>' +
        '<line x1="16" y1="24" x2="16" y2="34" stroke="#cbd7ea" stroke-width="1.4" stroke-linecap="round"/>' +
        '<polyline points="13.2,26.8 16,24 18.8,26.8" fill="none" stroke="#cbd7ea" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="13.2,31.2 16,34 18.8,31.2" fill="none" stroke="#cbd7ea" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<text x="27" y="33" font-family="-apple-system,Helvetica,sans-serif" font-size="11" font-weight="700" fill="#cbd7ea">' + escapeHTML(altStr) + '</text>' +
      '</g>' +
    '</svg>';
  }

  function renderFlightCard(f, isLive) {
    var modePill = isLive
      ? '<span class="vf-mode-pill live">● AirLabs 實時</span>'
      : '<span class="vf-mode-pill">示範模式 · 可接 AirLabs 實時</span>';

    var fr24Url = 'https://www.flightradar24.com/data/flights/' + encodeURIComponent(f.flt.toLowerCase());
    var hkiaUrl = 'https://www.hongkongairport.com/tc/flights/departures/passenger.page';

    document.getElementById('flight-card').innerHTML =
      '<div class="vf-map-stage">' +
        '<div class="vf-topbar">' +
          '<div class="vf-airline-left">' +
            '<span class="vf-airline-badge" style="background-color:' + escapeHTML(f.airlineColor || '#006564') + ';">' + escapeHTML(f.airline) + '</span>' +
            '<span class="vf-flt-no">' + escapeHTML(f.flt) + '</span>' +
            '<span class="vf-plane-tag">' + escapeHTML(f.aircraft || '客機') + '</span>' +
          '</div>' +
          '<div class="vf-topbar-right">' + modePill + '</div>' +
        '</div>' +
        '<div class="vf-arc-wrap">' + buildFlightArcSVG(f) + '</div>' +
        '<div class="vf-status-banner">' +
          '<div class="vf-status-left">' +
            '<div class="vf-status-big">' + escapeHTML(f.statusBig) + '</div>' +
            '<div class="vf-status-sub">' + escapeHTML(f.statusSub) + '</div>' +
          '</div>' +
          '<div class="vf-status-right">' +
            '<div class="vf-eta-headline">' + escapeHTML(f.etaHeadline) + '</div>' +
            '<div class="vf-eta-meta">全程 ' + escapeHTML(f.distKm) + ' km · 飛行時長 ' + escapeHTML(f.duration) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="vf-body">' +
        '<div class="vf-airports-row">' +
          '<span class="vf-ap-dep">' + escapeHTML(f.depCode + ' ' + f.depCity + (f.depTerm ? ' ' + f.depTerm : '')) + '</span>' +
          '<span class="vf-ap-arr">' + escapeHTML(f.arrCode + ' ' + f.arrCity + (f.arrTerm ? ' ' + f.arrTerm : '')) + '</span>' +
        '</div>' +
        '<div class="vf-times-row">' +
          '<div class="vf-time-col">' +
            '<span class="vf-time-label">' + escapeHTML(f.depLabel) + '</span>' +
            '<span class="vf-time-big">' + escapeHTML(f.depActual) + '</span><span class="vf-tz">' + escapeHTML(f.depTz) + '</span>' +
          '</div>' +
          '<div class="vf-time-mid">✈</div>' +
          '<div class="vf-time-col right">' +
            '<span class="vf-time-label">' + escapeHTML(f.arrLabel) + '</span>' +
            '<span class="vf-tz">' + escapeHTML(f.arrTz) + '</span><span class="vf-time-big">' + escapeHTML(f.arrEst) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="vf-sched-row">' +
          '<div class="vf-sched-left">計劃 ' + escapeHTML(f.depSched) + '<br><span class="vf-push-tag">' + escapeHTML(f.pushNote) + '</span></div>' +
          '<div class="vf-sched-right">計劃 ' + escapeHTML(f.arrSched) + '</div>' +
        '</div>' +
        '<table class="vf-tiles-table">' +
          '<tbody>' +
            '<tr>' +
              '<td class="vf-tile"><div class="vf-tile-title">值機櫃台</div><div class="vf-tile-val' + (f.checkin === '待定' ? ' muted' : '') + '">' + escapeHTML(f.checkin) + '</div><div class="vf-tile-sub">' + escapeHTML(f.checkinSub) + '</div></td>' +
              '<td class="vf-tile"><div class="vf-tile-title">登機口</div><div class="vf-tile-val' + (f.gate === '待定' ? ' muted' : '') + '">' + escapeHTML(f.gate) + '</div><div class="vf-tile-sub">' + escapeHTML(f.gateSub) + '</div></td>' +
              '<td class="vf-tile"><div class="vf-tile-title">行李轉盤</div><div class="vf-tile-val' + (f.baggage === '待定' ? ' muted' : '') + '">' + escapeHTML(f.baggage) + '</div><div class="vf-tile-sub">' + escapeHTML(f.baggageSub) + '</div></td>' +
            '</tr>' +
            '<tr>' +
              '<td class="vf-tile"><div class="vf-tile-title">飛行時長</div><div class="vf-tile-val">' + escapeHTML(f.duration) + '</div><div class="vf-tile-sub">預計總航程</div></td>' +
              '<td class="vf-tile"><div class="vf-tile-title">執飛機型</div><div class="vf-tile-val">' + escapeHTML(f.aircraft) + '</div><div class="vf-tile-sub">' + escapeHTML(f.age || '客機') + '</div></td>' +
              '<td class="vf-tile"><div class="vf-tile-title">航班狀態</div><div class="vf-tile-val">' + escapeHTML(f.stateText) + '</div><div class="vf-tile-sub">' + escapeHTML(f.stateSub) + '</div></td>' +
            '</tr>' +
          '</tbody>' +
        '</table>' +
        '<div class="vf-links-row">' +
          '<span class="vf-links-left">' + (isLive ? '數據來源：AirLabs 即時航班 API' : '右上角「⚙ 實時 API」填入免費 AirLabs Key 可切換實時數據') + '</span>' +
          '<span class="vf-links-right">' +
            '<a class="vf-ext-link" href="' + fr24Url + '" target="_blank" rel="noopener">Flightradar24 ↗</a>' +
            '<a class="vf-ext-link" href="' + hkiaUrl + '" target="_blank" rel="noopener">香港機場 ↗</a>' +
          '</span>' +
        '</div>' +
      '</div>';
  }

  function lookupFlight(rawCode) {
    var flt = (rawCode || 'CX251').replace(/\s+/g, '').toUpperCase();
    document.getElementById('flight-search-input').value = flt;
    storageSet('kobo_dash_last_flight', flt);

    // Highlight matching quick pill
    var pills = document.getElementById('flight-quick-pills').getElementsByTagName('button');
    for (var i = 0; i < pills.length; i++) {
      pills[i].className = pills[i].getAttribute('data-flt') === flt ? 'q-pill active-pill' : 'q-pill';
    }

    var apiKey = storageGet('kobo_dash_airlabs_key', '');
    if (apiKey) {
      document.getElementById('flight-mode-label').innerHTML = 'AirLabs 實時模式';
      document.getElementById('flight-card').innerHTML = '<div style="padding:20px;text-align:center;" class="eta-empty">正在連接 AirLabs 查詢 ' + escapeHTML(flt) + ' 實時航班動態...</div>';
      var url = 'https://airlabs.co/api/v9/flight?flight_iata=' + encodeURIComponent(flt) + '&api_key=' + encodeURIComponent(apiKey);
      getJSON(url, function (resp) {
        var r = resp && resp.response ? resp.response : null;
        if (!r || !r.dep_iata) {
          document.getElementById('flight-card').innerHTML = '<div style="padding:20px;text-align:center;" class="eta-empty">AirLabs 暫時找不到「' + escapeHTML(flt) + '」當日航班，請檢查編號或稍後再試。</div>';
          return;
        }
        var statusMap = { 'en-route': ['起飛', '巡航中'], scheduled: ['計劃', '待起飛'], landed: ['到達', '已降落'], cancelled: ['取消', '航班取消'] };
        var stPair = statusMap[r.status] || ['追蹤', r.status || '進行中'];
        var durMin = r.duration || 0;
        var durStr = durMin ? (Math.floor(durMin / 60) + 'h' + (durMin % 60) + 'm') : '--';
        var prog = r.status === 'landed' ? 0.95 : (r.status === 'scheduled' ? 0.08 : 0.55);
        var liveObj = {
          flt: r.flight_iata || flt,
          airline: r.airline_name || r.airline_iata || '航空公司',
          airlineColor: '#0b6ef6',
          aircraft: r.aircraft_icao || '客機',
          age: r.reg_number || '實時執飛',
          depCode: r.dep_iata || '--',
          depCity: r.dep_city || r.dep_name || '',
          depTerm: r.dep_terminal ? ('T' + r.dep_terminal) : '',
          depTz: '',
          depActual: (r.dep_actual || r.dep_estimated || r.dep_time || '--:--').slice(-5),
          depSched: (r.dep_time || '--:--').slice(-5),
          depLabel: r.dep_actual ? '實際起飛' : '預計起飛',
          pushNote: r.delayed ? ('延誤 ' + r.delayed + ' 分鐘') : '按時運作',
          arrCode: r.arr_iata || '--',
          arrCity: r.arr_city || r.arr_name || '',
          arrTerm: r.arr_terminal ? ('T' + r.arr_terminal) : '',
          arrTz: '',
          arrEst: (r.arr_estimated || r.arr_actual || r.arr_time || '--:--').slice(-5),
          arrSched: (r.arr_time || '--:--').slice(-5),
          arrLabel: r.arr_actual ? '實際到達' : '預計抵達',
          statusBig: stPair[0],
          statusSub: stPair[1],
          etaHeadline: r.status === 'en-route' ? ('巡航中 · 預計 ' + (r.arr_estimated || r.arr_time || '').slice(-5) + ' 抵達') : ('航班狀態：' + stPair[1]),
          distKm: r.dep_iata + ' → ' + r.arr_iata,
          duration: durStr,
          progress: prog,
          speedKmh: Math.round(r.speed || 0),
          altM: Math.round(r.alt || 0),
          checkin: '見機場屏',
          checkinSub: r.dep_terminal ? ('航站樓 T' + r.dep_terminal) : '出發大堂',
          gate: r.dep_gate || '待定',
          gateSub: r.dep_terminal ? ('T' + r.dep_terminal + ' 登機口') : '離境層',
          baggage: r.arr_baggage || '待定',
          baggageSub: r.arr_terminal ? ('T' + r.arr_terminal + ' 抵港') : '行李大堂',
          stateText: r.delayed ? '延誤' : '準點',
          stateSub: r.reg_number ? ('機身 ' + r.reg_number) : '實時監控'
        };
        renderFlightCard(liveObj, true);
      }, function () {
        document.getElementById('flight-card').innerHTML = '<div style="padding:20px;text-align:center;" class="eta-empty">AirLabs 連線失敗，請檢查 API Key 或網絡。</div>';
      });
      return;
    }

    // Demo mode (clean curated cards + dynamic fallback for any flight number)
    document.getElementById('flight-mode-label').innerHTML = '飛常準風格預覽';
    var demo = DEMO_FLIGHTS[flt];
    if (!demo) {
      demo = {
        flt: flt, airline: flt.substring(0, 2) + ' 航空', airlineColor: '#1e3a5f', aircraft: '客機', age: '示範資料',
        depCode: 'HKG', depCity: '香港', depTerm: 'T1', depTz: 'GMT+8',
        depActual: '--:--', depSched: '--:--', depLabel: '起飛時間', pushNote: '需設定 AirLabs Key',
        arrCode: 'DST', arrCity: '目的地', arrTerm: '', arrTz: '',
        arrEst: '--:--', arrSched: '--:--', arrLabel: '抵達時間',
        statusBig: '追蹤', statusSub: '示範模式', etaHeadline: '填入免費 AirLabs API Key 即查 ' + flt + ' 實時位置與登機口',
        distKm: '--', duration: '--', progress: 0.45, speedKmh: 0, altM: 0,
        checkin: '待定', checkinSub: '請連接實時 API', gate: '待定', gateSub: '請連接實時 API',
        baggage: '待定', baggageSub: '請連接實時 API', stateText: '待連接', stateSub: '可先點右下連結查看'
      };
    }
    renderFlightCard(demo, false);
  }

  function initFlightPage() {
    document.getElementById('flight-search-form').onsubmit = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      lookupFlight(document.getElementById('flight-search-input').value);
      return false;
    };

    var fPills = document.getElementById('flight-quick-pills').getElementsByTagName('button');
    for (var i = 0; i < fPills.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          lookupFlight(btn.getAttribute('data-flt'));
        };
      })(fPills[i]);
    }

    document.getElementById('flight-api-toggle').onclick = function () {
      var drawer = document.getElementById('flight-api-drawer');
      var isOpen = drawer.style.display === 'block';
      drawer.style.display = isOpen ? 'none' : 'block';
      if (!isOpen) {
        document.getElementById('airlabs-key-input').value = storageGet('kobo_dash_airlabs_key', '');
      }
    };

    document.getElementById('airlabs-key-save').onclick = function () {
      var val = (document.getElementById('airlabs-key-input').value || '').replace(/^\s+|\s+$/g, '');
      storageSet('kobo_dash_airlabs_key', val);
      document.getElementById('flight-api-drawer').style.display = 'none';
      lookupFlight(document.getElementById('flight-search-input').value);
    };

    document.getElementById('airlabs-key-clear').onclick = function () {
      storageSet('kobo_dash_airlabs_key', '');
      document.getElementById('airlabs-key-input').value = '';
      document.getElementById('flight-api-drawer').style.display = 'none';
      lookupFlight(document.getElementById('flight-search-input').value);
    };
  }

  // ==================== PAGE 5: CHINESE PERPETUAL CALENDAR (萬年曆) ====================
  var calState = {
    viewYear: 2026,
    viewMonth: 12,
    selYear: 2026,
    selMonth: 12,
    selDay: 29
  };

  function renderCalendarHero(y, m, d) {
    if (!window.LunarCal) return;
    var info = window.LunarCal.getDayInfo(y, m, d);
    var dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

    var tagsHTML = '';
    if (info.termToday) {
      tagsHTML += '<span class="cal-fest-tag term-active">二十四節氣 · ' + escapeHTML(info.termToday) + '</span>';
    }
    if (info.lunarFestival) {
      tagsHTML += '<span class="cal-fest-tag">' + escapeHTML(info.lunarFestival) + '</span>';
    }
    if (info.solarFestival) {
      tagsHTML += '<span class="cal-fest-tag">' + escapeHTML(info.solarFestival) + '</span>';
    }

    var termRibbonHTML = '';
    if (info.termToday) {
      var nextStr = info.nextTerm
        ? ('下個節氣：' + info.nextTerm.name + ' (' + info.nextTerm.month + '月' + info.nextTerm.day + '日)')
        : '';
      termRibbonHTML =
        '<div class="term-ribbon is-term">' +
          '<div class="term-ribbon-row">' +
            '<span class="term-ribbon-left">今日節氣：【' + escapeHTML(info.termToday) + '】</span>' +
            '<span class="term-ribbon-right">' + escapeHTML(nextStr) + '</span>' +
          '</div>' +
        '</div>';
    } else {
      var prevStr = info.prevTerm
        ? (info.prevTerm.name + '後第 ' + info.daysSincePrevTerm + ' 日')
        : '節氣計算中';
      var nextCountdown = info.nextTerm
        ? ('距【' + info.nextTerm.name + '】還有 ' + info.daysToNextTerm + ' 日 (' + info.nextTerm.month + '/' + info.nextTerm.day + ')')
        : '';
      termRibbonHTML =
        '<div class="term-ribbon">' +
          '<div class="term-ribbon-row">' +
            '<span class="term-ribbon-left">' + escapeHTML(prevStr) + '</span>' +
            '<span class="term-ribbon-right">' + escapeHTML(nextCountdown) + '</span>' +
          '</div>' +
        '</div>';
    }

    var monthSub = info.prevTerm ? (info.prevTerm.name + '節令') : '月令';

    document.getElementById('cal-hero-card').innerHTML =
      '<div class="cal-hero-layout">' +
        '<div class="cal-hero-left">' +
          '<div class="cal-day-top">' +
            '<div class="cal-big-num">' + pad2(d) + '</div>' +
            '<div class="cal-day-meta">' +
              '<div class="cal-greg-line">' + y + '年' + m + '月 · ' + WEEKDAYS[dow] + '</div>' +
              '<div class="cal-lunar-big">農曆 ' + escapeHTML(info.lunar.monthText + info.lunar.dayText) +
                '<span class="zodiac-seal">' + escapeHTML(info.zodiac) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          (tagsHTML ? '<div class="cal-fest-row">' + tagsHTML + '</div>' : '') +
        '</div>' +
        '<div class="cal-hero-right">' +
          '<div class="gz-pillars">' +
            '<div class="gz-pillar">' +
              '<span class="gz-lbl">年柱</span>' +
              '<span class="gz-val">' + escapeHTML(info.yearGZ) + '</span>' +
              '<span class="gz-sub">' + escapeHTML(info.yearNayin) + '</span>' +
            '</div>' +
            '<div class="gz-pillar">' +
              '<span class="gz-lbl">月柱</span>' +
              '<span class="gz-val">' + escapeHTML(info.monthGZ) + '</span>' +
              '<span class="gz-sub">' + escapeHTML(monthSub) + '</span>' +
            '</div>' +
            '<div class="gz-pillar day-pillar">' +
              '<span class="gz-lbl">日柱 (當日干支)</span>' +
              '<span class="gz-val">' + escapeHTML(info.dayGZ) + '</span>' +
              '<span class="gz-sub">' + escapeHTML(info.dayNayin) + '</span>' +
            '</div>' +
          '</div>' +
          termRibbonHTML +
        '</div>' +
      '</div>';
  }

  function renderCalendarGrid() {
    if (!window.LunarCal) return;
    var y = calState.viewYear;
    var m = calState.viewMonth;
    var today = getHKToday();

    document.getElementById('cal-year-select').value = '' + y;
    document.getElementById('cal-month-select').value = '' + m;

    // Build solar term lookup for viewed year (and adjacent Dec/Jan edge)
    var yearTerms = window.LunarCal.getYearSolarTerms(y);
    var termByKey = {};
    var monthTerms = [];
    for (var t = 0; t < yearTerms.length; t++) {
      termByKey[yearTerms[t].key] = yearTerms[t].name;
      if (yearTerms[t].month === m) {
        monthTerms.push(yearTerms[t]);
      }
    }

    var firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    var daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var prevMonthYear = m === 1 ? y - 1 : y;
    var prevMonthNum = m === 1 ? 12 : m - 1;
    var daysInPrev = new Date(Date.UTC(prevMonthYear, prevMonthNum, 0)).getUTCDate();

    var totalCells = firstDow + daysInMonth;
    var numRows = Math.ceil(totalCells / 7);
    if (numRows < 5) numRows = 5;

    var html = '';
    var dayCursor = 1;
    var nextDayCursor = 1;
    var nextMonthYear = m === 12 ? y + 1 : y;
    var nextMonthNum = m === 12 ? 1 : m + 1;

    for (var row = 0; row < numRows; row++) {
      html += '<tr>';
      for (var col = 0; col < 7; col++) {
        var idx = row * 7 + col;
        var cy, cm, cd, otherMonth = false;
        if (idx < firstDow) {
          cy = prevMonthYear;
          cm = prevMonthNum;
          cd = daysInPrev - firstDow + idx + 1;
          otherMonth = true;
        } else if (dayCursor <= daysInMonth) {
          cy = y;
          cm = m;
          cd = dayCursor++;
        } else {
          cy = nextMonthYear;
          cm = nextMonthNum;
          cd = nextDayCursor++;
          otherMonth = true;
        }

        var lInfo = window.LunarCal.solarToLunar(cy, cm, cd);
        var key = cy + '-' + cm + '-' + cd;
        var termName = (!otherMonth && termByKey[key]) ? termByKey[key] : '';
        var isToday = (cy === today.year && cm === today.month && cd === today.day);
        var isSel = (cy === calState.selYear && cm === calState.selMonth && cd === calState.selDay);
        var isWknd = (col === 0 || col === 6);

        var cellCls = 'cal-cell';
        if (otherMonth) cellCls += ' other-month';
        if (isWknd) cellCls += ' wknd';
        if (termName) cellCls += ' is-term';
        if (isToday) cellCls += ' is-today';
        if (isSel) cellCls += ' is-selected';

        var subText = '';
        var subCls = 'cal-lunar';
        if (termName) {
          subText = termName;
          subCls += ' term-txt';
        } else if (lInfo.festival) {
          subText = lInfo.festival;
          subCls += ' fest-txt';
        } else if (lInfo.day === 1) {
          subText = lInfo.shortMonth;
          subCls += ' first-txt';
        } else {
          subText = lInfo.dayText;
        }

        html +=
          '<td class="' + cellCls + '" data-y="' + cy + '" data-m="' + cm + '" data-d="' + cd + '">' +
            (isToday ? '<span class="cal-today-dot">今</span>' : '') +
            '<span class="cal-num">' + cd + '</span>' +
            '<span class="' + subCls + '">' + escapeHTML(subText) + '</span>' +
          '</td>';
      }
      html += '</tr>';
    }

    var tbody = document.getElementById('cal-grid-tbody');
    tbody.innerHTML = html;

    // Bind cell click events
    var cells = tbody.getElementsByTagName('td');
    for (var c = 0; c < cells.length; c++) {
      (function (td) {
        td.onclick = function () {
          var sy = parseInt(td.getAttribute('data-y'), 10);
          var sm = parseInt(td.getAttribute('data-m'), 10);
          var sd = parseInt(td.getAttribute('data-d'), 10);
          calState.selYear = sy;
          calState.selMonth = sm;
          calState.selDay = sd;
          calState.viewYear = sy;
          calState.viewMonth = sm;
          renderCalendarHero(sy, sm, sd);
          renderCalendarGrid();
        };
      })(cells[c]);
    }

    // Render clickable month solar terms footer
    var termsBar = document.getElementById('cal-month-terms');
    var tHTML = '本月節氣：';
    for (var mt = 0; mt < monthTerms.length; mt++) {
      var item = monthTerms[mt];
      tHTML += '<button type="button" class="term-jump-pill" data-y="' + item.year + '" data-m="' + item.month + '" data-d="' + item.day + '">' +
        escapeHTML(item.name) + ' (' + item.month + '月' + item.day + '日)</button>';
    }
    termsBar.innerHTML = tHTML;

    var jumpBtns = termsBar.getElementsByTagName('button');
    for (var jb = 0; jb < jumpBtns.length; jb++) {
      (function (btn) {
        btn.onclick = function () {
          var jy = parseInt(btn.getAttribute('data-y'), 10);
          var jm = parseInt(btn.getAttribute('data-m'), 10);
          var jd = parseInt(btn.getAttribute('data-d'), 10);
          calState.selYear = jy;
          calState.selMonth = jm;
          calState.selDay = jd;
          renderCalendarHero(jy, jm, jd);
          renderCalendarGrid();
        };
      })(jumpBtns[jb]);
    }
  }

  function initPerpetualCalendar() {
    if (!window.LunarCal) return;
    var today = getHKToday();
    calState.viewYear = today.year;
    calState.viewMonth = today.month;
    calState.selYear = today.year;
    calState.selMonth = today.month;
    calState.selDay = today.day;

    // Populate year (1900-2100) and month (1-12) selectors
    var ySel = document.getElementById('cal-year-select');
    var yHTML = '';
    for (var y = 1900; y <= 2100; y++) {
      yHTML += '<option value="' + y + '">' + y + '年</option>';
    }
    ySel.innerHTML = yHTML;

    var mSel = document.getElementById('cal-month-select');
    var mHTML = '';
    for (var m = 1; m <= 12; m++) {
      mHTML += '<option value="' + m + '">' + m + '月</option>';
    }
    mSel.innerHTML = mHTML;

    ySel.onchange = function () {
      calState.viewYear = parseInt(this.value, 10);
      renderCalendarGrid();
    };
    mSel.onchange = function () {
      calState.viewMonth = parseInt(this.value, 10);
      renderCalendarGrid();
    };

    document.getElementById('cal-prev-month').onclick = function () {
      if (calState.viewMonth === 1) {
        if (calState.viewYear > 1900) {
          calState.viewYear -= 1;
          calState.viewMonth = 12;
        }
      } else {
        calState.viewMonth -= 1;
      }
      renderCalendarGrid();
    };

    document.getElementById('cal-next-month').onclick = function () {
      if (calState.viewMonth === 12) {
        if (calState.viewYear < 2100) {
          calState.viewYear += 1;
          calState.viewMonth = 1;
        }
      } else {
        calState.viewMonth += 1;
      }
      renderCalendarGrid();
    };

    document.getElementById('cal-today-btn').onclick = function () {
      var now = getHKToday();
      calState.viewYear = now.year;
      calState.viewMonth = now.month;
      calState.selYear = now.year;
      calState.selMonth = now.month;
      calState.selDay = now.day;
      renderCalendarHero(now.year, now.month, now.day);
      renderCalendarGrid();
    };

    // Click masthead lunar summary to jump directly to Page 6 (萬年曆)
    var mastLunarBtn = document.getElementById('masthead-lunar-btn');
    if (mastLunarBtn) {
      mastLunarBtn.onclick = function () {
        switchPage(5);
      };
    }

    renderCalendarHero(calState.selYear, calState.selMonth, calState.selDay);
    renderCalendarGrid();
  }

  // ==================== PAGE 7: SOCIAL MEDIA TRENDS & PUSH ALERTS ====================
  var trendsLoaded = false;
  var trendsDataCache = null;
  var trendsFilterCat = 'all';

  function getSeenTrendIds() {
    var list = storageGetJSON('kobo_dash_seen_trends', []);
    return list && list.length ? list : [];
  }

  function markTrendAlertsSeen(alerts) {
    if (!alerts || !alerts.length) return;
    var seen = getSeenTrendIds();
    var map = {};
    for (var i = 0; i < seen.length; i++) map[seen[i]] = true;
    for (var j = 0; j < alerts.length; j++) {
      if (alerts[j] && alerts[j].id && !map[alerts[j].id]) {
        seen.push(alerts[j].id);
        map[alerts[j].id] = true;
      }
    }
    if (seen.length > 120) seen = seen.slice(seen.length - 120);
    storageSet('kobo_dash_seen_trends', JSON.stringify(seen));
  }

  function setTrendsTabDot(visible) {
    var dot = document.getElementById('trends-tab-dot');
    if (dot) {
      dot.className = visible ? 'tab-alert-dot visible' : 'tab-alert-dot';
    }
  }

  function hideTrendAlertBanner() {
    var banner = document.getElementById('trend-alert-banner');
    if (banner) banner.style.display = 'none';
  }

  function showTrendAlertBanner(alertItem, extraCount) {
    if (!alertItem) return;
    var banner = document.getElementById('trend-alert-banner');
    var pill = document.getElementById('trend-alert-pill');
    var txt = document.getElementById('trend-alert-text');
    if (!banner || !pill || !txt) return;

    pill.innerHTML = escapeHTML(alertItem.reason || '突發熱話');
    var line = escapeHTML(alertItem.title);
    if (alertItem.metric) line += ' · ' + escapeHTML(alertItem.metric);
    if (extraCount && extraCount > 0) line += '（另有 ' + extraCount + ' 則急升熱話）';
    txt.innerHTML = line;
    banner.style.display = 'block';
  }

  function fireBrowserNotification(alertItem) {
    if (storageGet('kobo_dash_web_notif', '0') !== '1') return;
    if (!window.Notification || window.Notification.permission !== 'granted') return;
    try {
      var nTitle = '社交熱話 · ' + (alertItem.reason || '急升提醒');
      var nBody = alertItem.title + (alertItem.summary ? ('\n' + alertItem.summary) : (alertItem.metric ? (' (' + alertItem.metric + ')') : ''));
      var notif = new window.Notification(nTitle, { body: nBody });
      notif.onclick = function () {
        if (window.focus) window.focus();
        switchPage(6);
      };
    } catch (e) {}
  }

  function checkAndNotifyNewTrends(alerts) {
    if (!alerts || !alerts.length) return;
    var seen = getSeenTrendIds();
    var seenMap = {};
    for (var i = 0; i < seen.length; i++) seenMap[seen[i]] = true;

    var unseen = [];
    for (var j = 0; j < alerts.length; j++) {
      if (alerts[j] && alerts[j].id && !seenMap[alerts[j].id]) {
        unseen.push(alerts[j]);
      }
    }
    if (!unseen.length) return;

    if (currentPage === 6) {
      markTrendAlertsSeen(unseen);
      setTrendsTabDot(false);
      hideTrendAlertBanner();
      return;
    }

    setTrendsTabDot(true);
    if (storageGet('kobo_dash_inapp_alerts', '1') !== '0') {
      showTrendAlertBanner(unseen[0], unseen.length - 1);
    }
    fireBrowserNotification(unseen[0]);
  }

  function renderBreakingStrip(data) {
    var box = document.getElementById('trends-breaking-box');
    if (!box) return;
    var alerts = (data && data.alerts) ? data.alerts.slice(0, 3) : [];
    if (!alerts.length) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    var itemsHTML = '';
    for (var i = 0; i < alerts.length; i++) {
      var a = alerts[i];
      var meta = (a.source ? a.source : '') + (a.metric ? (' · ' + a.metric) : '') + (a.time ? (' · ' + a.time) : '');
      itemsHTML +=
        '<div class="breaking-item">' +
          '<span class="breaking-reason">' + escapeHTML(a.reason || '急升熱話') + '</span>' +
          '<a class="breaking-headline" href="' + escapeHTML(a.url || '#trends') + '" target="_blank" rel="noopener">' + escapeHTML(a.title) + '</a>' +
          '<div class="breaking-meta">' + escapeHTML(meta) + '</div>' +
        '</div>';
    }
    box.innerHTML =
      '<div class="trends-breaking-head">' +
        '<span class="trends-breaking-title">● 最新突發及急升話題（已納入推送規則）</span>' +
        '<span class="trends-breaking-time">更新：' + escapeHTML((data && data.updatedLabel) || '--') + '</span>' +
      '</div>' +
      '<div class="breaking-strip-items">' + itemsHTML + '</div>';
  }

  function renderTrendRows(items, mode) {
    if (!items || !items.length) {
      return '<div class="eta-empty">暫時未有資料</div>';
    }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var rankNum = it.rank || (i + 1);
      var rankCls = rankNum <= 3 ? 'trend-rank top' : 'trend-rank';
      var badgeCls = mode === 'hk' ? 'trend-badge hk-b' : (mode === 'finance' ? 'trend-badge fin-b' : 'trend-badge');
      var surgeHTML = it.surging ? '<span class="trend-surge-pill">急升</span>' : '';

      if (mode === 'finance') {
        var sym = it.ticker || '';
        html +=
          '<div class="trend-row">' +
            '<div class="trend-rank-cell"><span class="' + rankCls + '">' + rankNum + '</span></div>' +
            '<div class="trend-logo-cell"><span class="ticker-logo">' + getStockLogoSVG(sym) + '</span></div>' +
            '<div class="trend-main-cell">' +
              '<a class="trend-title-link" href="' + escapeHTML(it.url || '#') + '" target="_blank" rel="noopener">' + escapeHTML(sym + (it.name ? (' · ' + it.name) : '')) + '</a>' +
              surgeHTML +
              (it.summary ? '<div class="trend-summary">' + escapeHTML(it.summary) + '</div>' : '') +
              '<div class="trend-meta-line"><span class="' + badgeCls + '">' + escapeHTML(it.badge || 'Reddit') + '</span>' + escapeHTML(it.metric || '') + '</div>' +
            '</div>' +
            '<div class="trend-right-cell">' +
              '<button type="button" class="trend-quote-btn" data-lookup-ticker="' + escapeHTML(sym) + '">查報價 ▸</button>' +
            '</div>' +
          '</div>';
      } else {
        var metaText = (it.metric || '') + (it.timestamp ? (' · ' + it.timestamp) : '');
        html +=
          '<div class="trend-row">' +
            '<div class="trend-rank-cell"><span class="' + rankCls + '">' + (mode === 'alerts' ? '!' : rankNum) + '</span></div>' +
            '<div class="trend-main-cell">' +
              '<a class="trend-title-link" href="' + escapeHTML(it.url || '#') + '" target="_blank" rel="noopener">' + escapeHTML(it.title) + '</a>' +
              (mode === 'alerts' && it.reason ? '<span class="trend-surge-pill">' + escapeHTML(it.reason) + '</span>' : surgeHTML) +
              (it.summary ? '<div class="trend-summary">' + escapeHTML(it.summary) + '</div>' : '') +
              '<div class="trend-meta-line"><span class="' + badgeCls + '">' + escapeHTML(it.badge || it.source || '') + '</span>' + escapeHTML(metaText) + '</div>' +
            '</div>' +
          '</div>';
      }
    }
    return html;
  }

  function renderSocialTrendsUI(data) {
    if (!data) return;
    trendsDataCache = data;
    var sub = document.getElementById('trends-updated-sub');
    if (sub && data.updatedLabel) {
      sub.innerHTML = '最後抓取：' + escapeHTML(data.updatedLabel);
    }

    renderBreakingStrip(data);

    var cats = data.categories || {};
    var hkEl = document.getElementById('trends-hk-list');
    var finEl = document.getElementById('trends-finance-list');
    var globEl = document.getElementById('trends-global-list');
    var altEl = document.getElementById('trends-alerts-list');

    if (hkEl) hkEl.innerHTML = renderTrendRows(cats.hk || [], 'hk');
    if (finEl) {
      finEl.innerHTML = renderTrendRows(cats.finance || [], 'finance');
      // Wire 1-tap stock lookup buttons to Page 3
      var qBtns = finEl.getElementsByTagName('button');
      for (var b = 0; b < qBtns.length; b++) {
        (function (btn) {
          var tkr = btn.getAttribute('data-lookup-ticker');
          if (tkr) {
            btn.onclick = function () {
              switchPage(2);
              lookupStock(tkr);
            };
          }
        })(qBtns[b]);
      }
    }
    if (globEl) globEl.innerHTML = renderTrendRows(cats.global || [], 'global');
    if (altEl) altEl.innerHTML = renderTrendRows(data.alerts || [], 'alerts');

    applyTrendsFilter(trendsFilterCat);
  }

  function applyTrendsFilter(cat) {
    trendsFilterCat = cat || 'all';
    var board = document.getElementById('trends-board');
    var colHK = document.getElementById('trend-col-hk');
    var colFin = document.getElementById('trend-col-finance');
    var colGlob = document.getElementById('trend-col-global');
    var colAlt = document.getElementById('trend-col-alerts');
    if (!board) return;

    if (trendsFilterCat === 'all') {
      board.className = 'trends-board';
      colHK.style.display = '';
      colFin.style.display = '';
      colGlob.style.display = '';
      colAlt.style.display = 'none';
    } else {
      board.className = 'trends-board filtered';
      colHK.style.display = trendsFilterCat === 'hk' ? 'block' : 'none';
      colFin.style.display = trendsFilterCat === 'finance' ? 'block' : 'none';
      colGlob.style.display = trendsFilterCat === 'global' ? 'block' : 'none';
      colAlt.style.display = trendsFilterCat === 'alerts' ? 'block' : 'none';
    }

    var pills = document.getElementById('trends-filter-bar').getElementsByTagName('button');
    for (var i = 0; i < pills.length; i++) {
      pills[i].className = pills[i].getAttribute('data-cat') === trendsFilterCat ? 'q-pill active-pill' : 'q-pill';
    }
  }

  function boostLiveBlueskyTrends() {
    getJSON('https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends?limit=6', function (resp) {
      if (!resp || !resp.trends || !resp.trends.length || !trendsDataCache) return;
      var liveBsky = [];
      for (var i = 0; i < resp.trends.length; i++) {
        var t = resp.trends[i];
        var title = t.displayName || t.topic || '';
        if (!title) continue;
        var link = t.link || '';
        var fullUrl = link.indexOf('/') === 0 ? ('https://bsky.app' + link) : (link || 'https://bsky.app');
        var posts = parseInt(t.postCount || 0, 10);
        liveBsky.push({
          id: 'bsky:' + (t.topic || i),
          cat: 'global',
          source: 'Bluesky · 實時',
          badge: 'Bluesky 即時',
          rank: i + 1,
          title: title,
          summary: '',
          metric: posts > 0 ? (formatNumber(posts, 0) + ' 帖文') : '熱議中',
          score: posts,
          surging: t.status === 'hot' || t.status === 'saturating' || i < 2,
          url: fullUrl
        });
      }
      if (!liveBsky.length) return;
      var existingGlobal = (trendsDataCache.categories && trendsDataCache.categories.global) ? trendsDataCache.categories.global : [];
      var hnOnly = [];
      for (var j = 0; j < existingGlobal.length; j++) {
        if (existingGlobal[j].id && existingGlobal[j].id.indexOf('hn:') === 0) {
          hnOnly.push(existingGlobal[j]);
        }
      }
      trendsDataCache.categories.global = liveBsky.concat(hnOnly);
      var globEl = document.getElementById('trends-global-list');
      if (globEl) globEl.innerHTML = renderTrendRows(trendsDataCache.categories.global, 'global');
    });
  }

  function loadSocialTrends(isManual) {
    var url = 'data/trends.json?t=' + (new Date().getTime());
    getJSON(url, function (data) {
      trendsLoaded = true;
      renderSocialTrendsUI(data);
      checkAndNotifyNewTrends(data.alerts || []);
      if (isManual) boostLiveBlueskyTrends();
    }, function () {
      var sub = document.getElementById('trends-updated-sub');
      if (sub && !trendsDataCache) sub.innerHTML = '暫時未能讀取熱話資料';
    });
  }

  function syncPushSettingsUI() {
    var inAppBtn = document.getElementById('inapp-alert-toggle');
    var inAppOn = storageGet('kobo_dash_inapp_alerts', '1') !== '0';
    if (inAppBtn) {
      inAppBtn.className = inAppOn ? 'action-btn primary' : 'ctrl-btn push-mid-btn';
      inAppBtn.innerHTML = inAppOn ? '頁內突發橫幅：已開啟' : '頁內突發橫幅：已關閉';
    }

    var webBtn = document.getElementById('web-notif-toggle');
    if (webBtn) {
      if (!window.Notification) {
        webBtn.innerHTML = '此裝置不支援系統推送（用頁內橫幅）';
        webBtn.className = 'ctrl-btn push-mid-btn';
      } else if (window.Notification.permission === 'granted' && storageGet('kobo_dash_web_notif', '0') === '1') {
        webBtn.innerHTML = '瀏覽器系統通知：已啟用';
        webBtn.className = 'action-btn primary';
      } else if (window.Notification.permission === 'denied') {
        webBtn.innerHTML = '瀏覽器通知已被封鎖';
        webBtn.className = 'ctrl-btn push-mid-btn';
      } else {
        webBtn.innerHTML = '啟用瀏覽器系統通知 (iPad/桌面)';
        webBtn.className = 'ctrl-btn push-mid-btn';
      }
    }

    var topicInput = document.getElementById('ntfy-topic-input');
    if (topicInput && !topicInput.value) {
      topicInput.value = storageGet('kobo_dash_ntfy_topic', '');
    }
  }

  function setPushStatus(msg, isErr) {
    var el = document.getElementById('ntfy-status-msg');
    if (!el) return;
    el.className = isErr ? 'push-status-msg err' : 'push-status-msg';
    el.innerHTML = escapeHTML(msg);
  }

  function sendTestNtfyPush() {
    var input = document.getElementById('ntfy-topic-input');
    var topic = (input ? input.value : '').replace(/[^A-Za-z0-9_-]/g, '');
    if (!topic) {
      setPushStatus('請先輸入或點擊「隨機頻道」生成私密 ntfy 頻道名。', true);
      return;
    }
    input.value = topic;
    storageSet('kobo_dash_ntfy_topic', topic);
    setPushStatus('正在發送實時測試推送至 ntfy.sh/' + topic + ' ...', false);

    var topAlert = (trendsDataCache && trendsDataCache.alerts && trendsDataCache.alerts[0])
      ? trendsDataCache.alerts[0]
      : { reason: '測試通知', title: 'Kobo Dashboard 社交熱話推送已成功連接！', metric: '' };
    var bodyText = '[' + (topAlert.reason || '熱話推送') + '] ' + topAlert.title + (topAlert.metric ? (' (' + topAlert.metric + ')') : '');

    var payload = JSON.stringify({
      topic: topic,
      title: '實時社交熱話測試推送 · Kobo Dashboard',
      message: bodyText,
      tags: ['fire', 'loudspeaker'],
      click: 'https://fevalester-alt.github.io/kobo-dashboard/#trends'
    });

    var xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://ntfy.sh', true);
    xhr.timeout = 10000;
    try {
      xhr.setRequestHeader('Content-Type', 'application/json; charset=utf-8');
    } catch (e) {}
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status >= 200 && xhr.status < 300) {
          setPushStatus('✓ 已成功發送測試推送至 ntfy.sh/' + topic + '！請喺 iPad / iPhone 嘅 ntfy App 訂閱此頻道即可接收。', false);
        } else {
          setPushStatus('推送失敗（HTTP ' + xhr.status + '），請檢查網絡或稍後再試。', true);
        }
      }
    };
    xhr.onerror = function () {
      setPushStatus('未能連接 ntfy.sh，請檢查網絡連線。', true);
    };
    xhr.send(payload);
  }

  function initSocialTrendsPage() {
    var openBtn = document.getElementById('trend-alert-open');
    if (openBtn) {
      openBtn.onclick = function () {
        hideTrendAlertBanner();
        switchPage(6);
      };
    }

    var closeBtn = document.getElementById('trend-alert-close');
    if (closeBtn) {
      closeBtn.onclick = function () {
        hideTrendAlertBanner();
        if (trendsDataCache && trendsDataCache.alerts) {
          markTrendAlertsSeen(trendsDataCache.alerts);
        }
        setTrendsTabDot(false);
      };
    }

    var toggleDrawerBtn = document.getElementById('push-settings-toggle');
    if (toggleDrawerBtn) {
      toggleDrawerBtn.onclick = function () {
        var drawer = document.getElementById('push-settings-drawer');
        var isOpen = drawer.style.display === 'block';
        drawer.style.display = isOpen ? 'none' : 'block';
        if (!isOpen) syncPushSettingsUI();
      };
    }

    var refreshBtn = document.getElementById('trends-refresh-btn');
    if (refreshBtn) {
      refreshBtn.onclick = function () {
        var sub = document.getElementById('trends-updated-sub');
        if (sub) sub.innerHTML = '正在刷新實時熱話...';
        loadSocialTrends(true);
      };
    }

    var inAppBtn = document.getElementById('inapp-alert-toggle');
    if (inAppBtn) {
      inAppBtn.onclick = function () {
        var cur = storageGet('kobo_dash_inapp_alerts', '1') !== '0';
        storageSet('kobo_dash_inapp_alerts', cur ? '0' : '1');
        if (cur) hideTrendAlertBanner();
        syncPushSettingsUI();
      };
    }

    var webBtn = document.getElementById('web-notif-toggle');
    if (webBtn) {
      webBtn.onclick = function () {
        if (!window.Notification) {
          setPushStatus('此裝置（如 Kobo 瀏覽器）不支援系統推送，已自動使用頁內突發橫幅。', false);
          return;
        }
        if (window.Notification.permission === 'granted') {
          var nextOn = storageGet('kobo_dash_web_notif', '0') !== '1';
          storageSet('kobo_dash_web_notif', nextOn ? '1' : '0');
          syncPushSettingsUI();
          setPushStatus(nextOn ? '✓ 已啟用瀏覽器系統通知。' : '已暫停瀏覽器系統通知。', false);
          return;
        }
        try {
          window.Notification.requestPermission(function (perm) {
            if (perm === 'granted') {
              storageSet('kobo_dash_web_notif', '1');
              setPushStatus('✓ 已獲得系統通知權限！有新急升熱話時會即時提醒。', false);
            } else {
              storageSet('kobo_dash_web_notif', '0');
              setPushStatus('未獲得瀏覽器通知權限，仍可正常使用頁內橫幅及 ntfy 手機推送。', true);
            }
            syncPushSettingsUI();
          });
        } catch (e) {}
      };
    }

    var previewBtn = document.getElementById('preview-banner-btn');
    if (previewBtn) {
      previewBtn.onclick = function () {
        var sample = (trendsDataCache && trendsDataCache.alerts && trendsDataCache.alerts[0])
          ? trendsDataCache.alerts[0]
          : { reason: '香港熱搜 Top 1', title: '實時社交熱話推送橫幅預覽', metric: '剛剛' };
        showTrendAlertBanner(sample, 2);
        setPushStatus('✓ 已喺頁面頂部顯示突發熱話橫幅預覽！', false);
      };
    }

    var genBtn = document.getElementById('ntfy-gen-btn');
    if (genBtn) {
      genBtn.onclick = function () {
        var rand = Math.floor(100000 + Math.random() * 900000);
        var topic = 'hk-kobo-trends-' + rand;
        document.getElementById('ntfy-topic-input').value = topic;
        storageSet('kobo_dash_ntfy_topic', topic);
        setPushStatus('已生成私密頻道：' + topic + '（記得同時加入 ntfy App 同 GitHub Secret NTFY_TOPIC）', false);
      };
    }

    var saveBtn = document.getElementById('ntfy-save-btn');
    if (saveBtn) {
      saveBtn.onclick = function () {
        var input = document.getElementById('ntfy-topic-input');
        var topic = (input.value || '').replace(/[^A-Za-z0-9_-]/g, '');
        input.value = topic;
        storageSet('kobo_dash_ntfy_topic', topic);
        setPushStatus(topic ? ('✓ 已儲存頻道：' + topic) : '已清除本機 ntfy 頻道設定。', false);
      };
    }

    var testBtn = document.getElementById('ntfy-test-btn');
    if (testBtn) {
      testBtn.onclick = sendTestNtfyPush;
    }

    var fPills = document.getElementById('trends-filter-bar').getElementsByTagName('button');
    for (var p = 0; p < fPills.length; p++) {
      (function (btn) {
        btn.onclick = function () {
          applyTrendsFilter(btn.getAttribute('data-cat'));
        };
      })(fPills[p]);
    }

    syncPushSettingsUI();
  }

  // ==================== PAGE 8: CASHMATE FINANCE RESEARCH ====================
  var cashmateLoaded = false;
  var cashmateDataCache = null;
  var cashmateFilter = 'all';
  var cashmateExpanded = false;

  function matchesCashMateFilter(art, filter) {
    if (!filter || filter === 'all') return true;
    if (filter === '深度研究' || filter === '美股週報') {
      return art.section === filter;
    }
    var hay = ((art.fullTitle || art.title || '') + ' ' + (art.summary || '') + ' ' + (art.topics ? art.topics.join(' ') : '') + ' ' + (art.tickers ? art.tickers.join(' ') : '')).toLowerCase();
    if (filter === 'ai') {
      return /ai|晶片|半導體|nvidia|nvda|openai|anthropic|claude|gemini|amd|intc|tsm|算力|數據中心/.test(hay);
    }
    if (filter === 'macro') {
      return /利率|聯儲局|美債|樓市|按揭|hibor|日圓|油價|通脹|關稅|中美|英倫銀行|債息|宏觀/.test(hay);
    }
    if (filter === 'crypto') {
      return /比特幣|bitcoin|btc|eth|mstr|coin|ibit|加密|幣/.test(hay);
    }
    return true;
  }

  function buildCashMateTagsHTML(art, maxTickers) {
    var html = '';
    var topics = art.topics || [];
    for (var i = 0; i < topics.length && i < 3; i++) {
      html += '<span class="cm-topic-tag">' + escapeHTML(topics[i]) + '</span>';
    }
    var tickers = art.tickers || [];
    var limitT = maxTickers || 4;
    for (var j = 0; j < tickers.length && j < limitT; j++) {
      html += '<button type="button" class="cm-ticker-pill" data-cm-ticker="' + escapeHTML(tickers[j]) + '">$' + escapeHTML(tickers[j]) + '</button>';
    }
    return html;
  }

  function bindCashMateTickerButtons(container) {
    if (!container) return;
    var btns = container.getElementsByTagName('button');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        var tkr = btn.getAttribute('data-cm-ticker');
        if (tkr) {
          btn.onclick = function () {
            switchPage(2);
            lookupStock(tkr);
          };
        }
      })(btns[i]);
    }
  }

  function renderCashMateUI() {
    var heroEl = document.getElementById('cashmate-hero');
    var listEl = document.getElementById('cashmate-list-wrap');
    var moreBtn = document.getElementById('cashmate-more-btn');
    if (!heroEl || !listEl || !cashmateDataCache) return;

    var all = cashmateDataCache.articles || [];
    var filtered = [];
    for (var i = 0; i < all.length; i++) {
      if (matchesCashMateFilter(all[i], cashmateFilter)) {
        filtered.push(all[i]);
      }
    }

    if (!filtered.length) {
      heroEl.innerHTML = '<div class="eta-empty">此分類暫無相符文章，請切換其他主題。</div>';
      listEl.innerHTML = '';
      if (moreBtn) moreBtn.style.display = 'none';
      return;
    }

    // Featured #1 article hero card
    var lead = filtered[0];
    var leadSecCls = lead.section === '美股週報' ? 'cm-sec-pill weekly' : 'cm-sec-pill';
    heroEl.innerHTML =
      '<div class="cm-hero-meta">' +
        '<div class="cm-hero-left">' +
          '<span class="' + leadSecCls + '">' + escapeHTML(lead.section || '深度研究') + '</span>' +
          '<span class="cm-latest-pill">最新研究</span>' +
        '</div>' +
        '<div class="cm-hero-right">' + escapeHTML(lead.dateLabel || lead.shortDate || '') + '</div>' +
      '</div>' +
      '<a class="cm-hero-title" href="' + escapeHTML(lead.url) + '" target="_blank" rel="noopener">' + escapeHTML(lead.title) + '</a>' +
      (lead.subtitle ? '<div class="cm-hero-sub">' + escapeHTML(lead.subtitle) + '</div>' : '') +
      (lead.summary ? '<div class="cm-hero-desc">' + escapeHTML(lead.summary) + '</div>' : '') +
      '<div class="cm-tags-bar">' +
        '<div class="cm-tags-left">' + buildCashMateTagsHTML(lead, 5) + '</div>' +
        '<div class="cm-tags-right"><a class="cm-read-link" href="' + escapeHTML(lead.url) + '" target="_blank" rel="noopener">閱讀全文 ↗</a></div>' +
      '</div>';
    bindCashMateTickerButtons(heroEl);

    // Remaining articles grid (2 cols in landscape, 1 col in portrait)
    var rest = filtered.slice(1);
    var showLimit = cashmateExpanded ? rest.length : 8;
    var visible = rest.slice(0, showLimit);
    var cols = isLandscapeMode ? 2 : 1;

    var html = '';
    if (visible.length > 0) {
      html += '<table class="cm-grid-table"><tbody>';
      for (var r = 0; r < visible.length; r += cols) {
        html += '<tr>';
        for (var c = 0; c < cols; c++) {
          var a = visible[r + c];
          if (a) {
            var secCls = a.section === '美股週報' ? 'cm-sec-pill weekly' : 'cm-sec-pill';
            html +=
              '<td class="cm-card-cell">' +
                '<div class="cm-card-top">' +
                  '<div class="cm-hero-left"><span class="' + secCls + '">' + escapeHTML(a.section || '深度研究') + '</span></div>' +
                  '<div class="cm-card-date">' + escapeHTML(a.dateLabel || a.shortDate || '') + '</div>' +
                '</div>' +
                '<a class="cm-card-title" href="' + escapeHTML(a.url) + '" target="_blank" rel="noopener">' + escapeHTML(a.title) + '</a>' +
                (a.subtitle ? '<div class="cm-card-sub">' + escapeHTML(a.subtitle) + '</div>' : '') +
                (a.summary ? '<div class="cm-card-desc">' + escapeHTML(a.summary) + '</div>' : '') +
                '<div>' + buildCashMateTagsHTML(a, 4) + '</div>' +
              '</td>';
          } else {
            html += '<td class="cm-card-cell" style="visibility:hidden;border:none;background:transparent;"></td>';
          }
        }
        html += '</tr>';
      }
      html += '</tbody></table>';
    }

    listEl.innerHTML = html;
    bindCashMateTickerButtons(listEl);

    if (moreBtn) {
      if (rest.length > 8) {
        moreBtn.style.display = 'inline-block';
        moreBtn.innerHTML = cashmateExpanded
          ? '收起較早文章 ▲'
          : ('顯示更多文章（共 ' + filtered.length + ' 篇）▾');
      } else {
        moreBtn.style.display = 'none';
      }
    }
  }

  function loadCashMate() {
    var url = 'data/cashmate.json?t=' + (new Date().getTime());
    getJSON(url, function (data) {
      cashmateLoaded = true;
      cashmateDataCache = data;
      var sub = document.getElementById('cashmate-updated-sub');
      if (sub && data && data.updatedLabel) {
        sub.innerHTML = '更新：' + escapeHTML(data.updatedLabel) + ' · ' + (data.count || 0) + ' 篇';
      }
      renderCashMateUI();
    }, function () {
      var heroEl = document.getElementById('cashmate-hero');
      if (heroEl && !cashmateDataCache) {
        heroEl.innerHTML = '<div class="eta-empty">暫時未能載入 CashMate 文章，請點擊「原站 ↗」直接瀏覽。</div>';
      }
    });
  }

  function initCashMatePage() {
    var fBar = document.getElementById('cashmate-filter-bar');
    if (fBar) {
      var pills = fBar.getElementsByTagName('button');
      for (var i = 0; i < pills.length; i++) {
        (function (btn) {
          btn.onclick = function () {
            cashmateFilter = btn.getAttribute('data-cmcat') || 'all';
            cashmateExpanded = false;
            for (var k = 0; k < pills.length; k++) {
              pills[k].className = pills[k] === btn ? 'q-pill active-pill' : 'q-pill';
            }
            renderCashMateUI();
          };
        })(pills[i]);
      }
    }

    var moreBtn = document.getElementById('cashmate-more-btn');
    if (moreBtn) {
      moreBtn.onclick = function () {
        cashmateExpanded = !cashmateExpanded;
        renderCashMateUI();
      };
    }

    var refBtn = document.getElementById('cashmate-refresh-btn');
    if (refBtn) {
      refBtn.onclick = function () {
        var sub = document.getElementById('cashmate-updated-sub');
        if (sub) sub.innerHTML = '正在刷新文章...';
        loadCashMate();
      };
    }
  }

  // ==================== SILENT BACKGROUND AUTO-REFRESH ====================
  function refreshAllSilent() {
    updateClock();
    loadBuses();
    loadMarkets();
    if (currentPage === 3 || cryptoLoaded) loadCrypto();
    if (currentPage === 3 && !fxLoaded) loadFX();
    if (currentPage === 4 && storageGet('kobo_dash_airlabs_key', '')) {
      lookupFlight(document.getElementById('flight-search-input').value);
    }
  }

  function initAutoRefresh() {
    document.getElementById('refresh-btn').onclick = function () {
      document.getElementById('sync-status').innerHTML = '更新中...';
      loadWeather();
      loadBuses();
      loadMarkets();
      loadSocialTrends(currentPage === 6);
      if (cashmateLoaded || currentPage === 7) loadCashMate();
      if (fxLoaded || currentPage === 3) loadFX();
      if (cryptoLoaded || currentPage === 3) loadCrypto();
      if (flightLoaded && currentPage === 4) {
        lookupFlight(document.getElementById('flight-search-input').value);
      }
      setTimeout(updateClock, 400);
    };

    // Clock every 15s, live quotes/buses every 60s, weather every 5m, FX & trends every 10m
    setInterval(updateClock, 15000);
    setInterval(refreshAllSilent, 60000);
    setInterval(loadWeather, 300000);
    setInterval(function () { if (fxLoaded) loadFX(); }, 600000);
    setInterval(function () { loadSocialTrends(false); }, 600000);
    setInterval(function () { if (cashmateLoaded) loadCashMate(); }, 600000);
  }

  function initFXCalculator() {
    document.getElementById('fx-amount-input').oninput = updateFXCalculator;
    document.getElementById('fx-ccy-select').onchange = updateFXCalculator;
  }

  // ==================== BOOTSTRAP ====================
  initTheme();
  initRotation();
  updateClock();
  loadWeather();
  loadBuses();
  loadMarkets();
  initInteractiveSearch();
  initFXCalculator();
  initFlightPage();
  initPerpetualCalendar();
  initSocialTrendsPage();
  initCashMatePage();
  initNavigation();
  loadSocialTrends(false);
  initAutoRefresh();
})();
