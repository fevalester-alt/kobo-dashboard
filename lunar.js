/* Chinese Perpetual Calendar Engine (1900-2100) — ES5 Compatible
 * Provides:
 * - Accurate Lunar date (year, month, day, leap month) via 1900-2100 bitmask table
 * - Accurate 24 Solar Terms (二十四節氣) via apparent solar ecliptic longitude (HKT UTC+8)
 * - Traditional Ganzhi (年柱、月柱、日柱天干地支), Zodiac (生肖), and 60-Jiazi Nayin (五行納音)
 */
(function (root) {
  'use strict';

  // Standard 1900-2100 Chinese Lunar Calendar table (201 entries)
  // Bits 0..3: leap month (0 if none); Bits 4..15: month 12..1 length (1=30d, 0=29d); Bit 16: leap month length (1=30d, 0=29d)
  var LUNAR_INFO = [
    0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
    0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
    0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
    0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
    0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
    0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
    0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
    0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
    0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
    0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096d5,0x092e0,
    0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
    0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
    0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
    0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
    0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
    0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
    0x092e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
    0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
    0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
    0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,
    0x0d520
  ];

  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ZODIAC = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];
  var LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '臘'];
  var LUNAR_MONTH_DISP = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  var LUNAR_DAYS = [
    '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ];

  // 30 pairs of 60-Jiazi Five Elements Nayin (五行納音)
  var NAYIN = [
    '海中金', '爐中火', '大林木', '路旁土', '劍鋒金',
    '山頭火', '澗下水', '城頭土', '白蠟金', '楊柳木',
    '泉中水', '屋上土', '霹靂火', '松柏木', '長流水',
    '沙中金', '山下火', '平地木', '壁上土', '金箔金',
    '覆燈火', '天河水', '大驛土', '釵釧金', '桑柘木',
    '大溪水', '沙中土', '天上火', '石榴木', '大海水'
  ];

  // 24 Solar Terms ordered from 小寒 (285 deg, Jan) through 冬至 (270 deg, Dec)
  var SOLAR_TERMS = [
    { name: '小寒', deg: 285, month: 1, jie: true, branchIdx: 1 },
    { name: '大寒', deg: 300, month: 1, jie: false },
    { name: '立春', deg: 315, month: 2, jie: true, branchIdx: 2 },
    { name: '雨水', deg: 330, month: 2, jie: false },
    { name: '驚蟄', deg: 345, month: 3, jie: true, branchIdx: 3 },
    { name: '春分', deg: 0,   month: 3, jie: false },
    { name: '清明', deg: 15,  month: 4, jie: true, branchIdx: 4 },
    { name: '穀雨', deg: 30,  month: 4, jie: false },
    { name: '立夏', deg: 45,  month: 5, jie: true, branchIdx: 5 },
    { name: '小滿', deg: 60,  month: 5, jie: false },
    { name: '芒種', deg: 75,  month: 6, jie: true, branchIdx: 6 },
    { name: '夏至', deg: 90,  month: 6, jie: false },
    { name: '小暑', deg: 105, month: 7, jie: true, branchIdx: 7 },
    { name: '大暑', deg: 120, month: 7, jie: false },
    { name: '立秋', deg: 135, month: 8, jie: true, branchIdx: 8 },
    { name: '處暑', deg: 150, month: 8, jie: false },
    { name: '白露', deg: 165, month: 9, jie: true, branchIdx: 9 },
    { name: '秋分', deg: 180, month: 9, jie: false },
    { name: '寒露', deg: 195, month: 10, jie: true, branchIdx: 10 },
    { name: '霜降', deg: 210, month: 10, jie: false },
    { name: '立冬', deg: 225, month: 11, jie: true, branchIdx: 11 },
    { name: '小雪', deg: 240, month: 11, jie: false },
    { name: '大雪', deg: 255, month: 12, jie: true, branchIdx: 0 },
    { name: '冬至', deg: 270, month: 12, jie: false }
  ];

  // Traditional lunar festivals (MM-DD)
  var LUNAR_FESTIVALS = {
    '1-1': '農曆新年', '1-15': '元宵節', '5-5': '端午節',
    '7-7': '七夕', '7-15': '盂蘭節', '8-15': '中秋節',
    '9-9': '重陽節', '12-8': '臘八節'
  };

  // Fixed Gregorian Hong Kong holidays / notable dates
  var SOLAR_FESTIVALS = {
    '1-1': '元旦', '5-1': '勞動節', '7-1': '特區成立日',
    '10-1': '國慶日', '12-25': '聖誕節', '12-26': '拆禮物日'
  };

  // ==================== LUNAR BITMASK HELPERS ====================
  function leapMonth(y) {
    return LUNAR_INFO[y - 1900] & 0xf;
  }

  function leapDays(y) {
    if (leapMonth(y)) {
      return (LUNAR_INFO[y - 1900] & 0x10000) ? 30 : 29;
    }
    return 0;
  }

  function monthDays(y, m) {
    return (LUNAR_INFO[y - 1900] & (0x10000 >> m)) ? 30 : 29;
  }

  function lunarYearDays(y) {
    var sum = 348;
    var info = LUNAR_INFO[y - 1900];
    for (var i = 0x8000; i > 0x8; i >>= 1) {
      sum += (info & i) ? 1 : 0;
    }
    return sum + leapDays(y);
  }

  function solarToLunar(y, m, d) {
    if (y < 1900 || y > 2100) {
      return { year: y, month: 1, day: 1, isLeap: false, monthText: '--', dayText: '--' };
    }
    var baseMs = Date.UTC(1900, 0, 31);
    var curMs = Date.UTC(y, m - 1, d);
    var offset = Math.round((curMs - baseMs) / 86400000);

    var lYear = 1900;
    var temp = 0;
    for (lYear = 1900; lYear < 2101 && offset > 0; lYear++) {
      temp = lunarYearDays(lYear);
      offset -= temp;
    }
    if (offset < 0) {
      offset += temp;
      lYear--;
    }

    var leap = leapMonth(lYear);
    var isLeap = false;
    var lMonth = 1;
    for (lMonth = 1; lMonth < 13 && offset > 0; lMonth++) {
      if (leap > 0 && lMonth === (leap + 1) && !isLeap) {
        lMonth--;
        isLeap = true;
        temp = leapDays(lYear);
      } else {
        temp = monthDays(lYear, lMonth);
      }
      if (isLeap && lMonth === (leap + 1)) isLeap = false;
      offset -= temp;
    }
    if (offset === 0 && leap > 0 && lMonth === leap + 1) {
      if (isLeap) {
        isLeap = false;
      } else {
        isLeap = true;
        lMonth--;
      }
    }
    if (offset < 0) {
      offset += temp;
      lMonth--;
    }

    var lDay = offset + 1;
    var mText = (isLeap ? '閏' : '') + LUNAR_MONTH_DISP[lMonth - 1];
    var dText = LUNAR_DAYS[lDay] || '';

    // Check New Year's Eve (除夕)
    var totalThisMonth = isLeap ? leapDays(lYear) : monthDays(lYear, lMonth);
    var festival = '';
    if (!isLeap && lMonth === 12 && lDay === totalThisMonth) {
      festival = '除夕';
    } else if (!isLeap && LUNAR_FESTIVALS[lMonth + '-' + lDay]) {
      festival = LUNAR_FESTIVALS[lMonth + '-' + lDay];
    }

    return {
      year: lYear,
      month: lMonth,
      day: lDay,
      isLeap: isLeap,
      monthText: mText,
      dayText: dText,
      shortMonth: (isLeap ? '閏' : '') + LUNAR_MONTHS[lMonth - 1] + '月',
      festival: festival
    };
  }

  // ==================== ASTRONOMICAL 24 SOLAR TERMS (HKT UTC+8) ====================
  // Apparent solar ecliptic longitude (Meeus low-precision, accurate to ~0.01 deg / ~1-2 min)
  function solarLongitudeDeg(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var L0 = (280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360;
    if (L0 < 0) L0 += 360;
    var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
          + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
          + 0.000289 * Math.sin(3 * M);
    var trueLong = L0 + C;
    var omega = (125.04 - 1934.136 * T) * Math.PI / 180;
    var apparent = trueLong - 0.00569 - 0.00478 * Math.sin(omega);
    apparent = apparent % 360;
    if (apparent < 0) apparent += 360;
    return apparent;
  }

  function utcMsToJD(ms) {
    return ms / 86400000.0 + 2440587.5;
  }

  function jdToUtcMs(jd) {
    return (jd - 2440587.5) * 86400000.0;
  }

  // Find exact UTC ms when apparent solar longitude equals targetDeg within given Gregorian year
  function findSolarTermUtcMs(year, monthGuess, targetDeg) {
    // Initial guess around 6th or 21st of monthGuess
    var dayGuess = (targetDeg % 30 === 15) ? 6 : 21;
    if (monthGuess === 3 && targetDeg === 0) dayGuess = 21;
    var jd = utcMsToJD(Date.UTC(year, monthGuess - 1, dayGuess, 0, 0, 0));

    // Newton-Raphson iterations (converges to < 1 second in 4 iterations)
    for (var i = 0; i < 6; i++) {
      var lon = solarLongitudeDeg(jd);
      var diff = targetDeg - lon;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      jd += diff * (365.2422 / 360.0);
      if (Math.abs(diff) < 0.00001) break;
    }
    return jdToUtcMs(jd);
  }

  var solarTermCache = {};

  function getYearSolarTerms(year) {
    if (solarTermCache[year]) return solarTermCache[year];
    var list = [];
    for (var i = 0; i < SOLAR_TERMS.length; i++) {
      var st = SOLAR_TERMS[i];
      var utcMs = findSolarTermUtcMs(year, st.month, st.deg);
      // Convert instant to Hong Kong Time (UTC+8) calendar date
      var hk = new Date(utcMs + 8 * 3600000);
      var y = hk.getUTCFullYear();
      var m = hk.getUTCMonth() + 1;
      var d = hk.getUTCDate();
      list.push({
        name: st.name,
        jie: st.jie,
        branchIdx: st.branchIdx,
        year: y,
        month: m,
        day: d,
        key: y + '-' + m + '-' + d,
        dayMs: Date.UTC(y, m - 1, d),
        utcMs: utcMs
      });
    }
    solarTermCache[year] = list;
    return list;
  }

  // ==================== GANZHI (天干地支) & FULL DAY INFO ====================
  function ganZhiFromIndex(idx) {
    var norm = ((idx % 60) + 60) % 60;
    return {
      index: norm,
      stemIdx: norm % 10,
      branchIdx: norm % 12,
      text: STEMS[norm % 10] + BRANCHES[norm % 12],
      nayin: NAYIN[Math.floor(norm / 2)]
    };
  }

  function getDayInfo(y, m, d) {
    var lunar = solarToLunar(y, m, d);
    var curDayMs = Date.UTC(y, m - 1, d);

    // 24 Solar Terms for year-1, year, year+1 to get exact term on day + next/prev term
    var termsPrev = getYearSolarTerms(y - 1);
    var termsCur = getYearSolarTerms(y);
    var termsNext = getYearSolarTerms(y + 1);

    var termToday = '';
    var prevTerm = null;
    var nextTerm = null;

    var combined = termsPrev.concat(termsCur, termsNext);
    for (var i = 0; i < combined.length; i++) {
      var t = combined[i];
      if (t.dayMs === curDayMs) {
        termToday = t.name;
        prevTerm = t;
      } else if (t.dayMs < curDayMs) {
        prevTerm = t;
      } else if (t.dayMs > curDayMs && !nextTerm) {
        nextTerm = t;
        break;
      }
    }

    // 1. Year Pillar (年柱) — switches at 立春 (index 2 in termsCur)
    var lichun = termsCur[2];
    var baziYear = curDayMs < lichun.dayMs ? (y - 1) : y;
    var yearGZ = ganZhiFromIndex(baziYear - 1984); // 1984 = 甲子 (0)
    var zodiac = ZODIAC[yearGZ.branchIdx];

    // 2. Month Pillar (月柱) — switches at the 12 Jie (節) terms
    var activeJie = null;
    for (var j = 0; j < combined.length; j++) {
      if (combined[j].jie && combined[j].dayMs <= curDayMs) {
        activeJie = combined[j];
      }
    }
    var mBranchIdx = activeJie ? activeJie.branchIdx : 2; // 2=寅
    // Five Tigers formula: 寅月 stem = ((yearStem % 5) * 2 + 2) % 10
    var yinStem = ((yearGZ.stemIdx % 5) * 2 + 2) % 10;
    var offsetFromYin = (mBranchIdx - 2 + 12) % 12;
    var mStemIdx = (yinStem + offsetFromYin) % 10;
    var monthGZText = STEMS[mStemIdx] + BRANCHES[mBranchIdx];

    // 3. Day Pillar (日柱) — Anchor: 2000-01-01 = 戊午 (index 54)
    var anchorMs = Date.UTC(2000, 0, 1);
    var diffDays = Math.round((curDayMs - anchorMs) / 86400000);
    var dayGZ = ganZhiFromIndex(54 + diffDays);

    var daysToNextTerm = nextTerm ? Math.round((nextTerm.dayMs - curDayMs) / 86400000) : 0;
    var daysSincePrevTerm = prevTerm ? Math.round((curDayMs - prevTerm.dayMs) / 86400000) : 0;
    var solarFest = SOLAR_FESTIVALS[m + '-' + d] || '';

    return {
      solarYear: y,
      solarMonth: m,
      solarDay: d,
      lunar: lunar,
      yearGZ: yearGZ.text,
      monthGZ: monthGZText,
      dayGZ: dayGZ.text,
      dayNayin: dayGZ.nayin,
      yearNayin: yearGZ.nayin,
      zodiac: zodiac,
      termToday: termToday,
      prevTerm: prevTerm,
      nextTerm: nextTerm,
      daysToNextTerm: daysToNextTerm,
      daysSincePrevTerm: daysSincePrevTerm,
      solarFestival: solarFest,
      lunarFestival: lunar.festival
    };
  }

  root.LunarCal = {
    getDayInfo: getDayInfo,
    getYearSolarTerms: getYearSolarTerms,
    solarToLunar: solarToLunar
  };
})(window);
