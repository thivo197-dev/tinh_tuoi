load('/Users/thivohuynh/.gemini/antigravity/scratch/tinh-thang-tuoi-be/age-calc.js');

var passed = 0;
var failed = 0;

function assertEqual(actual, expected, label) {
  if (actual === expected) {
    passed++;
  } else {
    failed++;
    print('FAIL: ' + label + ' | expected=' + JSON.stringify(expected) + ', actual=' + JSON.stringify(actual));
  }
}

function d(str) {
  return AgeCalc.parseFlexibleDate(str);
}

// 1. Core rule examples
(function testCoreExamples() {
  // 02.01.2026 -> 01.02.2026 => 0 tháng (chưa đến ngày 02)
  var r0 = AgeCalc.calculateChildAge(d('02.01.2026'), d('01.02.2026'));
  assertEqual(r0.valid, true, '02.01->01.02 valid');
  assertEqual(r0.months, 0, '02.01->01.02 = 0 months');
  assertEqual(r0.daysToNextMonth, 1, '02.01->01.02 daysToNextMonth=1');
  assertEqual(AgeCalc.formatDisplayDate(r0.nextMilestoneDate), '02/02/2026', '02.01->01.02 nextMilestone');

  // 02.01.2026 -> 02.02.2026 => 1 tháng
  var r1 = AgeCalc.calculateChildAge(d('02.01.2026'), d('02.02.2026'));
  assertEqual(r1.months, 1, '02.01->02.02 = 1 month');
  assertEqual(r1.remainingDays, 0, '02.01->02.02 remainingDays=0');
  assertEqual(r1.isExactMonthAnniversary, true, '02.01->02.02 exact anniversary');

  // 02.01.2026 -> 01.03.2026 => 1 tháng
  var r2 = AgeCalc.calculateChildAge(d('02.01.2026'), d('01.03.2026'));
  assertEqual(r2.months, 1, '02.01->01.03 = 1 month');
  assertEqual(r2.remainingDays, 27, '02.01->01.03 remainingDays=27');
  assertEqual(r2.daysToNextMonth, 1, '02.01->01.03 daysToNextMonth=1');

  // 02.01.2026 -> 02.03.2026 => 2 tháng
  var r3 = AgeCalc.calculateChildAge(d('02.01.2026'), d('02.03.2026'));
  assertEqual(r3.months, 2, '02.01->02.03 = 2 months');
  assertEqual(r3.remainingDays, 0, '02.01->02.03 remainingDays=0');

  // 02.01.2026 -> 01.01.2027 => 11 tháng
  var r4 = AgeCalc.calculateChildAge(d('02.01.2026'), d('01.01.2027'));
  assertEqual(r4.months, 11, '02.01.2026->01.01.2027 = 11 months');
  assertEqual(r4.years, 0, '02.01.2026->01.01.2027 = 0 years');

  // 02.01.2026 -> 02.01.2027 => 12 tháng (1 tuổi)
  var r5 = AgeCalc.calculateChildAge(d('02.01.2026'), d('02.01.2027'));
  assertEqual(r5.months, 12, '02.01.2026->02.01.2027 = 12 months');
  assertEqual(r5.years, 1, '02.01.2026->02.01.2027 = 1 year');
  assertEqual(r5.monthsAfterYears, 0, '02.01.2026->02.01.2027 = 0 extra months');
})();

// 2. Month-end and leap-year edge cases
(function testEdgeCases() {
  // Same day (newborn)
  var same = AgeCalc.calculateChildAge(d('15/06/2026'), d('15/06/2026'));
  assertEqual(same.months, 0, 'same day = 0 months');
  assertEqual(same.totalDays, 0, 'same day totalDays = 0');
  assertEqual(same.isBirthDay, true, 'same day isBirthDay');

  // Born 31/01/2026 -> 28/02/2026 = 0 months, 01/03/2026 = 1 month, 31/03/2026 = 2 months
  var e1 = AgeCalc.calculateChildAge(d('31/01/2026'), d('28/02/2026'));
  assertEqual(e1.months, 0, '31/01->28/02 = 0 months');
  assertEqual(AgeCalc.formatDisplayDate(e1.nextMilestoneDate), '01/03/2026', '31/01 next milestone is 01/03');

  var e2 = AgeCalc.calculateChildAge(d('31/01/2026'), d('01/03/2026'));
  assertEqual(e2.months, 1, '31/01->01/03 = 1 month');
  assertEqual(e2.remainingDays, 0, '31/01->01/03 remainingDays=0');
  assertEqual(AgeCalc.formatDisplayDate(e2.nextMilestoneDate), '31/03/2026', '31/01->01/03 next milestone 31/03');

  var e3 = AgeCalc.calculateChildAge(d('31/01/2026'), d('31/03/2026'));
  assertEqual(e3.months, 2, '31/01->31/03 = 2 months');

  // Leap year baby: 29/02/2024
  var l1 = AgeCalc.calculateChildAge(d('29/02/2024'), d('28/02/2025'));
  assertEqual(l1.months, 11, '29/02/2024->28/02/2025 = 11 months');
  var l2 = AgeCalc.calculateChildAge(d('29/02/2024'), d('01/03/2025'));
  assertEqual(l2.months, 12, '29/02/2024->01/03/2025 = 12 months');
  var l3 = AgeCalc.calculateChildAge(d('29/02/2024'), d('29/02/2028'));
  assertEqual(l3.months, 48, '29/02/2024->29/02/2028 = 48 months');

  // Reverse dates error
  var rev = AgeCalc.calculateChildAge(d('10/05/2026'), d('09/05/2026'));
  assertEqual(rev.valid, false, 'birth after target invalid');
  assertEqual(rev.errorCode, 'BIRTH_AFTER_TARGET', 'error code BIRTH_AFTER_TARGET');

  // Invalid date parsing
  assertEqual(AgeCalc.parseFlexibleDate('31/02/2026'), null, '31/02/2026 invalid');
  assertEqual(AgeCalc.parseFlexibleDate('29/02/2026'), null, '29/02/2026 invalid');
  assertEqual(AgeCalc.parseFlexibleDate('29/02/2024') !== null, true, '29/02/2024 valid');
  assertEqual(AgeCalc.parseFlexibleDate('2026-01-02').day, 2, 'ISO parse works');
})();

// 3. Exhaustive daily invariant test across 5 years for tricky birthdates
(function testInvariants() {
  var trickyBirths = ['01/01/2024', '02/01/2026', '28/02/2024', '29/02/2024', '30/01/2024', '31/01/2024', '31/12/2023'];
  for (var i = 0; i < trickyBirths.length; i++) {
    var birth = d(trickyBirths[i]);
    var startMs = Date.UTC(birth.year, birth.month - 1, birth.day);
    var prevMonths = -1;
    for (var dayOffset = 0; dayOffset <= 1850; dayOffset++) {
      var cur = new Date(startMs + dayOffset * 86400000);
      var target = { year: cur.getUTCFullYear(), month: cur.getUTCMonth() + 1, day: cur.getUTCDate() };
      var res = AgeCalc.calculateChildAge(birth, target);
      if (!res.valid) {
        failed++;
        print('FAIL invariant valid: ' + trickyBirths[i] + ' +' + dayOffset);
        break;
      }
      if (res.months < prevMonths || (prevMonths >= 0 && res.months - prevMonths > 1)) {
        failed++;
        print('FAIL monotonic: ' + trickyBirths[i] + ' +' + dayOffset + ' prev=' + prevMonths + ' cur=' + res.months);
        break;
      }
      if (res.months > prevMonths && prevMonths >= 0 && res.remainingDays !== 0) {
        failed++;
        print('FAIL rollover remainingDays!=0: ' + trickyBirths[i] + ' +' + dayOffset + ' rem=' + res.remainingDays);
        break;
      }
      if (res.daysToNextMonth < 1) {
        failed++;
        print('FAIL daysToNextMonth<1: ' + trickyBirths[i] + ' +' + dayOffset);
        break;
      }
      prevMonths = res.months;
    }
    passed++;
  }
})();

print('Tests completed: ' + passed + ' passed, ' + failed + ' failed.');
if (failed > 0) {
  throw new Error('Test failures detected');
}
