const DrawerInitiator = {
  init({ button, drawer, content }) {

    button.addEventListener('click', (event) => {
      this._toggleDrawer(event, drawer, button);
    });

    content.addEventListener('click', (event) => {
      this._closeDrawer(event, drawer, button);
    });

    drawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', (event) => {
        this._closeDrawer(event, drawer, button);
      });
    });
  },

  /**
   * @param {Event} event 
   * @param {HTMLElement} drawer 
   * @param {HTMLElement} button 
   */

  _toggleDrawer(event, drawer, button) {
    event.stopPropagation();
    drawer.classList.toggle('open');
    const isExpanded = drawer.classList.contains('open');

    button.setAttribute('aria-expanded', isExpanded);

    if (isExpanded) {
      drawer.querySelector('a')?.focus();
    }
  },

  /**
   * @param {Event} event 
   * @param {HTMLElement} drawer 
   * @param {HTMLElement} button 
   */

  _closeDrawer(event, drawer, button) {

    if (event.target !== button && drawer.classList.contains('open')) {
      drawer.classList.remove('open');

      button.setAttribute('aria-expanded', false);

      if (event.target !== button) {
        button.focus();
      }
    }
  },
};

document.addEventListener('DOMContentLoaded', () => {
  const drawerButton = document.querySelector('#drawer-button');
  const navigationDrawer = document.querySelector('#navigation-drawer');
  const mainContent = document.querySelector('#main-content');

  if (drawerButton && navigationDrawer && mainContent) {
    DrawerInitiator.init({
      button: drawerButton,
      drawer: navigationDrawer,
      content: mainContent,
    });
  } else {
    console.warn("Salah satu elemen Drawer (Button, Drawer, atau Content) tidak ditemukan.");
  }
});