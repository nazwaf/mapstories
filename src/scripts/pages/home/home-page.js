import L from 'leaflet';
import { getAllStories } from '../../data/story-api';
import { getUser, clearAuth } from '../../utils/auth';
import { showLoading, hideLoading } from '../../utils/loading-indicator';
import { subscribe, unsubscribe, checkSubscriptionStatus, showLocalNotification } from '../../utils/notification';

export default class HomePage {

  constructor() {
    this.page = 1;
    this.size = 5;
    this.isLoading = false;
    this.hasMore = true;
  }

  async render() {
    const user = getUser();
    const username = user?.name || 'Guest';

    if (this._profileInitialized) return;
    this._profileInitialized = true;

    return `
    <div class="app-container">

      <header class="header">
        <div class="header-left">
          <div class="logo">
            <i class="fa-solid fa-location-dot"></i>
            <span>MAPSTORIES</span>
          </div>
        </div>

        <nav class="header-center">
          <a href="#/" class="nav-link active" id="navMap">
            <i class="fa-solid fa-map"></i> Map
          </a>

          <a href="#/" class="nav-link" id="navFeed">
            <i class="fa-solid fa-table-cells-large"></i> Feed
          </a>

          <a href="#/add" class="nav-link">
            <i class="fa-solid fa-circle-plus"></i> Create Story
          </a>

          <a href="#" class="nav-link" id="btnNotif">
            <i class="fa-solid fa-bell"></i> Subscribe
          </a>
        </nav>

        <div class="header-right">
          <div class="user-info profile-trigger" id="profileTrigger">
            <img src="img/pfp.jpeg" alt="profile">
            <span>${username}</span>

            <div class="profile-dropdown" id="profileDropdown">
              <a href="#" class="logout-item">
                <i class="fa-solid fa-right-from-bracket"></i> Logout
              </a>
            </div>
          </div>
        </div>
      </header>

      <div class="main-content" id="mapView">
        <section class="map-area">
          <div id="map"></div>

          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Search location...">
            <i class="fa-solid fa-sliders"></i>
          </div>

                    <div class="live-indicator" id="liveIndicator">
            <div class="live-top">
              <span class="dot"></span>
              <span id="liveStatus">Checking...</span>
            </div>
            <div class="live-bottom" id="liveText">...</div>
          </div>
        </section>

        <aside class="sidebar">
          <div class="feed-scroll" id="feed-list"></div>

          <div class="sidebar-footer">
            <button class="btn-bookmark">
              <i class="fa-solid fa-heart"></i> Bookmark
            </button>
          </div>
        </aside>
      </div>

      <div class="feed-view-full" id="feedViewContainer" style="display:none;">
        <div class="feed-grid" id="feed-grid"></div>
      </div>

    </div>
    `;
  }

  async afterRender() {
    const list = document.getElementById("feed-list");
    const grid = document.getElementById("feed-grid");

    // ================= LIVE INDICATOR =================
    const indicator = document.getElementById('liveIndicator');
    const statusEl = document.getElementById('liveStatus');
    const textEl = document.getElementById('liveText');

    const updateStatus = () => {
      if (navigator.onLine) {
        indicator.classList.add('online');
        indicator.classList.remove('offline');

        statusEl.innerText = 'Online';
        textEl.innerText = 'Connected to internet';
      } else {
        indicator.classList.add('offline');
        indicator.classList.remove('online');

        statusEl.innerText = 'Offline';
        textEl.innerText = 'No connection';
      }
    };

    updateStatus();

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);

    // ================= API =================
    showLoading();
    const result = await getAllStories({ location: 1 });
    hideLoading();

    if (result.error || !result.listStory) {
      list.innerHTML = `<p>${result.message}</p>`;
      return;
    }

    // ================= SIDEBAR =================
    list.innerHTML = result.listStory.map(story => `
      <div class="post-card">
        <div class="post-header">
          <img src="https://i.pravatar.cc/100?u=${story.name}">
          <div class="post-meta">
            <strong>${story.name}</strong>
            <span>@${story.name}</span>
          </div>
        </div>

        <div class="post-img-container">
          <img src="${story.photoUrl}">
        </div>

        <div class="post-content">
          <p class="desc">${story.description}</p>

          <div class="post-actions">
            <button class="btn-heart">
              <i class="fa-solid fa-heart"></i>
            </button>
            <button class="btn-read" data-id="${story.id}">
              Read More
            </button>
          </div>
        </div>
      </div>
    `).join("");

    // ================= GRID =================
    grid.innerHTML = result.listStory.map(story => `
      <div class="f-card">
        <div class="f-card-user">
          <img src="https://i.pravatar.cc/100?u=${story.name}"> ${story.name}
        </div>

        <div class="f-card-media">
          <img src="${story.photoUrl}">
        </div>

        <div class="f-card-body">
          <p>${story.description}</p>

          <div class="f-card-footer">
            <i class="fa-solid fa-heart red"></i>
            <button class="btn-read-sm" data-id="${story.id}">
              Read More
            </button>
          </div>
        </div>
      </div>
    `).join("");

    // ================= MAP =================
    if (!this._map) this._map = null;

    const initMap = () => {
      const mapElement = document.getElementById('map');
      if (!mapElement) return;

      if (this._map) {
        this._map.off();
        this._map.remove();
        this._map = null;
      }

      mapElement.replaceWith(mapElement.cloneNode(true));
      const newMapEl = document.getElementById('map');

      this._map = L.map(newMapEl, {
        zoomControl: true,
        preferCanvas: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        updateWhenIdle: true,
        updateWhenZooming: false
      }).addTo(this._map);

      const bounds = [];
      const markers = [];

      result.listStory.forEach(story => {
        const lat = story.lat || story.latitude;
        const lon = story.lon || story.longitude;

        if (!lat || !lon) return;

        bounds.push([lat, lon]);

        const icon = L.divIcon({
          className: "custom-marker",
          html: `
        <div class="marker-wrapper">
          <img src="${story.photoUrl}" />
        </div>
      `,
          iconSize: [50, 50],
          iconAnchor: [25, 25],
        });

        const marker = L.marker([lat, lon], { icon });

        marker.on('click', () => {
          window.location.hash = `#/detail/${story.id}`;
        });

        markers.push(marker);
      });

      markers.forEach(m => m.addTo(this._map));

      if (bounds.length > 0) {
        this._map.fitBounds(bounds, {
          padding: [50, 50],
          maxZoom: 10
        });
      } else {

        this._map.setView([-2.5, 118], 5);
      }

      setTimeout(() => {
        this._map.invalidateSize();
      }, 300);
    };

    setTimeout(() => {
  if (this._map) {
    this._map.invalidateSize();
  }
}, 500);

window.dispatchEvent(new Event('resize'));

    requestAnimationFrame(initMap);

    // ================= READ MORE =================
    document.querySelectorAll('.btn-read, .btn-read-sm')
      .forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          window.location.hash = `#/detail/${id}`;
        });
      });

    // ================= NAV =================
    const navFeed = document.getElementById("navFeed");
    const navMap = document.getElementById("navMap");

    navFeed.addEventListener("click", (e) => {
      e.preventDefault();

      document.getElementById("mapView").style.display = "none";
      document.getElementById("feedViewContainer").style.display = "block";

      navFeed.classList.add("active");
      navMap.classList.remove("active");
    });

    navMap.addEventListener("click", (e) => {
      e.preventDefault();

      document.getElementById("mapView").style.display = "flex";
      document.getElementById("feedViewContainer").style.display = "none";

      navMap.classList.add("active");
      navFeed.classList.remove("active");

      setTimeout(() => {
        if (this._map) this._map.invalidateSize();
      }, 300);
    });

    // ================= BOOKMARK =================
    document.querySelectorAll('.btn-heart').forEach((btn, index) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();

        const story = result.listStory[index];

        let bookmarks = JSON.parse(localStorage.getItem('bookmarks')) || [];

        if (!bookmarks.find(item => item.id === story.id)) {
          bookmarks.push(story);
          localStorage.setItem('bookmarks', JSON.stringify(bookmarks));

          showLocalNotification('Bookmark', 'Story berhasil disimpan ❤️');
        }

        if (Notification.permission === 'granted') {
          navigator.serviceWorker.ready.then(reg => {
            reg.showNotification('Bookmark ditambahkan ❤️', {
              body: story.description,
            });
          });
        }
      });
    });

    // ================= NOTIFICATION =================
    const notifBtn = document.getElementById('btnNotif');

    const updateNotifUI = async () => {
      const sub = await checkSubscriptionStatus();
      notifBtn.innerHTML = sub
        ? `<i class="fa-solid fa-bell-slash"></i> Unsubscribe`
        : `<i class="fa-solid fa-bell"></i> Subscribe`;
    };

    updateNotifUI();

    notifBtn.addEventListener('click', async (e) => {
      e.preventDefault();

      const sub = await checkSubscriptionStatus();

      if (!sub) {
        const res = await subscribe();
        alert(res.message);
      } else {
        const res = await unsubscribe();
        alert(res.message);
      }

      updateNotifUI();
    });

    // ================= PROFILE =================
    const initProfile = () => {
      const trigger = document.getElementById('profileTrigger');
      const dropdown = document.getElementById('profileDropdown');

      if (!trigger || !dropdown) return;

      trigger.onclick = (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('show');
      };

      document.onclick = (e) => {
        if (!trigger.contains(e.target)) {
          dropdown.classList.remove('show');
        }
      };

      const logoutBtn = dropdown.querySelector('.logout-item');

      if (logoutBtn) {
        logoutBtn.onclick = (e) => {
          e.preventDefault();

          if (!confirm('Yakin mau logout?')) return;

          clearAuth();

          window.location.hash = '#/login';
        };
      }
    };

    initProfile();

    // ================= OPEN BOOKMARK PAGE =================
    const bookmarkBtn = document.querySelector('.btn-bookmark');

    if (bookmarkBtn) {
      bookmarkBtn.addEventListener('click', (e) => {
        e.preventDefault();

        window.location.hash = '#/bookmark';
      });
    }
    // ================= LOGOUT =================
    const logoutBtn = document.querySelector('.logout-item');

    if (logoutBtn) {
      logoutBtn.addEventListener('click', async (e) => {
        e.preventDefault();

        if (!confirm('Yakin mau logout?')) return;

        clearAuth();
        window.location.hash = '/login';
      });
    }
  }
}