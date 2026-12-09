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

  #renderCashflow({ labels, incomeData, expenseData }, textColor, gridColor) {
    const ctx = document.getElementById('cashflowChart');
    if (!ctx || typeof Chart === 'undefined') return;

    if (this.cashflowChart) this.cashflowChart.destroy();

    this.cashflowChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels.length ? labels : ['No Activity'],
        datasets: [
          {
            label: 'Income',
            data: incomeData.length ? incomeData : [0],
            backgroundColor: '#10b981',
            borderRadius: 6,
          },
          {
            label: 'Expense',
            data: expenseData.length ? expenseData : [0],
            backgroundColor: '#f43f5e',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: textColor } } },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: { ticks: { color: textColor }, grid: { color: gridColor } },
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
