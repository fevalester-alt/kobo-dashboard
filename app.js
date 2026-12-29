/* Kobo Office Dashboard Logic (ES5 compatible for Kobo WebKit) */
(function () {
  'use strict';

  var FINNHUB_KEY = 'dcp8779r01qmk0lug2t0dcp8779r01qmk0lug2tg';

  var BUS_ROUTES = [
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
    }
  ];

  // Tier A: Index ETFs (SPY replaces Finnhub unsupported SPX)
  var INDEX_STOCKS = [
    { sym: 'SPY', name: 'S&P 500 ETF' },
    { sym: 'QQQ', name: 'Nasdaq 100 ETF' }
  ];

  // Tier B: 3x2 Individual Equities Grid
  var EQUITY_STOCKS = [
    { sym: 'AAPL', name: 'Apple' },
    { sym: 'TSLA', name: 'Tesla' },
    { sym: 'PLTR', name: 'Palantir' },
    { sym: 'CRWD', name: 'CrowdStrike' },
    { sym: 'JPM', name: 'JPMorgan' },
    { sym: 'V', name: 'Visa' }
  ];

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

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  // ==================== THEME TOGGLE (COLOR / MONO) ====================
  function applyTheme(mode) {
    var isMono = mode === 'mono';
    document.documentElement.className = isMono ? 'theme-mono' : '';
    document.body.className = isMono ? 'theme-mono' : '';
    var btn = document.getElementById('theme-btn');
    if (btn) {
      btn.innerHTML = isMono ? '◈ 彩色' : '◐ 黑白';
    }
    try {
      window.localStorage.setItem('kobo_dash_theme', isMono ? 'mono' : 'color');
    } catch (e) {}
  }

  function initTheme() {
    var saved = 'color';
    try {
      saved = window.localStorage.getItem('kobo_dash_theme') || 'color';
    } catch (e) {}
    applyTheme(saved);

    var btn = document.getElementById('theme-btn');
    if (btn) {
      btn.onclick = function () {
        var next = document.body.className.indexOf('theme-mono') !== -1 ? 'color' : 'mono';
        applyTheme(next);
      };
    }
  }

  // ==================== CLOCK (HKT UTC+8) ====================
  function updateClock() {
    var hk = new Date(new Date().getTime() + 8 * 3600000);
    var hh = pad2(hk.getUTCHours());
    var mm = pad2(hk.getUTCMinutes());
    var ss = pad2(hk.getUTCSeconds());
    document.getElementById('clock').innerHTML = hh + '<span class="clock-colon">:</span>' + mm;
    document.getElementById('date-text').innerHTML =
      hk.getUTCFullYear() + '年' + (hk.getUTCMonth() + 1) + '月' + hk.getUTCDate() + '日';
    document.getElementById('weekday-badge').innerHTML = WEEKDAYS[hk.getUTCDay()];
    document.getElementById('sync-status').innerHTML = '已同步 ' + hh + ':' + mm + ' HKT';
    document.getElementById('footer-updated').innerHTML = '最後更新：' + hh + ':' + mm + ':' + ss + ' HKT';
  }

  // ==================== MULTI-TONE EDITORIAL SVG WEATHER ICONS ====================
  function getWeatherSVG(code) {
    var c = parseInt(code, 10);
    var sun = '#c27d1a';
    var ink = '#1e3a5f';
    var rain = '#2b5f8f';
    // Sun (50, 90, 91)
    if (c === 50 || c === 90 || c === 91) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke="' + sun + '" stroke-width="3" stroke-linecap="round">' +
        '<circle cx="24" cy="24" r="9" fill="' + sun + '"/>' +
        '<line x1="24" y1="5" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="43"/>' +
        '<line x1="5" y1="24" x2="10" y2="24"/><line x1="38" y1="24" x2="43" y2="24"/>' +
        '<line x1="10.6" y1="10.6" x2="14.1" y2="14.1"/><line x1="33.9" y1="33.9" x2="37.4" y2="37.4"/>' +
        '<line x1="37.4" y1="10.6" x2="33.9" y2="14.1"/><line x1="14.1" y1="33.9" x2="10.6" y2="37.4"/>' +
        '</svg>';
    }
    // Partly cloudy (51, 52)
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
    // Rain / Showers (53, 54, 62, 63, 64)
    if (c === 53 || c === 54 || (c >= 62 && c <= 64)) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M13 28h22a7 7 0 0 0 1.4-13.8A9.5 9.5 0 0 0 18.2 12 7 7 0 0 0 13 28z" fill="#e8eef5" stroke="' + ink + '"/>' +
        '<line x1="17" y1="33" x2="14" y2="41" stroke="' + rain + '"/>' +
        '<line x1="25" y1="33" x2="22" y2="41" stroke="' + rain + '"/>' +
        '<line x1="33" y1="33" x2="30" y2="41" stroke="' + rain + '"/>' +
        '</svg>';
    }
    // Thunderstorm (65)
    if (c === 65) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M13 26h22a7 7 0 0 0 1.4-13.8A9.5 9.5 0 0 0 18.2 10 7 7 0 0 0 13 26z" fill="#e8eef5" stroke="' + ink + '"/>' +
        '<polygon points="24,26 18,36 23,36 21,44 31,32 25,32" fill="#b8422b" stroke="none"/>' +
        '</svg>';
    }
    // Moon / Night fine (70-77)
    if (c >= 70 && c <= 77) {
      return '<svg viewBox="0 0 48 48" fill="none">' +
        '<path d="M31 11A13 13 0 1 0 37 33 10.5 10.5 0 0 1 31 11z" fill="' + ink + '"/>' +
        '</svg>';
    }
    // Default Cloudy
    return '<svg viewBox="0 0 48 48" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 34h24a7.5 7.5 0 0 0 1.5-14.8A10 10 0 0 0 18.3 16.5 7.5 7.5 0 0 0 12 34z" fill="#e8eef5"/>' +
      '</svg>';
  }

  // ==================== WEATHER ====================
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

  // ==================== BUS ETA (CTB + KMB MERGED) ====================
  function renderBusSkeleton() {
    var html = '';
    for (var i = 0; i < BUS_ROUTES.length; i++) {
      var b = BUS_ROUTES[i];
      var badgeCls = b.joint ? 'route-badge route-joint' : 'route-badge route-island';
      var jointTag = b.joint ? '<span class="joint-pill">聯營</span>' : '';
      html +=
        '<tr class="bus-row">' +
          '<td class="bus-badge-cell"><span class="' + badgeCls + '">' + escapeHTML(b.route) + '</span></td>' +
          '<td class="bus-meta-cell">' +
            '<div class="bus-dest">' + escapeHTML(b.dest) + jointTag + '</div>' +
            '<div class="bus-stop">' + escapeHTML(b.stopName) + '</div>' +
          '</td>' +
          '<td class="bus-etas-cell" id="' + b.id + '"><span class="eta-empty">載入中...</span></td>' +
        '</tr>';
    }
    document.getElementById('bus-tbody').innerHTML = html;
  }

  function renderBusArrivalCell(busCfg, arrivals) {
    var cell = document.getElementById(busCfg.id);
    if (!cell) return;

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
      cell.innerHTML = '<span class="eta-empty">暫無班次</span>';
      return;
    }

    var html = '';
    for (var k = 0; k < unique.length; k++) {
      var item = unique[k];
      var minLabel = item.mins <= 0 ? '即將' : (item.mins + ' 分');
      var cls = k === 0 ? 'eta-chip eta-first' : 'eta-chip';
      var coSuffix = busCfg.joint ? (' ' + item.co) : '';
      html +=
        '<span class="' + cls + '">' +
          '<span class="eta-min">' + minLabel + '</span>' +
          '<span class="eta-clock">' + item.hhmm + coSuffix + '</span>' +
        '</span>';
    }
    cell.innerHTML = html;
  }

  function loadBusRoute(busCfg) {
    var pending = busCfg.sources.length;
    var collected = [];

    function onDone() {
      pending -= 1;
      if (pending <= 0) {
        renderBusArrivalCell(busCfg, collected);
      }
    }

    for (var s = 0; s < busCfg.sources.length; s++) {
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
            if (e.dir !== src.dir || !e.eta) continue;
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
      })(busCfg.sources[s]);
    }
  }

  function loadBuses() {
    renderBusSkeleton();
    for (var i = 0; i < BUS_ROUTES.length; i++) {
      loadBusRoute(BUS_ROUTES[i]);
    }
  }

  // ==================== US MARKETS (INDEX BANNER + 3x2 GRID) ====================
  function getStockLogoSVG(sym) {
    // Crisp bespoke inline SVG medallions (32x32) — instant load on Kobo & iPad, zero external failures
    var logos = {
      // SPDR S&P 500 ETF
      SPY: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#136f3e"/>' +
        '<polyline points="5,22 11,17 16,19 23,11 27,13" fill="none" stroke="#8de0b0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<text x="16" y="13" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="8.5" font-weight="800" fill="#ffffff" letter-spacing="0.4">S&amp;P</text>' +
        '<text x="16" y="28" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="7.5" font-weight="800" fill="#d9f5e5">500</text>' +
        '</svg>',

      // Invesco Nasdaq 100 ETF
      QQQ: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#0082c8"/>' +
        '<path d="M8 23 L13 9 H16.5 L11.5 23 Z" fill="#ffffff"/>' +
        '<path d="M15.5 23 L20.5 9 H24 L19 23 Z" fill="#8fd4f7"/>' +
        '<path d="M13 9 L19 23 H15.5 L9.5 9 Z" fill="#ffffff" opacity="0.92"/>' +
        '</svg>',

      // Apple
      AAPL: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#1d1d1f"/>' +
        '<path d="M19.7 8.4c.7-.9 1.2-2.1 1.1-3.3-1 .1-2.3.7-3 1.6-.6.7-1.2 2-1 3.2 1.1.1 2.2-.6 2.9-1.5z" fill="#ffffff"/>' +
        '<path d="M23.2 17.5c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.7-2.8-.7-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.4-.1 0-2.5-1-2.5-3.4z" fill="#ffffff"/>' +
        '</svg>',

      // Tesla
      TSLA: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#cc0000"/>' +
        '<path d="M6.5 9.8c3.2-1.4 6.5-1.8 9.5-1.8s6.3.4 9.5 1.8l-.8 1.6c-2.6-1-5.4-1.3-8.7-1.3s-6.1.3-8.7 1.3l-.8-1.6z" fill="#ffffff"/>' +
        '<path d="M8.8 12.6c2.2-.6 4.4-.9 6.2-.9l1 1.4 1-1.4c1.8 0 4 .3 6.2.9-.7 1-1.5 1.6-2.7 1.8-.9-.5-2-.7-3-.7L16 25.5l-1.5-11.8c-1 0-2.1.2-3 .7-1.2-.2-2-.8-2.7-1.8z" fill="#ffffff"/>' +
        '</svg>',

      // Palantir
      PLTR: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#111317"/>' +
        '<circle cx="16" cy="13" r="5.6" fill="none" stroke="#ffffff" stroke-width="2.5"/>' +
        '<path d="M8.5 21.5 L16 25.4 L23.5 21.5" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"/>' +
        '</svg>',

      // CrowdStrike
      CRWD: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#e01f26"/>' +
        '<path d="M6 12.5 L16.2 15.2 L26 9.5 L20.5 17.6 L25 20.8 L16 19.6 L11.5 24 L12.8 18.2 L6 12.5 Z" fill="#ffffff"/>' +
        '</svg>',

      // JPMorgan Chase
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

      // Visa
      V: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#1a1f71"/>' +
        '<polygon points="7.5,9.5 12.5,9.5 14,13 9.5,11.2" fill="#f7b600"/>' +
        '<polygon points="10.2,9.5 14.2,9.5 17.1,19.5 21.4,9.5 25.2,9.5 18.7,23.5 14.8,23.5" fill="#ffffff"/>' +
        '</svg>'
    };
    return logos[sym] ||
      '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="32" height="32" fill="#1e3a5f"/>' +
        '<text x="16" y="20" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#fff">' + escapeHTML(sym.charAt(0)) + '</text>' +
      '</svg>';
  }

  function renderMarketSkeleton() {
    // Tier A: Index banners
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

    // Tier B: 3x2 Equity cards
    var eqHTML = '';
    for (var r = 0; r < EQUITY_STOCKS.length; r += 3) {
      eqHTML += '<tr>';
      for (var c = 0; c < 3; c++) {
        var st = EQUITY_STOCKS[r + c];
        if (st) {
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
                  '<span class="eq-chg flat" id="sc-' + st.sym + '">--</span>' +
                '</div>' +
              '</div>' +
              '<div class="eq-bottom">' +
                '<span class="eq-price" id="sp-' + st.sym + '">--</span>' +
                '<span class="eq-delta" id="sd-' + st.sym + '">--</span>' +
              '</div>' +
            '</td>';
        } else {
          eqHTML += '<td class="equity-card"></td>';
        }
      }
      eqHTML += '</tr>';
    }
    document.getElementById('equity-tbody').innerHTML = eqHTML;
  }

  function fetchQuote(stock, isIndex) {
    var url = 'https://finnhub.io/api/v1/quote?symbol=' + stock.sym + '&token=' + FINNHUB_KEY;
    getJSON(url, function (data) {
      var priceEl = document.getElementById('sp-' + stock.sym);
      var chgEl = document.getElementById('sc-' + stock.sym);
      var deltaEl = document.getElementById('sd-' + stock.sym);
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

        if (deltaEl) {
          deltaEl.innerHTML = dStr;
        }
      } else {
        priceEl.innerHTML = 'N/A';
        chgEl.innerHTML = '--';
      }
    }, function () {
      var priceEl = document.getElementById('sp-' + stock.sym);
      if (priceEl) priceEl.innerHTML = 'ERR';
    });
  }

  function loadMarkets() {
    renderMarketSkeleton();
    for (var i = 0; i < INDEX_STOCKS.length; i++) {
      fetchQuote(INDEX_STOCKS[i], true);
    }
    for (var j = 0; j < EQUITY_STOCKS.length; j++) {
      fetchQuote(EQUITY_STOCKS[j], false);
    }
  }

  // ==================== INIT ====================
  initTheme();
  updateClock();
  loadWeather();
  loadBuses();
  loadMarkets();
})();
