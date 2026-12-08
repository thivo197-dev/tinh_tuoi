(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AgeCalc = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MS_PER_DAY = 86400000;

  function pad2(num) {
    return num < 10 ? '0' + num : String(num);
  }

  function pad4(num) {
    var s = String(num);
    while (s.length < 4) s = '0' + s;
    return s;
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInMonth(year, month) {
    if (month < 1 || month > 12) return 0;
    if (month === 2) return isLeapYear(year) ? 29 : 28;
    if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
    return 31;
  }

  function isValidDateParts(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return false;
    }
    if (year < 1900 || year > 2200) return false;
    if (month < 1 || month > 12) return false;
    var maxDay = daysInMonth(year, month);
    return day >= 1 && day <= maxDay;
  }

  function toUtcMs(parts) {
    return Date.UTC(parts.year, parts.month - 1, parts.day);
  }

  function diffDays(fromParts, toParts) {
    return Math.round((toUtcMs(toParts) - toUtcMs(fromParts)) / MS_PER_DAY);
  }

  function getTodayParts(now) {
    var d = now instanceof Date ? now : new Date();
    return {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate()
    };
  }

  function formatDisplayDate(parts) {
    if (!parts) return '';
    return pad2(parts.day) + '/' + pad2(parts.month) + '/' + pad4(parts.year);
  }

  function formatIsoDate(parts) {
    if (!parts) return '';
    return pad4(parts.year) + '-' + pad2(parts.month) + '-' + pad2(parts.day);
  }

  /**
   * Parses dd/mm/yyyy, dd.mm.yyyy, dd-mm-yyyy, or yyyy-mm-dd.
   * Returns { year, month, day } or null if incomplete/invalid.
   */
  function parseFlexibleDate(input) {
    if (!input || typeof input !== 'string') return null;
    var trimmed = input.trim();
    if (!trimmed) return null;

    var isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
    if (isoMatch) {
      var iy = Number(isoMatch[1]);
      var im = Number(isoMatch[2]);
      var id = Number(isoMatch[3]);
      return isValidDateParts(iy, im, id) ? { year: iy, month: im, day: id } : null;
    }

    var vnMatch = /^(\d{1,2})[\/.\-\s](\d{1,2})[\/.\-\s](\d{4})$/.exec(trimmed);
    if (vnMatch) {
      var d = Number(vnMatch[1]);
      var m = Number(vnMatch[2]);
      var y = Number(vnMatch[3]);
      return isValidDateParts(y, m, d) ? { year: y, month: m, day: d } : null;
    }

    return null;
  }

  /**
   * Returns the exact first calendar date on which a child born on `birth`
   * reaches `months` full calendar months under the rule:
   *   months = (tY - bY) * 12 + (tM - bM) - (tD < bD ? 1 : 0)
   *
   * Example:
   * - birth = 02/01/2026, months = 1 -> 02/02/2026
   * - birth = 02/01/2026, months = 2 -> 02/03/2026
   * - birth = 31/01/2026, months = 1 -> 01/03/2026 (since Feb 2026 has 28 days < 31)
   * - birth = 29/02/2024, months = 12 -> 01/03/2025 (since Feb 2025 has 28 days < 29)
   */
  function getMilestoneDate(birth, months) {
    if (months <= 0) {
      return { year: birth.year, month: birth.month, day: birth.day };
    }
    var totalZeroBasedMonths = (birth.month - 1) + months;
    var targetYear = birth.year + Math.floor(totalZeroBasedMonths / 12);
    var targetMonth = (totalZeroBasedMonths % 12) + 1;
    var maxDay = daysInMonth(targetYear, targetMonth);

    if (birth.day <= maxDay) {
      return { year: targetYear, month: targetMonth, day: birth.day };
    }

    // Birth day does not exist in targetMonth (e.g., 31st in Feb/Apr):
    // On the last day of targetMonth, tD < bD so it is still (months - 1).
    // On day 1 of the following month, (monthDiff = months + 1) - 1 = months.
    var nextYear = targetMonth === 12 ? targetYear + 1 : targetYear;
    var nextMonth = targetMonth === 12 ? 1 : targetMonth + 1;
    return { year: nextYear, month: nextMonth, day: 1 };
  }

  /**
   * Calculates full calendar months of age from `birth` to `target`.
   * Rule: Only counts a full month when `target` reaches the birth day of the
   * subsequent month(s) or year(s); incomplete months are not counted.
   */
  function calculateChildAge(birth, target) {
    if (!birth || !isValidDateParts(birth.year, birth.month, birth.day)) {
      return { valid: false, errorCode: 'INVALID_BIRTH', error: 'Ngày sinh không hợp lệ.' };
    }
    if (!target || !isValidDateParts(target.year, target.month, target.day)) {
      return { valid: false, errorCode: 'INVALID_TARGET', error: 'Ngày tính tuổi không hợp lệ.' };
    }

    var totalDays = diffDays(birth, target);
    if (totalDays < 0) {
      return {
        valid: false,
        errorCode: 'BIRTH_AFTER_TARGET',
        error: 'Ngày sinh không thể sau ngày tính tuổi.'
      };
    }

    var months = (target.year - birth.year) * 12 + (target.month - birth.month);
    if (target.day < birth.day) {
      months -= 1;
    }
    if (months < 0) months = 0;

    var currentMilestoneDate = getMilestoneDate(birth, months);
    var nextMilestoneDate = getMilestoneDate(birth, months + 1);

    var remainingDays = diffDays(currentMilestoneDate, target);
    var daysToNextMonth = diffDays(target, nextMilestoneDate);
    var cycleTotalDays = diffDays(currentMilestoneDate, nextMilestoneDate);

    // Safety guard for rare consecutive rollover edge cases
    if (remainingDays < 0) remainingDays = 0;
    if (daysToNextMonth < 0) daysToNextMonth = 0;

    var progressPercent = cycleTotalDays > 0
      ? Math.min(100, Math.max(0, Math.round((remainingDays / cycleTotalDays) * 100)))
      : 0;

    var years = Math.floor(months / 12);
    var monthsAfterYears = months % 12;
    var totalWeeks = Math.floor(totalDays / 7);
    var weeksRemainingDays = totalDays % 7;

    return {
      valid: true,
      birth: { year: birth.year, month: birth.month, day: birth.day },
      target: { year: target.year, month: target.month, day: target.day },
      months: months,
      years: years,
      monthsAfterYears: monthsAfterYears,
      remainingDays: remainingDays,
      totalDays: totalDays,
      totalWeeks: totalWeeks,
      weeksRemainingDays: weeksRemainingDays,
      currentMilestoneDate: currentMilestoneDate,
      nextMilestoneDate: nextMilestoneDate,
      daysToNextMonth: daysToNextMonth,
      cycleTotalDays: cycleTotalDays,
      progressPercent: progressPercent,
      isBirthDay: totalDays === 0,
      isExactMonthAnniversary: remainingDays === 0 && months > 0
    };
  }

  return {
    isLeapYear: isLeapYear,
    daysInMonth: daysInMonth,
    isValidDateParts: isValidDateParts,
    diffDays: diffDays,
    getTodayParts: getTodayParts,
    formatDisplayDate: formatDisplayDate,
    formatIsoDate: formatIsoDate,
    parseFlexibleDate: parseFlexibleDate,
    getMilestoneDate: getMilestoneDate,
    calculateChildAge: calculateChildAge
  };
});
