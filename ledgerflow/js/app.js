import { ChartManager } from './ui/chartManager.js';
import { UIController } from './ui/uiController.js';

document.addEventListener('DOMContentLoaded', () => {
  const chartManager = new ChartManager();
  const app = new UIController(chartManager);
  app.init();
});
