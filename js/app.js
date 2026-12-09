import { createDOMMap } from './ui/dom.js';
import { ChartManager } from './ui/chartManager.js';
import { UIController } from './ui/uiController.js';

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const dom = createDOMMap();
  const chartManager = new ChartManager();
  const app = new UIController(dom, chartManager);
  app.init();
  registerServiceWorker();
});
