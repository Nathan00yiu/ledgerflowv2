export class ChartManager {
  constructor() {
    this.cashflowChart = null;
    this.categoryChart = null;
  }

  render(trendData, categoryData, isDark) {
    const textColor = isDark ? '#9ca3af' : '#4b5563';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

    this.#renderCashflow(trendData, textColor, gridColor);
    this.#renderCategory(categoryData, textColor, isDark);
  }

 #renderCashflow({ mode = 'daily', labels, incomeData, expenseData, netData = [] }, textColor, gridColor) {
    const ctx = document.getElementById('cashflowChart');
    if (!ctx || typeof Chart === 'undefined') return;

    if (this.cashflowChart) this.cashflowChart.destroy();

    const hasData = labels.length > 0;
    const safeLabels = hasData ? labels : ['No Activity'];

    const datasets =
      mode === 'daily'
        ? [
            {
              type: 'line',
              label: 'Cumulative Net',
              data: hasData ? netData : [0],
              borderColor: '#3b82f6',
              backgroundColor: 'rgba(59, 130, 246, 0.14)',
              fill: true,
              tension: 0.32,
              borderWidth: 2.5,
              pointRadius: 2.5,
              pointHoverRadius: 5,
            },
            {
              type: 'line',
              label: 'Daily Income',
              data: hasData ? incomeData : [0],
              borderColor: '#10b981',
              backgroundColor: '#10b981',
              tension: 0.25,
              borderWidth: 2,
              pointRadius: 3,
              pointHoverRadius: 5,
            },
            {
              type: 'line',
              label: 'Daily Expense',
              data: hasData ? expenseData : [0],
              borderColor: '#f43f5e',
              backgroundColor: '#f43f5e',
              tension: 0.25,
              borderWidth: 2,
              pointRadius: 3,
              pointHoverRadius: 5,
            },
          ]
        : [
            {
              type: 'line',
              label: 'Monthly Net',
              data: hasData ? netData : [0],
              borderColor: '#3b82f6',
              backgroundColor: '#3b82f6',
              tension: 0.3,
              borderWidth: 2.5,
              pointRadius: 3.5,
            },
            {
              type: 'bar',
              label: 'Income',
              data: hasData ? incomeData : [0],
              backgroundColor: '#10b981',
              borderRadius: 6,
              maxBarThickness: 26,
            },
            {
              type: 'bar',
              label: 'Expense',
              data: hasData ? expenseData : [0],
              backgroundColor: '#f43f5e',
              borderRadius: 6,
              maxBarThickness: 26,
            },
          ];

    this.cashflowChart = new Chart(ctx, {
      data: {
        labels: safeLabels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: { color: textColor, usePointStyle: true, boxWidth: 8 },
          },
        },
        scales: {
          x: {
            ticks: { color: textColor, maxTicksLimit: 10 },
            grid: { display: false },
          },
          y: {
            ticks: { color: textColor },
            grid: { color: gridColor },
          },
        },
      },
    });
  }

  #renderCategory({ labels, values }, textColor, isDark) {
    const ctx = document.getElementById('expenseCategoryChart');
    if (!ctx || typeof Chart === 'undefined') return;

    if (this.categoryChart) this.categoryChart.destroy();

    const hasExpenses = values.length > 0;
    const palette = ['#3b82f6', '#f43f5e', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];

    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: hasExpenses ? labels : ['No Expenses in Range'],
        datasets: [
          {
            data: hasExpenses ? values : [1],
            backgroundColor: hasExpenses ? palette : [isDark ? '#1f2937' : '#e5e7eb'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: {
            position: 'right',
            labels: { color: textColor, boxWidth: 12 },
          },
          tooltip: {
            enabled: hasExpenses,
          },
        },
      },
    });
  }
}
