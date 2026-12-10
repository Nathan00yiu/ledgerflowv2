import { CATEGORIES, CURRENCIES, SAMPLE_MONTHLY_LEDGER } from '../config/constants.js';
import { FinanceEngine } from '../services/financeEngine.js';
import { StorageService } from '../services/storageService.js';

const RANGE_LABELS = {
  this_week: 'This Week',
  this_month: 'This Month',
  last_3_months: 'Last 3 Months',
  last_6_months: 'Last 6 Months',
  last_year: 'Last Year',
  total: 'Total',
  custom: 'Custom Range',
};

export class UIController {
  constructor(dom, chartManager) {
    this.dom = dom;
    this.chartManager = chartManager;
    this.monthlyLedger = StorageService.getMonthlyLedger();
    this.settings = StorageService.getSettings();
    this.currentMonth = FinanceEngine.getCurrentMonthKey();
    this.activeView = 'main';
    this.returnTargetView = 'main';
    this.pendingImportLedger = null;
    this.toastTimer = null;

    this.analysisRange = 'this_month';
    const todayStr = FinanceEngine.toISODateLocal();
    this.customStart = `${this.currentMonth}-01`;
    this.customEnd = todayStr;

    this.filters = { search: '', type: 'all', category: 'all', month: 'all' };
  }

  init() {
    this.#applyTheme(this.settings.theme);
    this.dom.currencySelect.value = this.settings.currency;
    this.dom.currentMonthLabel.textContent = `Current: ${this.currentMonth}`;
    const now = new Date();
    this.dom.txDate.value = FinanceEngine.toISODateLocal(now);
    this.dom.txTime.value = FinanceEngine.toISOTimeLocal(now);

    this.dom.analysisRangeSelect.value = this.analysisRange;
    this.dom.customStartDate.value = this.customStart;
    this.dom.customEndDate.value = this.customEnd;

    this.#populateCategorySelect('expense', this.settings.lastCategory?.expense);
    this.#populateFilterCategories();
    this.#bindEvents();
    this.#switchView('main');
    this.refresh();
  }

  refresh() {
    const allTx = StorageService.flattenTransactions(this.monthlyLedger);
    const { items: rangedTx, swappedCustomDates } = FinanceEngine.filterByRange(
      allTx,
      this.analysisRange,
      this.customStart,
      this.customEnd
    );

const summary = FinanceEngine.calculateSummary(rangedTx);
    const trend = FinanceEngine.getTrendSeries(
      rangedTx,
      this.analysisRange,
      this.customStart,
      this.customEnd
    );
    const breakdown = FinanceEngine.getExpenseByCategory(rangedTx);

    const label = RANGE_LABELS[this.analysisRange] || 'This Month';
    this.dom.rangeBadge.textContent = label;
    this.dom.trendScopeBadge.textContent =
      trend.mode === 'daily' ? 'Daily Trajectory' : 'Monthly Comparison';
      this.analysisRange === 'this_week' ? 'Daily Cashflow' : 'Monthly Cashflow';

    if (swappedCustomDates) {
      this.dom.rangeNotice.textContent = 'Start & end dates were auto-ordered.';
      this.dom.rangeNotice.classList.remove('hidden');
    } else {
      this.dom.rangeNotice.classList.add('hidden');
    }

    this.#renderKPIs(summary, label);
    this.dom.mainEmptyActions.classList.toggle('hidden', rangedTx.length > 0);

    if (this.activeView === 'main') {
      this.chartManager.render(trend, breakdown, this.settings.theme === 'dark');
    }

    if (this.activeView === 'record') {
      this.#renderRecordView(allTx);
    }
  }

  #switchView(viewName) {
    this.activeView = viewName;
    Object.entries(this.dom.views).forEach(([key, el]) => {
      el.classList.toggle('hidden', key !== viewName);
    });

    if (viewName !== 'settings') {
      this.dom.confirmResetBar.classList.add('hidden');
    }

    if (viewName === 'main' || viewName === 'record') {
      this.refresh();
    }
  }

  #bindEvents() {
    this.dom.openTransactionBtn.addEventListener('click', () => {
      this.returnTargetView = this.activeView === 'record' ? 'record' : 'main';
      this.#resetForm();
      this.#switchView('transaction');
    });

    this.dom.openRecordBtn.addEventListener('click', () => {
      this.#switchView('record');
    });

    this.dom.amountKeypad.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-key]');
      if (!btn) return;
      this.#handleKeypadInput(btn.dataset.key);
    });

    this.dom.openSettingsBtn.addEventListener('click', () => {
      this.#switchView('settings');
    });

    this.dom.returnFromTxBtn.addEventListener('click', () => {
      this.#resetForm();
      this.#switchView(this.returnTargetView);
    });

    this.dom.returnFromRecordBtn.addEventListener('click', () => {
      this.#switchView('main');
    });

    this.dom.returnFromSettingsBtn.addEventListener('click', () => {
      this.#switchView('main');
    });

    this.dom.emptyAddBtn.addEventListener('click', () => {
      this.returnTargetView = 'main';
      this.#resetForm();
      this.#switchView('transaction');
    });

    this.dom.recordEmptyAddBtn.addEventListener('click', () => {
      this.returnTargetView = 'record';
      this.#resetForm();
      this.#switchView('transaction');
    });

    this.dom.emptySampleBtn.addEventListener('click', () => {
      this.#loadSampleData();
    });

    this.dom.analysisRangeSelect.addEventListener('change', (e) => {
      this.analysisRange = e.target.value;
      this.dom.customRangeInputs.classList.toggle('hidden', this.analysisRange !== 'custom');
      this.refresh();
    });

    this.dom.customStartDate.addEventListener('change', (e) => {
      this.customStart = e.target.value;
      if (this.analysisRange === 'custom') this.refresh();
    });

    this.dom.customEndDate.addEventListener('change', (e) => {
      this.customEnd = e.target.value;
      if (this.analysisRange === 'custom') this.refresh();
    });

    document.querySelectorAll('input[name="txType"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        const type = e.target.value;
        this.#populateCategorySelect(type, this.settings.lastCategory?.[type]);
      });
    });

    this.dom.txCategory.addEventListener('change', (e) => {
      const currentType = this.dom.typeIncome.checked ? 'income' : 'expense';
      this.settings.lastCategory = {
        ...this.settings.lastCategory,
        [currentType]: e.target.value,
      };
      StorageService.saveSettings(this.settings);
    });

    this.dom.transactionForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.#handleFormSubmit();
    });

    this.dom.recordBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id, month } = btn.dataset;
      if (action === 'edit') this.#startEdit(id, month);
      if (action === 'delete') this.#deleteTransaction(id, month);
    });

    this.dom.searchInput.addEventListener('input', (e) => {
      this.filters.search = e.target.value;
      this.refresh();
    });
    this.dom.recordMonthSelect.addEventListener('change', (e) => {
      this.filters.month = e.target.value;
      this.refresh();
    });
    this.dom.filterType.addEventListener('change', (e) => {
      this.filters.type = e.target.value;
      this.refresh();
    });
    this.dom.filterCategory.addEventListener('change', (e) => {
      this.filters.category = e.target.value;
      this.refresh();
    });

    this.dom.currencySelect.addEventListener('change', (e) => {
      this.settings.currency = e.target.value;
      StorageService.saveSettings(this.settings);
      this.refresh();
      this.#showToast(`Display currency set to ${this.settings.currency}`);
    });

    this.dom.themeToggleBtn.addEventListener('click', () => {
      this.settings.theme = this.settings.theme === 'dark' ? 'light' : 'dark';
      StorageService.saveSettings(this.settings);
      this.#applyTheme(this.settings.theme);
      this.refresh();
      this.#showToast(`Switched to ${this.settings.theme} theme`);
    });

    this.dom.exportJsonBtn.addEventListener('click', () => {
      StorageService.exportJSON(this.monthlyLedger);
      this.#showToast('Exported JSON backup');
    });

    this.dom.exportCsvBtn.addEventListener('click', () => {
      StorageService.exportCSV(this.monthlyLedger);
      this.#showToast('Exported CSV report');
    });

    this.dom.importJsonInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { ledger, count } = await StorageService.parseImportedJSON(file, this.settings.currency);
        const hasExisting = StorageService.flattenTransactions(this.monthlyLedger).length > 0;
        if (hasExisting) {
          this.pendingImportLedger = ledger;
          const shouldMerge = window.confirm(
            `Found ${count} valid records.\nClick OK to MERGE with existing records, or Cancel to REPLACE all existing records.`
          );
          this.monthlyLedger = shouldMerge
            ? StorageService.mergeMonthlyLedgers(this.monthlyLedger, this.pendingImportLedger)
            : this.pendingImportLedger;
          this.pendingImportLedger = null;
          StorageService.saveMonthlyLedger(this.monthlyLedger);
          this.#showToast(shouldMerge ? `Merged ${count} records` : `Replaced with ${count} records`);
        } else {
          this.monthlyLedger = ledger;
          StorageService.saveMonthlyLedger(this.monthlyLedger);
          this.#showToast(`Imported ${count} records`);
        }
        this.refresh();
      } catch (err) {
        this.#showToast(err?.message || 'Invalid backup file format.', 'error');
      }
      e.target.value = '';
    });

    this.dom.loadSampleBtn.addEventListener('click', () => {
      this.#loadSampleData();
    });

    this.dom.clearAllBtn.addEventListener('click', () => {
      this.dom.confirmResetBar.classList.remove('hidden');
    });

    this.dom.confirmResetCancelBtn.addEventListener('click', () => {
      this.dom.confirmResetBar.classList.add('hidden');
    });

    this.dom.confirmResetYesBtn.addEventListener('click', () => {
      this.monthlyLedger = {};
      StorageService.saveMonthlyLedger(this.monthlyLedger);
      this.dom.confirmResetBar.classList.add('hidden');
      this.#resetForm();
      this.refresh();
      this.#showToast('All records cleared');
    });
  }

  #handleKeypadInput(key) {
    let current = String(this.dom.txAmount.value ?? '');

    if (key === 'clear') {
      this.dom.txAmount.value = '';
      return;
    }

    if (key === 'back') {
      this.dom.txAmount.value = current.slice(0, -1);
      return;
    }

    if (key === '.') {
      if (current.includes('.')) return;
      this.dom.txAmount.value = current === '' ? '0.' : `${current}.`;
      return;
    }

    // Prevent more than 2 decimal places when typing digits
    const dotIndex = current.indexOf('.');
    if (dotIndex !== -1 && current.length - dotIndex > 2) {
      return;
    }

    if (current === '0') {
      this.dom.txAmount.value = key;
      return;
    }

    this.dom.txAmount.value = `${current}${key}`;
  }

  #loadSampleData() {
    this.monthlyLedger = structuredClone(SAMPLE_MONTHLY_LEDGER);
    StorageService.saveMonthlyLedger(this.monthlyLedger);
    this.refresh();
    this.#showToast('Sample records loaded');
  }

  #handleFormSubmit() {
    const id = this.dom.entryId.value;
    const originalMonth = this.dom.entryMonth.value;
    const preservedCurrency = this.dom.entryCurrency.value;
    const type = this.dom.typeIncome.checked ? 'income' : 'expense';
    const category = this.dom.txCategory.value;
    const rawTitle = this.dom.txTitle.value.trim();
    const title = rawTitle || category;
    const amount = parseFloat(this.dom.txAmount.value);
    const date = this.dom.txDate.value;
    const time = this.dom.txTime.value || FinanceEngine.toISOTimeLocal();
    const notes = this.dom.txNotes.value.trim();

    if (Number.isNaN(amount) || amount <= 0 || !date) {
      this.#showToast('Please enter a valid positive amount and date.', 'error');
      return;
    }

    const targetMonth = date.slice(0, 7);

    if (id && originalMonth && this.monthlyLedger[originalMonth]) {
      this.monthlyLedger[originalMonth] = this.monthlyLedger[originalMonth].filter((tx) => tx.id !== id);
      if (this.monthlyLedger[originalMonth].length === 0) {
        delete this.monthlyLedger[originalMonth];
      }
    }

    if (!Array.isArray(this.monthlyLedger[targetMonth])) {
      this.monthlyLedger[targetMonth] = [];
    }

    const record = {
      id: id || `tx-${Date.now()}`,
      type,
      title,
      amount: Math.round(amount * 100) / 100,
      currency: id && preservedCurrency ? preservedCurrency : this.settings.currency,
      category,
      date,
      time,
      notes,
    };

    this.monthlyLedger[targetMonth].unshift(record);
    this.settings.lastCategory = {
      ...this.settings.lastCategory,
      [type]: category,
    };
    StorageService.saveSettings(this.settings);
    StorageService.saveMonthlyLedger(this.monthlyLedger);

    const nextView = this.returnTargetView;
    this.#resetForm();
    this.#switchView(nextView);
    this.refresh();
    this.#showToast(id ? 'Transaction updated' : 'Transaction saved');
  }

  #startEdit(id, monthKey) {
    const month = monthKey || this.currentMonth;
    const tx = (this.monthlyLedger[month] || []).find((item) => item.id === id);
    if (!tx) return;

    this.returnTargetView = this.activeView;
    this.dom.entryId.value = tx.id;
    this.dom.entryMonth.value = month;
    this.dom.entryCurrency.value = tx.currency || this.settings.currency;

    if (tx.type === 'income') this.dom.typeIncome.checked = true;
    else this.dom.typeExpense.checked = true;

    this.#populateCategorySelect(tx.type, tx.category);

    this.dom.txTitle.value = tx.title;
    this.dom.txAmount.value = tx.amount;
    this.dom.txDate.value = tx.date;
    this.dom.txTime.value = tx.time || '00:00';
    this.dom.txCategory.value = tx.category;
    this.dom.txNotes.value = tx.notes || '';

    this.dom.formHeading.textContent = 'Edit Transaction';
    this.dom.submitTxBtn.textContent = 'Save Changes';
    this.#switchView('transaction');
  }

  #deleteTransaction(id, monthKey) {
    const month = monthKey || this.currentMonth;
    if (!this.monthlyLedger[month]) return;

    this.monthlyLedger[month] = this.monthlyLedger[month].filter((tx) => tx.id !== id);
    if (this.monthlyLedger[month].length === 0) {
      delete this.monthlyLedger[month];
    }
    StorageService.saveMonthlyLedger(this.monthlyLedger);
    this.refresh();
    this.#showToast('Transaction deleted');
  }

  #resetForm() {
    this.dom.transactionForm.reset();
    this.dom.entryId.value = '';
    this.dom.entryMonth.value = '';
    this.dom.entryCurrency.value = '';
    this.dom.typeExpense.checked = true;
    const now = new Date();
    this.dom.txDate.value = FinanceEngine.toISODateLocal(now);
    this.dom.txTime.value = FinanceEngine.toISOTimeLocal(now);
    this.#populateCategorySelect('expense', this.settings.lastCategory?.expense);

    this.dom.formHeading.textContent = 'New Transaction';
    this.dom.submitTxBtn.textContent = 'Save Transaction';
  }

  #renderRecordView(allTx) {
    const months = FinanceEngine.getAvailableMonths(this.monthlyLedger);
    const prevMonth = this.filters.month;

    this.dom.recordMonthSelect.innerHTML =
      `<option value="all">All Months</option>` +
      months.map((ym) => `<option value="${ym}" ${ym === prevMonth ? 'selected' : ''}>${ym}</option>`).join('');

    if (prevMonth !== 'all' && !months.includes(prevMonth)) {
      this.filters.month = 'all';
      this.dom.recordMonthSelect.value = 'all';
    }

    const filtered = FinanceEngine.filterTransactions(allTx, this.filters);
    const s = FinanceEngine.calculateSummary(filtered);

    this.dom.recordSummary.innerHTML = `
      <span class="text-income">In: +${this.#formatCurrency(s.income)}</span>
      <span class="text-expense">Out: -${this.#formatCurrency(s.expense)}</span>
      <span>Net: ${this.#formatCurrency(s.balance)}</span>
    `;

    this.#renderTable(filtered);
  }

  #renderKPIs({ balance, income, expense, savingsRate, count }, rangeLabel) {
    this.dom.kpiBalance.textContent = this.#formatCurrency(balance);
    this.dom.kpiIncome.textContent = this.#formatCurrency(income);
    this.dom.kpiExpense.textContent = this.#formatCurrency(expense);
    this.dom.kpiSavingsRate.textContent = `${savingsRate.toFixed(1)}%`;
    this.dom.kpiCount.textContent = `${count} transaction${count === 1 ? '' : 's'} (${rangeLabel})`;
    this.dom.savingsProgressBar.style.width = `${Math.min(100, savingsRate)}%`;
  }

  #renderTable(rows) {
    if (!rows.length) {
      this.dom.recordBody.innerHTML = '';
      this.dom.recordEmptyState.classList.remove('hidden');
      return;
    }

    this.dom.recordEmptyState.classList.add('hidden');
    this.dom.recordBody.innerHTML = rows
      .map((tx) => {
        const sign = tx.type === 'income' ? '+' : '-';
        const cls = tx.type === 'income' ? 'text-income' : 'text-expense';
        const monthKey = (tx.date || '').slice(0, 7) || this.currentMonth;
        const txCurr = tx.currency || this.settings.currency;
        const showCurrTag = txCurr !== this.settings.currency ? ` <span class="tx-curr">${this.#escapeHTML(txCurr)}</span>` : '';
        const txTime = tx.time || '00:00';
        return `
          <tr>
            <td>
              <strong>${this.#escapeHTML(tx.date)}</strong>
              <span class="tx-note">${this.#escapeHTML(txTime)}</span>
            </td>
            <td>
              <strong>${this.#escapeHTML(tx.title)}</strong>${showCurrTag}
              ${tx.notes ? `<span class="tx-note">${this.#escapeHTML(tx.notes)}</span>` : ''}
            </td>
            <td><span class="badge">${this.#escapeHTML(tx.category)}</span></td>
            <td class="text-right ${cls}"><strong>${sign}${this.#formatCurrency(tx.amount, txCurr)}</strong></td>
            <td class="text-right">
              <button class="btn btn--ghost btn--sm" data-action="edit" data-id="${tx.id}" data-month="${monthKey}">Edit</button>
              <button class="btn btn--danger btn--sm" data-action="delete" data-id="${tx.id}" data-month="${monthKey}">Del</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  #populateCategorySelect(type, preferredCategory = '') {
    const list = CATEGORIES[type] || CATEGORIES.expense;
    this.dom.txCategory.innerHTML = list
      .map((cat) => `<option value="${cat}">${cat}</option>`)
      .join('');
    if (preferredCategory && list.includes(preferredCategory)) {
      this.dom.txCategory.value = preferredCategory;
    }
  }

  #populateFilterCategories() {
    const all = [...new Set([...CATEGORIES.income, ...CATEGORIES.expense])];
    this.dom.filterCategory.innerHTML =
      `<option value="all">All Categories</option>` +
      all.map((cat) => `<option value="${cat}">${cat}</option>`).join('');
  }

  #formatCurrency(amount, currencyCode = this.settings.currency) {
    const cfg = CURRENCIES[currencyCode] || CURRENCIES.HKD;
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
    }).format(amount);
  }

  #applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  #showToast(message, variant = 'info') {
    clearTimeout(this.toastTimer);
    this.dom.toastBanner.textContent = message;
    this.dom.toastBanner.className = `toast toast--${variant}`;
    this.toastTimer = setTimeout(() => {
      this.dom.toastBanner.className = 'toast hidden';
    }, 2600);
  }

  #escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
  }
}
