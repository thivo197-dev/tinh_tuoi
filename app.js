(function () {
  'use strict';

  var Calc = window.AgeCalc;
  if (!Calc) return;

  var STORAGE_KEY = 'tinh_thang_tuoi_saved_v1';

  // DOM elements
  var form = document.getElementById('ageForm');
  var targetText = document.getElementById('targetDateText');
  var targetPicker = document.getElementById('targetDatePicker');
  var targetWrap = document.getElementById('targetDateWrap');
  var targetError = document.getElementById('targetDateError');
  var setTodayBtn = document.getElementById('setTodayBtn');

  var birthText = document.getElementById('birthDateText');
  var birthPicker = document.getElementById('birthDatePicker');
  var birthWrap = document.getElementById('birthDateWrap');
  var birthError = document.getElementById('birthDateError');
  var clearBirthBtn = document.getElementById('clearBirthBtn');

  var resultSection = document.getElementById('resultSection');
  var resultEmpty = document.getElementById('resultEmpty');
  var resultError = document.getElementById('resultError');
  var resultErrorText = document.getElementById('resultErrorText');
  var resultContent = document.getElementById('resultContent');

  var resultDateRange = document.getElementById('resultDateRange');
  var heroMonths = document.getElementById('heroMonths');
  var heroBadges = document.getElementById('heroBadges');
  var statExact = document.getElementById('statExact');
  var statTotalDays = document.getElementById('statTotalDays');
  var statWeeks = document.getElementById('statWeeks');
  var progressLabel = document.getElementById('progressLabel');
  var progressCountdown = document.getElementById('progressCountdown');
  var progressBar = document.getElementById('progressBar');
  var progressFill = document.getElementById('progressFill');
  var nextMilestoneNote = document.getElementById('nextMilestoneNote');

  var toggleSaveFormBtn = document.getElementById('toggleSaveFormBtn');
  var saveInlineForm = document.getElementById('saveInlineForm');
  var babyNameInput = document.getElementById('babyNameInput');
  var confirmSaveBtn = document.getElementById('confirmSaveBtn');
  var cancelSaveBtn = document.getElementById('cancelSaveBtn');

  var savedSection = document.getElementById('savedSection');
  var savedList = document.getElementById('savedList');
  var clearSavedBtn = document.getElementById('clearSavedBtn');

  var offlineBadge = document.getElementById('offlineBadge');
  var offlineBadgeText = document.getElementById('offlineBadgeText');
  var installBanner = document.getElementById('installBanner');
  var installBtn = document.getElementById('installBtn');

  var currentValidResult = null;
  var deferredInstallPrompt = null;

  function formatDigitsToVnDate(rawValue) {
    // If pasted an ISO date like 2026-01-02, convert cleanly
    var parsedIso = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(rawValue);
    if (parsedIso) {
      var p = Calc.parseFlexibleDate(rawValue);
      if (p) return Calc.formatDisplayDate(p);
    }

    // If pasted d/m/yyyy or d.m.yyyy with single-digit day/month
    var parsedSep = /^\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\s*$/.exec(rawValue);
    if (parsedSep) {
      var p2 = Calc.parseFlexibleDate(rawValue);
      if (p2) return Calc.formatDisplayDate(p2);
    }

    var digits = rawValue.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return digits.slice(0, 2) + '/' + digits.slice(2);
    return digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
  }

  function setFieldError(wrapEl, errEl, message) {
    if (message) {
      wrapEl.classList.add('is-invalid');
      errEl.textContent = message;
      errEl.hidden = false;
    } else {
      wrapEl.classList.remove('is-invalid');
      errEl.textContent = '';
      errEl.hidden = true;
    }
  }

  function syncInputField(textEl, pickerEl, parts) {
    if (parts) {
      textEl.value = Calc.formatDisplayDate(parts);
      pickerEl.value = Calc.formatIsoDate(parts);
    } else {
      textEl.value = '';
      pickerEl.value = '';
    }
  }

  function updateTodayButtonState() {
    var today = Calc.getTodayParts();
    var targetParts = Calc.parseFlexibleDate(targetText.value);
    var isToday =
      targetParts &&
      targetParts.year === today.year &&
      targetParts.month === today.month &&
      targetParts.day === today.day;
    setTodayBtn.classList.toggle('is-active', Boolean(isToday));
  }

  function updateClearBirthVisibility() {
    clearBirthBtn.hidden = birthText.value.trim().length === 0;
  }

  function bindDualDateInput(textEl, pickerEl, wrapEl, errEl, label) {
    textEl.addEventListener('input', function (e) {
      var prevVal = textEl.value;
      var cursorPos = textEl.selectionStart || 0;
      var digitsBeforeCursor = prevVal.slice(0, cursorPos).replace(/\D/g, '').length;

      var formatted = formatDigitsToVnDate(prevVal);
      if (formatted !== prevVal) {
        textEl.value = formatted;
        // Restore caret position right after the same count of digits
        var newPos = 0;
        var seenDigits = 0;
        while (newPos < formatted.length && seenDigits < digitsBeforeCursor) {
          if (/\d/.test(formatted[newPos])) seenDigits++;
          newPos++;
        }
        // Skip over trailing slash when typing forward (not deleting)
        if (e.inputType !== 'deleteContentBackward' && formatted[newPos] === '/') {
          newPos++;
        }
        try {
          textEl.setSelectionRange(newPos, newPos);
        } catch (_) {}
      }

      var parts = Calc.parseFlexibleDate(textEl.value);
      if (parts) {
        pickerEl.value = Calc.formatIsoDate(parts);
        setFieldError(wrapEl, errEl, '');
      } else {
        pickerEl.value = '';
        if (textEl.value.length === 10) {
          setFieldError(wrapEl, errEl, label + ' không tồn tại trên lịch, vui lòng kiểm tra lại.');
        } else {
          setFieldError(wrapEl, errEl, '');
        }
      }

      updateTodayButtonState();
      updateClearBirthVisibility();
      evaluateAndRender(false);
    });

    textEl.addEventListener('blur', function () {
      var val = textEl.value.trim();
      if (!val) {
        setFieldError(wrapEl, errEl, '');
        return;
      }
      var parts = Calc.parseFlexibleDate(val);
      if (parts) {
        textEl.value = Calc.formatDisplayDate(parts);
        pickerEl.value = Calc.formatIsoDate(parts);
        setFieldError(wrapEl, errEl, '');
      } else {
        setFieldError(wrapEl, errEl, label + ' chưa đúng định dạng dd/mm/yyyy hoặc không hợp lệ.');
      }
      evaluateAndRender(false);
    });

    pickerEl.addEventListener('change', function () {
      if (!pickerEl.value) return;
      var parts = Calc.parseFlexibleDate(pickerEl.value);
      if (parts) {
        textEl.value = Calc.formatDisplayDate(parts);
        setFieldError(wrapEl, errEl, '');
        updateTodayButtonState();
        updateClearBirthVisibility();
        evaluateAndRender(false);
      }
    });
  }

  function showEmptyResult() {
    currentValidResult = null;
    resultSection.classList.remove('has-result');
    resultEmpty.hidden = false;
    resultError.hidden = true;
    resultContent.hidden = true;
    closeSaveForm();
  }

  function showErrorResult(message) {
    currentValidResult = null;
    resultSection.classList.remove('has-result');
    resultEmpty.hidden = true;
    resultError.hidden = false;
    resultContent.hidden = true;
    resultErrorText.textContent = message;
    closeSaveForm();
  }

  function renderValidResult(res) {
    currentValidResult = res;
    resultSection.classList.add('has-result');
    resultEmpty.hidden = true;
    resultError.hidden = true;
    resultContent.hidden = false;

    resultDateRange.textContent =
      Calc.formatDisplayDate(res.birth) + ' → ' + Calc.formatDisplayDate(res.target);

    heroMonths.textContent = String(res.months);

    // Build badges
    heroBadges.innerHTML = '';
    if (res.years >= 1) {
      var yearBadge = document.createElement('span');
      yearBadge.className = 'badge-pill badge-pill--teal';
      if (res.monthsAfterYears === 0) {
        yearBadge.textContent = 'Tròn ' + res.years + ' tuổi';
      } else {
        yearBadge.textContent = res.years + ' tuổi ' + res.monthsAfterYears + ' tháng';
      }
      heroBadges.appendChild(yearBadge);
    }

    if (res.isBirthDay) {
      var bdayBadge = document.createElement('span');
      bdayBadge.className = 'badge-pill badge-pill--amber';
      bdayBadge.textContent = 'Chào đón ngày bé chào đời!';
      heroBadges.appendChild(bdayBadge);
    } else if (res.isExactMonthAnniversary) {
      var annivBadge = document.createElement('span');
      annivBadge.className = 'badge-pill badge-pill--amber';
      annivBadge.textContent = 'Tròn đúng ' + res.months + ' tháng tuổi!';
      heroBadges.appendChild(annivBadge);
    }

    // 3-box stats
    statExact.textContent = res.months + ' tháng ' + res.remainingDays + ' ngày';
    statTotalDays.textContent = res.totalDays.toLocaleString('vi-VN') + ' ngày';
    if (res.weeksRemainingDays > 0) {
      statWeeks.textContent = res.totalWeeks + ' tuần ' + res.weeksRemainingDays + ' ngày';
    } else {
      statWeeks.textContent = res.totalWeeks + ' tuần';
    }

    // Progress to next full month
    var nextMonthNum = res.months + 1;
    progressLabel.textContent = 'Tiến độ tròn ' + nextMonthNum + ' tháng';
    progressCountdown.textContent = 'Còn ' + res.daysToNextMonth + ' ngày nữa';
    progressBar.setAttribute('aria-valuenow', String(res.progressPercent));
    progressFill.style.width = res.progressPercent + '%';
    nextMilestoneNote.textContent =
      'Mốc tròn ' + nextMonthNum + ' tháng tuổi: ngày ' + Calc.formatDisplayDate(res.nextMilestoneDate);
  }

  function evaluateAndRender(strictValidation) {
    var targetVal = targetText.value.trim();
    var birthVal = birthText.value.trim();

    var targetParts = Calc.parseFlexibleDate(targetVal);
    var birthParts = Calc.parseFlexibleDate(birthVal);

    if (strictValidation) {
      if (!targetParts) {
        setFieldError(
          targetWrap,
          targetError,
          targetVal ? 'Ngày tính tuổi không hợp lệ (dd/mm/yyyy).' : 'Vui lòng nhập ngày tính tuổi.'
        );
      }
      if (!birthParts) {
        setFieldError(
          birthWrap,
          birthError,
          birthVal ? 'Ngày sinh không hợp lệ (dd/mm/yyyy).' : 'Vui lòng nhập ngày sinh của bé.'
        );
      }
    }

    // Keep saved list ages updated whenever target date changes
    renderSavedList(targetParts || Calc.getTodayParts());

    if (!birthVal) {
      showEmptyResult();
      return false;
    }

    if (!targetParts || !birthParts) {
      if (strictValidation || (birthVal.length === 10 && !birthParts) || (targetVal.length === 10 && !targetParts)) {
        showErrorResult('Vui lòng nhập đúng ngày hợp lệ theo định dạng dd/mm/yyyy.');
      } else {
        showEmptyResult();
      }
      return false;
    }

    var res = Calc.calculateChildAge(birthParts, targetParts);
    if (!res.valid) {
      showErrorResult(res.error);
      return false;
    }

    renderValidResult(res);
    return true;
  }

  // Saved babies (localStorage)
  function loadSavedBabies() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function persistSavedBabies(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function renderSavedList(referenceTargetParts) {
    var items = loadSavedBabies();
    if (!items.length) {
      savedSection.hidden = true;
      savedList.innerHTML = '';
      return;
    }

    savedSection.hidden = false;
    savedList.innerHTML = '';

    items.forEach(function (item) {
      var birthParts = Calc.parseFlexibleDate(item.birthIso);
      if (!birthParts) return;

      var calc = Calc.calculateChildAge(birthParts, referenceTargetParts);
      var ageText = calc.valid ? calc.months + ' tháng' : 'Chưa sinh';

      var li = document.createElement('li');
      li.className = 'saved-item';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'saved-item-btn';
      btn.addEventListener('click', function () {
        syncInputField(birthText, birthPicker, birthParts);
        setFieldError(birthWrap, birthError, '');
        updateClearBirthVisibility();
        evaluateAndRender(true);
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });

      var meta = document.createElement('span');
      meta.className = 'saved-item-meta';

      var nameEl = document.createElement('span');
      nameEl.className = 'saved-item-name';
      nameEl.textContent = item.name;

      var dobEl = document.createElement('span');
      dobEl.className = 'saved-item-dob';
      dobEl.textContent = 'Sinh ' + Calc.formatDisplayDate(birthParts);

      meta.appendChild(nameEl);
      meta.appendChild(dobEl);

      var ageBadge = document.createElement('span');
      ageBadge.className = 'saved-item-age';
      ageBadge.textContent = ageText;

      btn.appendChild(meta);
      btn.appendChild(ageBadge);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'saved-item-del';
      delBtn.setAttribute('aria-label', 'Xoá ' + item.name);
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', function () {
        var next = loadSavedBabies().filter(function (x) {
          return x.id !== item.id;
        });
        persistSavedBabies(next);
        renderSavedList(Calc.parseFlexibleDate(targetText.value) || Calc.getTodayParts());
      });

      li.appendChild(btn);
      li.appendChild(delBtn);
      savedList.appendChild(li);
    });
  }

  function closeSaveForm() {
    saveInlineForm.hidden = true;
    toggleSaveFormBtn.hidden = false;
    babyNameInput.value = '';
  }

  function saveCurrentBaby() {
    if (!currentValidResult) return;
    var birthIso = Calc.formatIsoDate(currentValidResult.birth);
    var customName = babyNameInput.value.trim();
    var finalName = customName || 'Bé sinh ' + Calc.formatDisplayDate(currentValidResult.birth);

    var items = loadSavedBabies();
    // Update existing entry with same birthdate or prepend new
    var existingIdx = items.findIndex(function (x) {
      return x.birthIso === birthIso && x.name.toLowerCase() === finalName.toLowerCase();
    });

    var entry = {
      id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 6),
      name: finalName,
      birthIso: birthIso
    };

    if (existingIdx >= 0) {
      items.splice(existingIdx, 1);
    }
    items.unshift(entry);
    if (items.length > 20) items = items.slice(0, 20);

    persistSavedBabies(items);
    closeSaveForm();
    renderSavedList(Calc.parseFlexibleDate(targetText.value) || Calc.getTodayParts());
  }

  // Offline status & Service Worker
  function updateNetworkStatus() {
    var online = navigator.onLine !== false;
    offlineBadge.classList.toggle('is-offline', !online);
    if (!online) {
      offlineBadgeText.textContent = 'Đang dùng Offline';
    } else {
      offlineBadgeText.textContent = 'Sẵn sàng Offline';
    }
  }

  function registerOfflineSupport() {
    updateNetworkStatus();
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);

    var canUseSW =
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1');

    if (canUseSW) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }

    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferredInstallPrompt = event;
      installBanner.hidden = false;
    });

    window.addEventListener('appinstalled', function () {
      deferredInstallPrompt = null;
      installBanner.hidden = true;
    });

    installBtn.addEventListener('click', function () {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.finally(function () {
        deferredInstallPrompt = null;
        installBanner.hidden = true;
      });
    });
  }

  // Event wiring
  bindDualDateInput(targetText, targetPicker, targetWrap, targetError, 'Ngày tính tuổi');
  bindDualDateInput(birthText, birthPicker, birthWrap, birthError, 'Ngày sinh');

  setTodayBtn.addEventListener('click', function () {
    syncInputField(targetText, targetPicker, Calc.getTodayParts());
    setFieldError(targetWrap, targetError, '');
    updateTodayButtonState();
    evaluateAndRender(false);
  });

  clearBirthBtn.addEventListener('click', function () {
    syncInputField(birthText, birthPicker, null);
    setFieldError(birthWrap, birthError, '');
    updateClearBirthVisibility();
    showEmptyResult();
    birthText.focus();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = evaluateAndRender(true);
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    if (ok) {
      resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  // Quick example buttons
  document.querySelectorAll('.example-chip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var b = Calc.parseFlexibleDate(btn.getAttribute('data-birth'));
      var t = Calc.parseFlexibleDate(btn.getAttribute('data-target'));
      if (t) syncInputField(targetText, targetPicker, t);
      if (b) syncInputField(birthText, birthPicker, b);
      setFieldError(targetWrap, targetError, '');
      setFieldError(birthWrap, birthError, '');
      updateTodayButtonState();
      updateClearBirthVisibility();
      evaluateAndRender(true);
    });
  });

  toggleSaveFormBtn.addEventListener('click', function () {
    toggleSaveFormBtn.hidden = true;
    saveInlineForm.hidden = false;
    babyNameInput.focus();
  });

  cancelSaveBtn.addEventListener('click', closeSaveForm);
  confirmSaveBtn.addEventListener('click', saveCurrentBaby);
  babyNameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveCurrentBaby();
    }
  });

  clearSavedBtn.addEventListener('click', function () {
    persistSavedBabies([]);
    renderSavedList(Calc.parseFlexibleDate(targetText.value) || Calc.getTodayParts());
  });

  // Init default target date = today
  syncInputField(targetText, targetPicker, Calc.getTodayParts());
  updateTodayButtonState();
  updateClearBirthVisibility();
  renderSavedList(Calc.getTodayParts());
  registerOfflineSupport();
})();
