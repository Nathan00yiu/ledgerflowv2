export function createDOMMap() {
  const byId = (id) => document.getElementById(id);

  return {
    currentMonthLabel: byId('currentMonthLabel'),
    openTransactionBtn: byId('openTransactionBtn'),
    openRecordBtn: byId('openRecordBtn'),
    openSettingsBtn: byId('openSettingsBtn'),

    views: {
      main: byId('view-main'),
      transaction: byId('view-transaction'),
      record: byId('view-record'),
      settings: byId('view-settings'),
    },

    // Main analysis view
    analysisRangeSelect: byId('analysisRangeSelect'),
    customRangeInputs: byId('customRangeInputs'),
    customStartDate: byId('customStartDate'),
    customEndDate: byId('customEndDate'),
    rangeBadge: byId('rangeBadge'),
    rangeNotice: byId('rangeNotice'),
    trendScopeBadge: byId('trendScopeBadge'),
    kpiBalance: byId('kpiBalance'),
    kpiIncome: byId('kpiIncome'),
    kpiExpense: byId('kpiExpense'),
    kpiSavingsRate: byId('kpiSavingsRate'),
    kpiCount: byId('kpiCount'),
    savingsProgressBar: byId('savingsProgressBar'),
    mainEmptyActions: byId('mainEmptyActions'),
    emptyAddBtn: byId('emptyAddBtn'),
    emptySampleBtn: byId('emptySampleBtn'),

    // Transaction subpage
    returnFromTxBtn: byId('returnFromTxBtn'),
    formHeading: byId('formHeading'),
    transactionForm: byId('transactionForm'),
    entryId: byId('entryId'),
    entryMonth: byId('entryMonth'),
    entryCurrency: byId('entryCurrency'),
    typeExpense: byId('typeExpense'),
    typeIncome: byId('typeIncome'),
    txCategory: byId('txCategory'),
    txTitle: byId('txTitle'),
    txAmount: byId('txAmount'),
    amountKeypad: byId('amountKeypad'),
    txDate: byId('txDate'),
    txTime: byId('txTime'),
    txNotes: byId('txNotes'),
    txNotes: byId('txNotes'),
    submitTxBtn: byId('submitTxBtn'),

    // Record subpage
    returnFromRecordBtn: byId('returnFromRecordBtn'),
    searchInput: byId('searchInput'),
    recordMonthSelect: byId('recordMonthSelect'),
    filterType: byId('filterType'),
    filterCategory: byId('filterCategory'),
    recordSummary: byId('recordSummary'),
    recordBody: byId('recordBody'),
    recordEmptyState: byId('recordEmptyState'),
    recordEmptyAddBtn: byId('recordEmptyAddBtn'),

    // Settings subpage
    returnFromSettingsBtn: byId('returnFromSettingsBtn'),
    currencySelect: byId('currencySelect'),
    themeToggleBtn: byId('themeToggleBtn'),
    exportJsonBtn: byId('exportJsonBtn'),
    exportCsvBtn: byId('exportCsvBtn'),
    importJsonInput: byId('importJsonInput'),
    loadSampleBtn: byId('loadSampleBtn'),
    clearAllBtn: byId('clearAllBtn'),
    confirmResetBar: byId('confirmResetBar'),
    confirmResetYesBtn: byId('confirmResetYesBtn'),
    confirmResetCancelBtn: byId('confirmResetCancelBtn'),

    // Toast
    toastBanner: byId('toastBanner'),
  };
}
