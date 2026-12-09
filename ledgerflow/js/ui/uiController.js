import { CATEGORIES, CURRENCIES, SAMPLE_TRANSACTIONS } from '../config/constants.js';
import { FinanceEngine } from '../services/financeEngine.js';
import { StorageService } from '../services/storageService.js';

export class UIController {
  constructor(chartManager) {
    this.chartManager = chartManager;
    this.transactions = StorageService.getTransactions();
    this.settings = StorageService.getSettings();
    this.filters = { search: '', type: 'all', category: 'all', month: '' };
  }

  init() {
    this.#applyTheme(this.settings.theme);
    document.getElementById('currencySelect').value = this.settings.currency;
    document.getElementById('txDate').value = new Date().toISOString().slice(0, 10);

    this.#populateCategorySelect('expense');
    this.#populateFilterCategories();
    this.#bindEvents();
    this.refresh();
  }

  refresh() {
    const summary = FinanceEngine.calculateSummary(this.transactions);
    const filtered = FinanceEngine.filterTransactions(this.transactions, this.filters);
    const trend = FinanceEngine.getMonthlyTrend(this.transactions);
    const breakdown = FinanceEngine.getExpenseByCategory(this.transactions);

    this.#renderKPIs(summary);
    this.#renderTable(filtered);
    this.chartManager.render(trend, breakdown, this.settings.theme === 'dark');
  }

  #bindEvents() {
    // Type toggle updates categories
    document.querySelectorAll('input[name="txType"]').forEach((radio) => {
      radio.addEventListener('change', (e) => this.#populateCategorySelect(e.target.value));
    });

    // Form submit (Add / Update)
    document.getElementById('transactionForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.#handleFormSubmit();
    });

    document.getElementById('cancelEditBtn').addEventListener('click', () => this.#resetForm());

    // Table Edit / Delete delegation
    document.getElementById('ledgerBody').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'edit') this.#startEdit(id);
      if (action === 'delete') this.#deleteTransaction(id);
    });

    // Filters
    document.getElementById('searchInput').addEventListener('input', (e) => {
      this.filters.search = e.target.value;
      this.refresh();
    });
    document.getElementById('filterType').addEventListener('change', (e) => {
      this.filters.type = e.target.value;
      this.refresh();
    });
    document.getElementById('filterCategory').addEventListener('change', (e) => {
      this.filters.category = e.target.value;
      this.refresh();
    });
    document.getElementById('filterMonth').addEventListener('change', (e) => {
      this.filters.month = e.target.value;
      this.refresh();
    });

    // Settings & Data Portability
    document.getElementById('currencySelect').addEventListener('change', (e) => {
      this.settings.currency = e.target.value;
      StorageService.saveSettings(this.settings);
      this.refresh();
    });

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      this.settings.theme = this.settings.theme === 'dark' ? 'light' : 'dark';
      StorageService.saveSettings(this.settings);
      this.#applyTheme(this.settings.theme);
      this.refresh();
    });

    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      StorageService.exportJSON(this.transactions);
    });

    document.getElementById('exportCsvBtn').addEventListener('click', () => {
      StorageService.exportCSV(this.transactions);
    });

    document.getElementById('importJsonInput').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const imported = await StorageService.parseImportedJSON(file);
        this.transactions = imported;
        StorageService.saveTransactions(this.transactions);
        this.refresh();
      } catch {
        alert('Invalid backup file format.');
      }
      e.target.value = '';
    });

    document.getElementById('loadSampleBtn').addEventListener('click', () => {
      this.transactions = [...SAMPLE_TRANSACTIONS];
      StorageService.saveTransactions(this.transactions);
      this.refresh();
    });

    document.getElementById('clearAllBtn').addEventListener('click', () => {
      if (!confirm('Delete all recorded transactions?')) return;
      this.transactions = [];
      StorageService.saveTransactions(this.transactions);
      this.#resetForm();
      this.refresh();
    });
  }

  #handleFormSubmit() {
    const id = document.getElementById('entryId').value;
    const type = document.querySelector('input[name="txType"]:checked').value;
    const title = document.getElementById('txTitle').value.trim();
    const amount = parseFloat(document.getElementById('txAmount').value);
    const date = document.getElementById('txDate').value;
    const category = document.getElementById('txCategory').value;
    const notes = document.getElementById('txNotes').value.trim();

    if (!title || isNaN(amount) || amount <= 0 || !date) return;

    if (id) {
      this.transactions = this.transactions.map((tx) =>
        tx.id === id ? { ...tx, type, title, amount, date, category, notes } : tx
      );
    } else {
      this.transactions.unshift({
        id: `tx-${Date.now()}`,
        type,
        title,
        amount,
        date,
        category,
        notes,
      });
    }

    StorageService.saveTransactions(this.transactions);
    this.#resetForm();
    this.refresh();
  }

  #startEdit(id) {
    const tx = this.transactions.find((item) => item.id === id);
    if (!tx) return;

    document.getElementById('entryId').value = tx.id;
    document.getElementById(tx.type === 'income' ? 'typeIncome' : 'typeExpense').checked = true;
    this.#populateCategorySelect(tx.type);

    document.getElementById('txTitle').value = tx.title;
    document.getElementById('txAmount').value = tx.amount;
    document.getElementById('txDate').value = tx.date;
    document.getElementById('txCategory').value = tx.category;
    document.getElementById('txNotes').value = tx.notes || '';

    document.getElementById('formHeading').textContent = 'Edit Transaction';
    document.getElementById('submitTxBtn').textContent = 'Save Changes';
    document.getElementById('cancelEditBtn').classList.remove('hidden');
  }

  #deleteTransaction(id) {
    this.transactions = this.transactions.filter((tx) => tx.id !== id);
    StorageService.saveTransactions(this.transactions);
    this.refresh();
  }

  #resetForm() {
    document.getElementById('transactionForm').reset();
    document.getElementById('entryId').value = '';
    document.getElementById('typeExpense').checked = true;
    document.getElementById('txDate').value = new Date().toISOString().slice(0, 10);
    this.#populateCategorySelect('expense');

    document.getElementById('formHeading').textContent = 'New Transaction';
    document.getElementById('submitTxBtn').textContent = 'Add Transaction';
    document.getElementById('cancelEditBtn').classList.add('hidden');
  }

  #renderKPIs({ balance, income, expense, savingsRate, count }) {
    document.getElementById('kpiBalance').textContent = this.#formatCurrency(balance);
    document.getElementById('kpiIncome').textContent = this.#formatCurrency(income);
    document.getElementById('kpiExpense').textContent = this.#formatCurrency(expense);
    document.getElementById('kpiSavingsRate').textContent = `${savingsRate.toFixed(1)}%`;
    document.getElementById('kpiCount').textContent = `${count} transaction${count === 1 ? '' : 's'}`;
    document.getElementById('savingsProgressBar').style.width = `${Math.min(100, savingsRate)}%`;
  }

  #renderTable(rows) {
    const tbody = document.getElementById('ledgerBody');
    const empty = document.getElementById('emptyState');

    if (!rows.length) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    tbody.innerHTML = rows
      .map((tx) => {
        const sign = tx.type === 'income' ? '+' : '-';
        const cls = tx.type === 'income' ? 'text-income' : 'text-expense';
        return `
          <tr>
            <td>${tx.date}</td>
            <td>
              <strong>${this.#escapeHTML(tx.title)}</strong>
              ${tx.notes ? `<span class="tx-note">${this.#escapeHTML(tx.notes)}</span>` : ''}
            </td>
            <td><span class="badge">${this.#escapeHTML(tx.category)}</span></td>
            <td class="text-right ${cls}"><strong>${sign}${this.#formatCurrency(tx.amount)}</strong></td>
            <td class="text-right">
              <button class="btn btn--ghost btn--sm" data-action="edit" data-id="${tx.id}">Edit</button>
              <button class="btn btn--danger btn--sm" data-action="delete" data-id="${tx.id}">Del</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  #populateCategorySelect(type) {
    const select = document.getElementById('txCategory');
    select.innerHTML = CATEGORIES[type]
      .map((cat) => `<option value="${cat}">${cat}</option>`)
      .join('');
  }

  #populateFilterCategories() {
    const all = [...new Set([...CATEGORIES.income, ...CATEGORIES.expense])];
    const select = document.getElementById('filterCategory');
    select.innerHTML = `<option value="all">All Categories</option>` +
      all.map((cat) => `<option value="${cat}">${cat}</option>`).join('');
  }

  #formatCurrency(amount) {
    const cfg = CURRENCIES[this.settings.currency] || CURRENCIES.HKD;
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
    }).format(amount);
  }

  #applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  #escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
  }
}
