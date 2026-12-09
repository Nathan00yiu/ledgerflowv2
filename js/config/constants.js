export const STORAGE_KEYS = {
  MONTHLY_LEDGER: 'ledgerflow_monthly_v1',
  LEGACY_TRANSACTIONS: 'ledgerflow_transactions_v1',
  SETTINGS: 'ledgerflow_settings_v1',
};

export const CATEGORIES = {
  income: [
    'Salary & Wages',
    'Freelance & Consulting',
    'Investments & Dividends',
    'Bonus & Allowance',
    'Reimbursements',
    'Other Income',
  ],
  expense: [
    'Food & Dining',
    'Housing & Rent',
    'Transportation',
    'Utilities & Bills',
    'Shopping & Gear',
    'Health & Fitness',
    'Entertainment & Travel',
    'Education & Software',
    'Other Expense',
  ],
};

export const CURRENCIES = {
  HKD: { locale: 'en-HK', code: 'HKD' },
  USD: { locale: 'en-US', code: 'USD' },
  EUR: { locale: 'de-DE', code: 'EUR' },
  GBP: { locale: 'en-GB', code: 'GBP' },
  JPY: { locale: 'ja-JP', code: 'JPY' },
  CNY: { locale: 'zh-CN', code: 'CNY' },
  SGD: { locale: 'en-SG', code: 'SGD' },
};

export const SAMPLE_MONTHLY_LEDGER = {
  '2026-12': [
    { id: 'tx-101', type: 'income', title: 'Monthly Salary', amount: 24000, currency: 'HKD', category: 'Salary & Wages', date: '2026-12-01', notes: 'Auto-transfer' },
    { id: 'tx-102', type: 'expense', title: 'Housing & Rent', amount: 8500, currency: 'HKD', category: 'Housing & Rent', date: '2026-12-02', notes: 'FPS' },
    { id: 'tx-103', type: 'expense', title: 'Transportation', amount: 400, currency: 'HKD', category: 'Transportation', date: '2026-12-04', notes: 'Octopus auto-reload' },
    { id: 'tx-104', type: 'expense', title: 'Lunch & Coffee', amount: 185, currency: 'HKD', category: 'Food & Dining', date: '2026-12-06', notes: '' },
  ],
  '2026-11': [
    { id: 'tx-201', type: 'income', title: 'Monthly Salary', amount: 24000, currency: 'HKD', category: 'Salary & Wages', date: '2026-11-01', notes: '' },
    { id: 'tx-202', type: 'expense', title: 'Housing & Rent', amount: 8500, currency: 'HKD', category: 'Housing & Rent', date: '2026-11-02', notes: '' },
    { id: 'tx-203', type: 'expense', title: 'Health & Fitness', amount: 980, currency: 'HKD', category: 'Health & Fitness', date: '2026-11-18', notes: 'Running gear' },
  ],
};
