import routes from '../routes/routes';
import { checkAuth } from '../utils/auth';

export default class App {
  constructor({ content }) {
    this._content = content;

    window.addEventListener('hashchange', () => {
      this.renderPage();
    });
  }

  async renderPage() {
    let url = window.location.hash.slice(1).toLowerCase() || '/';

    if (!checkAuth() && url !== '/login' && url !== '/register') {
      window.location.hash = '/login';
      return;
    }

    if (checkAuth() && (url === '/login' || url === '/register')) {
      window.location.hash = '/';
      return;
    }

    let routeKey = url;

    if (url.startsWith('/detail/')) {
      routeKey = '/detail';
    }

    const Page = routes[routeKey];

    if (!Page) {
      this._content.innerHTML = '<h1>404 - Page Not Found</h1>';
      return;
    }

    try {
      const page = new Page();

      this._content.innerHTML = await page.render();
      await page.afterRender();
    } catch (error) {
      console.error('Render error:', error);
      this._content.innerHTML = '<h1>Error loading page</h1>';
    }
  }
}