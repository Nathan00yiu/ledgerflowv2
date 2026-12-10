export class FinanceEngine {
  static getCurrentMonthKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  static toISODateLocal(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  static toISOTimeLocal(date = new Date()) {
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${min}`;
  }

  static #sortKey(tx) {
    const d = tx.date || '';
    const t = tx.time || '00:00';
    return `${d}T${t}`;
  }

  static resolveRangeBounds(rangeKey, customStart = '', customEnd = '', now = new Date()) {
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    let start = null;
    let end = endOfToday;
    let swappedCustomDates = false;

    switch (rangeKey) {
      case 'this_week': {
        const day = now.getDay();
        const diffToMonday = day === 0 ? -6 : 1 - day;
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday, 0, 0, 0, 0);
        break;
      }
      case 'this_month': {
        start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        break;
      }
      case 'last_3_months': {
        start = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
        break;
      }
      case 'last_6_months': {
        start = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
        break;
      }
      case 'last_year': {
        start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 0, 0, 0, 0);
        break;
      }
      case 'custom': {
        let sDate = customStart ? new Date(`${customStart}T00:00:00`) : null;
        let eDate = customEnd ? new Date(`${customEnd}T23:59:59.999`) : null;

        if (sDate && Number.isNaN(sDate.getTime())) sDate = null;
        if (eDate && Number.isNaN(eDate.getTime())) eDate = null;

        if (sDate && eDate && sDate > eDate) {
          const tempStart = new Date(eDate.getFullYear(), eDate.getMonth(), eDate.getDate(), 0, 0, 0, 0);
          const tempEnd = new Date(sDate.getFullYear(), sDate.getMonth(), sDate.getDate(), 23, 59, 59, 999);
          sDate = tempStart;
          eDate = tempEnd;
          swappedCustomDates = true;
        }

        start = sDate;
        end = eDate;
        break;
      }
      case 'total':
      default: {
        start = null;
        end = null;
        break;
      }
    }

    return { start, end, swappedCustomDates };
  }

  static filterByRange(transactions, rangeKey, customStart = '', customEnd = '') {
    const { start, end, swappedCustomDates } = this.resolveRangeBounds(
      rangeKey,
      customStart,
      customEnd
    );

    if (!start && !end) {
      return { items: [...transactions], swappedCustomDates };
    }

    const items = transactions.filter((tx) => {
      if (!tx.date) return false;
      const txDate = new Date(`${tx.date}T12:00:00`);
      if (Number.isNaN(txDate.getTime())) return false;
      if (start && txDate < start) return false;
      if (end && txDate > end) return false;
      return true;
    });

    return { items, swappedCustomDates };
  }

  static getAvailableMonths(monthlyLedger) {
    return Object.keys(monthlyLedger)
      .filter((ym) => Array.isArray(monthlyLedger[ym]) && monthlyLedger[ym].length > 0)
      .sort((a, b) => b.localeCompare(a));
  }

  static calculateSummary(transactions) {
    let income = 0;
    let expense = 0;

    for (const tx of transactions) {
      const val = Number(tx.amount) || 0;
      if (tx.type === 'income') income += val;
      else expense += val;
    }

    const balance = income - expense;
    const savingsRate = income > 0 ? Math.max(0, ((income - expense) / income) * 100) : 0;

    return {
      income,
      expense,
      balance,
      savingsRate,
      count: transactions.length,
    };
  }

  static filterTransactions(transactions, { search = '', type = 'all', category = 'all', month = 'all' }) {
    const query = search.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        if (month && month !== 'all' && !(tx.date || '').startsWith(month)) return false;
        if (type !== 'all' && tx.type !== type) return false;
        if (category !== 'all' && tx.category !== category) return false;
        if (query) {
          const haystack = `${tx.title} ${tx.category} ${tx.notes || ''} ${tx.currency || ''} ${tx.time || ''}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => this.#sortKey(b).localeCompare(this.#sortKey(a)));
  }

  static getTrendSeries(transactions, rangeKey, customStart = '', customEnd = '') {
    const isShortDailyRange =
      rangeKey === 'this_week' ||
      rangeKey === 'this_month' ||
      (rangeKey === 'custom' && this.#isUnder45Days(customStart, customEnd));

    const map = new Map();

    // Pre-populate continuous days for This Week / This Month so a single day doesn't stretch
    if (rangeKey === 'this_week' || rangeKey === 'this_month') {
      const { start, end } = this.resolveRangeBounds(rangeKey);
      if (start && end) {
        const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
        while (cursor <= last) {
          map.set(this.toISODateLocal(cursor), { income: 0, expense: 0 });
          cursor.setDate(cursor.getDate() + 1);
        }
      }
    }

    const sortedTx = [...transactions].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    for (const tx of sortedTx) {
      const bucketKey = isShortDailyRange ? tx.date : (tx.date || '').slice(0, 7);
      if (!bucketKey) continue;
      if (!map.has(bucketKey)) map.set(bucketKey, { income: 0, expense: 0 });
      const bucket = map.get(bucketKey);
      if (tx.type === 'income') bucket.income += Number(tx.amount || 0);
      else bucket.expense += Number(tx.amount || 0);
    }

    const keys = Array.from(map.keys()).sort();
    const incomeData = keys.map((k) => map.get(k).income);
    const expenseData = keys.map((k) => map.get(k).expense);

    // Cumulative net trajectory for daily view; monthly net delta for multi-month view
    let runningNet = 0;
    const netData = keys.map((_, idx) => {
      const delta = incomeData[idx] - expenseData[idx];
      if (isShortDailyRange) {
        runningNet += delta;
        return Math.round(runningNet * 100) / 100;
      }
      return Math.round(delta * 100) / 100;
    });

    const displayLabels = isShortDailyRange
      ? keys.map((d) => d.slice(5)) // MM-DD for clean x-axis ticks
      : keys;

    return {
      mode: isShortDailyRange ? 'daily' : 'monthly',
      labels: displayLabels,
      incomeData,
      expenseData,
      netData,
    };
  }

  static #isUnder45Days(startStr, endStr) {
    if (!startStr || !endStr) return false;
    const s = new Date(`${startStr}T00:00:00`);
    const e = new Date(`${endStr}T00:00:00`);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return false;
    const diffDays = Math.abs(e - s) / (1000 * 60 * 60 * 24);
    return diffDays <= 45;
  }

  static getExpenseByCategory(transactions) {
    const totals = new Map();

    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      totals.set(tx.category, (totals.get(tx.category) || 0) + Number(tx.amount));
    }

    const sorted = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
    return {
      labels: sorted.map(([cat]) => cat),
      values: sorted.map(([, val]) => val),
    };
  }
}
