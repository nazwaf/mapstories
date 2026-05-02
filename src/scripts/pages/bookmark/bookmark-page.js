import { showLocalNotification } from '../../utils/notification';

export default class BookmarkPage {
  async render() {
    return `
      <div class="modal-overlay" style="display:flex;">
        <div class="modal-content bookmark-view">

          <div class="bookmark-header">
            <h2>BOOKMARKED STORIES VIEW</h2>
          </div>

          <div class="bookmark-grid" id="bookmark-list"></div>

          <div style="text-align: center; margin-top: 20px;">
            <button class="btn-cancel" id="btnCloseBookmark">
              Close
            </button>
          </div>

        </div>
      </div>
    `;
  }

  async afterRender() {
    const container = document.getElementById('bookmark-list');

    if (!container) return;

    // ================= RENDER =================
    const renderBookmarks = () => {
      const bookmarks = JSON.parse(localStorage.getItem('bookmarks')) || [];

      if (bookmarks.length === 0) {
        container.innerHTML = `
          <p style="text-align:center; opacity:0.7;">
            No bookmarks yet...:(
          </p>
        `;
        return;
      }

      container.innerHTML = bookmarks.map(story => `
        <div class="bookmark-card">

          <div class="card-user">
            <img src="https://i.pravatar.cc/100?u=${story.name}">
            @${story.name}
          </div>

          <img src="${story.photoUrl}" class="card-thumb">

          <div class="card-info">
            <small>
              <i class="fa-solid fa-location-dot"></i>
              ${story.lat && story.lon 
                ? `${parseFloat(story.lat).toFixed(4)}, ${parseFloat(story.lon).toFixed(4)}`
                : 'Unknown'}
            </small>

            <p>${story.description}</p>

            <div class="card-btns">
              <i class="fa-solid fa-heart heart-active"></i>

              <button class="btn-remove" data-id="${story.id}">
                Remove Bookmark
              </button>

              <button class="btn-read-sm" data-id="${story.id}">
                Read More
              </button>
            </div>
          </div>

        </div>
      `).join("");

      bindEvents();
    };

    // ================= EVENTS =================
    const bindEvents = () => {

      document.querySelectorAll('.btn-remove').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.id;

          let bookmarks = JSON.parse(localStorage.getItem('bookmarks')) || [];
          bookmarks = bookmarks.filter(item => item.id !== id);

          localStorage.setItem('bookmarks', JSON.stringify(bookmarks));

          showLocalNotification('Bookmark dihapus 💔', {
            body: 'Story berhasil dihapus dari bookmark',
          });

          renderBookmarks();
        };
      });

      document.querySelectorAll('.btn-read-sm').forEach(btn => {
        btn.onclick = () => {
          window.location.hash = `#/detail/${btn.dataset.id}`;
        };
      });
    };

    // ================= INIT =================
    renderBookmarks();

    // ================= CLOSE =================
    const closeBtn = document.getElementById('btnCloseBookmark');

    if (closeBtn) {
      closeBtn.onclick = () => {
        window.location.hash = '#/';
      };
    }
  }
}