export class FinanceEngine {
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

  static filterTransactions(transactions, { search = '', type = 'all', category = 'all', month = '' }) {
    const query = search.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        if (type !== 'all' && tx.type !== type) return false;
        if (category !== 'all' && tx.category !== category) return false;
        if (month && !tx.date.startsWith(month)) return false;
        if (query) {
          const haystack = `${tx.title} ${tx.category} ${tx.notes || ''}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  static getMonthlyTrend(transactions, monthsLimit = 6) {
    const map = new Map();

    for (const tx of transactions) {
      const ym = tx.date.slice(0, 7);
      if (!map.has(ym)) map.set(ym, { income: 0, expense: 0 });
      const bucket = map.get(ym);
      if (tx.type === 'income') bucket.income += Number(tx.amount);
      else bucket.expense += Number(tx.amount);
    }

    const sortedKeys = Array.from(map.keys()).sort().slice(-monthsLimit);
    return {
      labels: sortedKeys,
      incomeData: sortedKeys.map((k) => map.get(k).income),
      expenseData: sortedKeys.map((k) => map.get(k).expense),
    };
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
