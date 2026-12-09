export const STORAGE_KEYS = {
  TRANSACTIONS: 'ledgerflow_transactions_v1',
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

export const SAMPLE_TRANSACTIONS = [
  { id: 'tx-1', type: 'income', title: 'Monthly Research Salary', amount: 24000, category: 'Salary & Wages', date: '2026-12-01', notes: 'Bank auto-transfer' },
  { id: 'tx-2', type: 'expense', title: 'Rent & Management Fee', amount: 8500, category: 'Housing & Rent', date: '2026-12-02', notes: 'FPS transfer' },
  { id: 'tx-3', type: 'expense', title: 'Octopus Auto-Reload', amount: 400, category: 'Transportation', date: '2026-12-04', notes: 'MTR & Bus' },
  { id: 'tx-4', type: 'expense', title: 'Lunch & Coffee', amount: 185, category: 'Food & Dining', date: '2026-12-06', notes: 'Cashback card' },
  { id: 'tx-5', type: 'income', title: 'Group Dinner Split PayMe', amount: 320, category: 'Reimbursements', date: '2026-12-07', notes: 'PayMe settled' },
  { id: 'tx-6', type: 'expense', title: 'Running Shoes Replacement', amount: 980, category: 'Health & Fitness', date: '2026-11-18', notes: 'Half marathon prep' },
];
