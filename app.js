/* Kobo E-Ink Office Dashboard Logic (ES5 compatible for Kobo WebKit) */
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

  // Fixed order so stocks never jump on refresh (SPY tracks S&P 500 on Finnhub free tier)
  var STOCKS = [
    { sym: 'SPY', name: 'S&P 500 ETF' },
    { sym: 'QQQ', name: 'Nasdaq 100' },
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

  // Manual ISO-8601 parser for full compatibility with older Kobo WebKit
  function parseISOTime(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return NaN;
    var m = isoStr.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})?$/);
    if (!m) return Date.parse(isoStr);
    var year = parseInt(m[1], 10);
    var month = parseInt(m[2], 10) - 1;
    var day = parseInt(m[3], 10);
    var hour = parseInt(m[4], 10);
    var min = parseInt(m[5], 10);
    var sec = parseInt(m[6], 10);
    var utcMs = Date.UTC(year, month, day, hour, min, sec);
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
            var data = JSON.parse(xhr.responseText);
            onSuccess(data);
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

  // ==================== CLOCK (HKT UTC+8) ====================
  function updateClock() {
    var hk = new Date(new Date().getTime() + 8 * 3600000);
    var hhmm = pad2(hk.getUTCHours()) + ':' + pad2(hk.getUTCMinutes());
    var hhmmss = hhmm + ':' + pad2(hk.getUTCSeconds());
    document.getElementById('clock').innerHTML = hhmm;
    document.getElementById('date-text').innerHTML =
      hk.getUTCFullYear() + '年' + (hk.getUTCMonth() + 1) + '月' + hk.getUTCDate() + '日';
    document.getElementById('weekday-badge').innerHTML = WEEKDAYS[hk.getUTCDay()];
    document.getElementById('sync-status').innerHTML = '已同步 ' + hhmm + ' HKT';
    document.getElementById('footer-updated').innerHTML = '最後更新：' + hhmmss + ' HKT';
  }

  // ==================== WEATHER SVG ICONS ====================
  function getWeatherSVG(code) {
    var c = parseInt(code, 10);
    // Sun (50, 90, 91)
    if (c === 50 || c === 90 || c === 91) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round">' +
        '<circle cx="24" cy="24" r="9" fill="#000"/>' +
        '<line x1="24" y1="5" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="43"/>' +
        '<line x1="5" y1="24" x2="10" y2="24"/><line x1="38" y1="24" x2="43" y2="24"/>' +
        '<line x1="10.6" y1="10.6" x2="14.1" y2="14.1"/><line x1="33.9" y1="33.9" x2="37.4" y2="37.4"/>' +
        '<line x1="37.4" y1="10.6" x2="33.9" y2="14.1"/><line x1="14.1" y1="33.9" x2="10.6" y2="37.4"/>' +
        '</svg>';
    }
    // Partly cloudy (51, 52)
    if (c === 51 || c === 52) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke="#000" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="18" cy="18" r="6" fill="#000"/>' +
        '<line x1="18" y1="6" x2="18" y2="9"/><line x1="6" y1="18" x2="9" y2="18"/>' +
        '<line x1="9.5" y1="9.5" x2="11.8" y2="11.8"/><line x1="26.5" y1="9.5" x2="24.2" y2="11.8"/>' +
        '<path d="M16 36h18a7 7 0 0 0 1.4-13.8A9 9 0 0 0 18 20.5a6.5 6.5 0 0 0-2 15.5z" fill="#fff"/>' +
        '</svg>';
    }
    // Rain / Showers (53, 54, 62, 63, 64)
    if (c === 53 || c === 54 || (c >= 62 && c <= 64)) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke="#000" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M13 28h22a7 7 0 0 0 1.4-13.8A9.5 9.5 0 0 0 18.2 12 7 7 0 0 0 13 28z" fill="#fff"/>' +
        '<line x1="17" y1="33" x2="14" y2="41"/><line x1="25" y1="33" x2="22" y2="41"/><line x1="33" y1="33" x2="30" y2="41"/>' +
        '</svg>';
    }
    // Thunderstorm (65)
    if (c === 65) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke="#000" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M13 26h22a7 7 0 0 0 1.4-13.8A9.5 9.5 0 0 0 18.2 10 7 7 0 0 0 13 26z" fill="#fff"/>' +
        '<polygon points="24,26 18,36 23,36 21,44 31,32 25,32" fill="#000" stroke="none"/>' +
        '</svg>';
    }
    // Moon / Night fine (70-77)
    if (c >= 70 && c <= 77) {
      return '<svg viewBox="0 0 48 48" fill="none" stroke="#000" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M31 11A13 13 0 1 0 37 33 10.5 10.5 0 0 1 31 11z" fill="#000"/>' +
        '</svg>';
    }
    // Default Cloudy / Mist / Windy (60, 61, 80-85, 92, 93)
    return '<svg viewBox="0 0 48 48" fill="none" stroke="#000" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 34h24a7.5 7.5 0 0 0 1.5-14.8A10 10 0 0 0 18.3 16.5 7.5 7.5 0 0 0 12 34z" fill="#fff"/>' +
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
      document.getElementById('weather-extra').innerHTML = parts.length > 0 ? parts.join(' / ') : '--';
    }

    // Default cloud icon while loading or if offline
    document.getElementById('weather-icon').innerHTML = getWeatherSVG(60);

    // Current weather (rhrread)
    getJSON('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc', function (data) {
      // Temperature: prefer Hong Kong Observatory station
      if (data.temperature && data.temperature.data && data.temperature.data.length > 0) {
        var picked = data.temperature.data[0];
        for (var i = 0; i < data.temperature.data.length; i++) {
          if (data.temperature.data[i].place === '香港天文台') {
            picked = data.temperature.data[i];
            break;
          }
        }
        document.getElementById('weather-temp').innerHTML = picked.value + '°';
        document.getElementById('weather-station').innerHTML = escapeHTML(picked.place);
      }

      // Icon & Condition
      if (data.icon && data.icon.length > 0) {
        var iconCode = data.icon[0];
        document.getElementById('weather-icon').innerHTML = getWeatherSVG(iconCode);
        document.getElementById('weather-cond').innerHTML = HKO_ICON_TEXT[iconCode] || '香港天氣';
      }

      // Humidity
      if (data.humidity && data.humidity.data && data.humidity.data.length > 0) {
        document.getElementById('weather-hum').innerHTML = data.humidity.data[0].value + '%';
      }

      // UV Index
      if (data.uvindex && data.uvindex.data && data.uvindex.data.length > 0) {
        var uv = data.uvindex.data[0];
        uvText = 'UV ' + uv.value + (uv.desc ? ' ' + escapeHTML(uv.desc) : '');
        renderExtra();
      }

      // Active Warnings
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

    // 9-day forecast (fnd) — today range + next 3 days
    getJSON('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=tc', function (data) {
      var list = data.weatherForecast;
      if (!list || list.length === 0) return;

      var today = list[0];
      if (today.forecastMintemp && today.forecastMaxtemp) {
        document.getElementById('weather-range').innerHTML =
          today.forecastMintemp.value + '° / ' + today.forecastMaxtemp.value + '°';
      }
      if (today.PSR) {
        rainText = '降雨' + escapeHTML(today.PSR);
        renderExtra();
      }
      if (today.forecastWeather) {
        document.getElementById('forecast-summary').innerHTML = '今日：' + escapeHTML(today.forecastWeather);
      }

      var rowsHTML = '';
      var maxDays = Math.min(4, list.length);
      for (var d = 1; d < maxDays; d++) {
        var day = list[d];
        var label = d === 1 ? '明日' : escapeHTML(day.week);
        var minT = day.forecastMintemp ? day.forecastMintemp.value : '--';
        var maxT = day.forecastMaxtemp ? day.forecastMaxtemp.value : '--';
        var psr = day.PSR ? '降雨：' + escapeHTML(day.PSR) : '';
        rowsHTML +=
          '<tr>' +
            '<td class="forecast-day">' + label + '</td>' +
            '<td class="forecast-icon-cell">' + getWeatherSVG(day.ForecastIcon) + '</td>' +
            '<td class="forecast-psr">' + psr + '</td>' +
            '<td class="forecast-range">' + minT + '° – ' + maxT + '°</td>' +
          '</tr>';
      }
      document.getElementById('forecast-table').innerHTML = '<tbody>' + rowsHTML + '</tbody>';
    }, function () {
      document.getElementById('forecast-summary').innerHTML = '預報資料暫時未能載入';
      document.getElementById('forecast-table').innerHTML = '';
    });
  }

  // ==================== BUS ETA (CTB + KMB MERGED) ====================
  function renderBusSkeleton() {
    var html = '';
    for (var i = 0; i < BUS_ROUTES.length; i++) {
      var b = BUS_ROUTES[i];
      var jointBadge = b.joint ? '<span class="joint-tag">聯營</span>' : '';
      html +=
        '<tr class="bus-row">' +
          '<td class="bus-route-cell"><span class="route-badge">' + escapeHTML(b.route) + '</span></td>' +
          '<td class="bus-info-cell">' +
            '<div class="bus-dest">' + escapeHTML(b.dest) + jointBadge + '</div>' +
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

    // Sort chronologically and deduplicate near-identical timestamps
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
      var cls = k === 0 ? 'eta-pill eta-next' : 'eta-pill';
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

  // ==================== US STOCKS (FIXED 2-COLUMN GRID) ====================
  function renderStockSkeleton() {
    var html = '';
    for (var i = 0; i < STOCKS.length; i += 2) {
      var left = STOCKS[i];
      var right = STOCKS[i + 1];
      html += '<tr>';
      html += buildStockCellHTML(left, 'stock-cell stock-cell-left');
      if (right) {
        html += buildStockCellHTML(right, 'stock-cell stock-cell-right');
      } else {
        html += '<td class="stock-cell stock-cell-right"></td>';
      }
      html += '</tr>';
    }
    document.getElementById('stock-tbody').innerHTML = html;
  }

  function buildStockCellHTML(stock, cls) {
    return '<td class="' + cls + '">' +
      '<div class="stock-inner">' +
        '<div class="stock-id">' +
          '<span class="stock-sym">' + escapeHTML(stock.sym) + '</span>' +
          '<span class="stock-name">' + escapeHTML(stock.name) + '</span>' +
        '</div>' +
        '<div class="stock-quote">' +
          '<span class="stock-price" id="sp-' + stock.sym + '">--</span>' +
          '<span class="stock-chg flat" id="sc-' + stock.sym + '">--</span>' +
        '</div>' +
      '</div>' +
    '</td>';
  }

  function loadStocks() {
    renderStockSkeleton();
    for (var i = 0; i < STOCKS.length; i++) {
      (function (stock) {
        var url = 'https://finnhub.io/api/v1/quote?symbol=' + stock.sym + '&token=' + FINNHUB_KEY;
        getJSON(url, function (data) {
          var priceEl = document.getElementById('sp-' + stock.sym);
          var chgEl = document.getElementById('sc-' + stock.sym);
          if (!priceEl || !chgEl) return;

          if (data && typeof data.c === 'number' && data.c > 0) {
            priceEl.innerHTML = '$' + data.c.toFixed(2);
            var dp = typeof data.dp === 'number' ? data.dp : 0;
            if (dp > 0.004) {
              chgEl.className = 'stock-chg up';
              chgEl.innerHTML = '▲ +' + dp.toFixed(2) + '%';
            } else if (dp < -0.004) {
              chgEl.className = 'stock-chg down';
              chgEl.innerHTML = '▼ ' + dp.toFixed(2) + '%';
            } else {
              chgEl.className = 'stock-chg flat';
              chgEl.innerHTML = '0.00%';
            }
          } else {
            priceEl.innerHTML = 'N/A';
            chgEl.className = 'stock-chg flat';
            chgEl.innerHTML = '--';
          }
        }, function () {
          var priceEl = document.getElementById('sp-' + stock.sym);
          if (priceEl) priceEl.innerHTML = 'ERR';
        });
      })(STOCKS[i]);
    }
  }

  // ==================== INIT ====================
  updateClock();
  loadWeather();
  loadBuses();
  loadStocks();
})();
