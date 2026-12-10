import { STORAGE_KEYS } from '../config/constants.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export class StorageService {
  static getMonthlyLedger() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MONTHLY_LEDGER);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return this.normalizeMonthlyLedger(parsed);
        }
      }

      const legacyRaw = localStorage.getItem(STORAGE_KEYS.LEGACY_TRANSACTIONS);
      if (legacyRaw) {
        const legacyList = JSON.parse(legacyRaw);
        if (Array.isArray(legacyList) && legacyList.length) {
          const grouped = this.groupFlatTransactions(legacyList);
          this.saveMonthlyLedger(grouped);
          return grouped;
        }
      }

      return {};
    } catch {
      return {};
    }
  }

  static saveMonthlyLedger(monthlyLedger) {
    localStorage.setItem(STORAGE_KEYS.MONTHLY_LEDGER, JSON.stringify(monthlyLedger));
  }

  static flattenTransactions(monthlyLedger) {
    return Object.values(monthlyLedger).flat();
  }

  static normalizeMonthlyLedger(rawLedger) {
    const flat = Array.isArray(rawLedger) ? rawLedger : Object.values(rawLedger).flat();
    return this.groupFlatTransactions(flat);
  }

  static groupFlatTransactions(records, fallbackCurrency = 'HKD') {
    const grouped = {};
    for (const item of records) {
      const clean = this.#validateRecord(item, fallbackCurrency);
      if (!clean) continue;
      const ym = clean.date.slice(0, 7);
      if (!grouped[ym]) grouped[ym] = [];
      grouped[ym].push(clean);
    }
    return grouped;
  }

  static mergeMonthlyLedgers(existingLedger, incomingLedger) {
    const merged = {};
    const seenIds = new Set();

    const addFrom = (ledger) => {
      for (const list of Object.values(ledger || {})) {
        if (!Array.isArray(list)) continue;
        for (const tx of list) {
          const clean = this.#validateRecord(tx);
          if (!clean) continue;
          if (seenIds.has(clean.id)) {
            clean.id = `${clean.id}-imp-${Math.random().toString(36).slice(2, 6)}`;
          }
          seenIds.add(clean.id);
          const ym = clean.date.slice(0, 7);
          if (!merged[ym]) merged[ym] = [];
          merged[ym].push(clean);
        }
      }
    };

    addFrom(existingLedger);
    addFrom(incomingLedger);
    return merged;
  }

  static getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        currency: parsed.currency || 'HKD',
        theme: parsed.theme || 'dark',
        lastCategory: {
          expense: parsed.lastCategory?.expense || 'Food & Dining',
          income: parsed.lastCategory?.income || 'Salary & Wages',
        },
      };
    } catch {
      return {
        currency: 'HKD',
        theme: 'dark',
        lastCategory: { expense: 'Food & Dining', income: 'Salary & Wages' },
      };
    }
  }

  static saveSettings(settings) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  static exportJSON(monthlyLedger) {
    const blob = new Blob([JSON.stringify(monthlyLedger, null, 2)], { type: 'application/json' });
    this.#triggerDownload(blob, `ledgerflow-monthly-${new Date().toISOString().slice(0, 10)}.json`);
  }

  static exportCSV(monthlyLedger) {
    const allTx = this.flattenTransactions(monthlyLedger).sort((a, b) => b.date.localeCompare(a.date));
    const headers = ['Month', 'ID', 'Date', 'Time', 'Type', 'Title', 'Category', 'Amount', 'Currency', 'Notes'];
    const rows = allTx.map((t) => [
      (t.date || '').slice(0, 7),
      t.id,
      t.date,
      t.time || '00:00',
      t.type,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${(t.category || '').replace(/"/g, '""')}"`,
      t.amount,
      t.currency || 'HKD',
      `"${(t.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    this.#triggerDownload(blob, `ledgerflow-report-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  static parseImportedJSON(file, fallbackCurrency = 'HKD') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          const flat = Array.isArray(parsed)
            ? parsed
            : parsed && typeof parsed === 'object'
              ? Object.values(parsed).flat()
              : null;

          if (!Array.isArray(flat)) {
            throw new Error('Expected an array or monthly object.');
          }

          const grouped = this.groupFlatTransactions(flat, fallbackCurrency);
          const validCount = Object.values(grouped).flat().length;
          if (validCount === 0) {
            throw new Error('No valid transactions found in file.');
          }

          resolve({ ledger: grouped, count: validCount });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsText(file);
    });
  }

  static #validateRecord(tx, fallbackCurrency = 'HKD') {
    if (!tx || typeof tx !== 'object') return null;
    const type = tx.type === 'income' || tx.type === 'expense' ? tx.type : null;
    const amount = Number(tx.amount);
    const date = typeof tx.date === 'string' && DATE_REGEX.test(tx.date) ? tx.date : null;
    const rawTime = typeof tx.time === 'string' ? tx.time.trim() : '';
    const time = TIME_REGEX.test(rawTime) ? rawTime : '00:00';
    const category = typeof tx.category === 'string' && tx.category.trim() ? tx.category.trim() : null;
    const title =
      typeof tx.title === 'string' && tx.title.trim() ? tx.title.trim() : category;

    if (!type || !Number.isFinite(amount) || amount <= 0 || !date || !category || !title) {
      return null;
    }

   return {
      id: typeof tx.id === 'string' && tx.id.trim() ? tx.id.trim() : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      title,
      amount: Math.round(amount * 100) / 100,
      currency: typeof tx.currency === 'string' && tx.currency.trim() ? tx.currency.trim() : fallbackCurrency,
      category,
      date,
      time,
      notes: typeof tx.notes === 'string' ? tx.notes.trim() : '',
    };
  }

  static #triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
