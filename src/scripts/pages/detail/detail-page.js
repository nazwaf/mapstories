import L from 'leaflet';
import { getStoryById } from '../../data/story-api';

let readMiniMap = null; 

export default class DetailPage {
  async render() {
    return `
      <div class="modal-overlay" style="display:flex;">
        <div class="read-more-container">

          <!-- HEADER -->
          <div class="read-header">
            <div class="user-info">
              <img id="readAvatar">
              <div>
                <h4 id="readUsername"></h4>
                <span id="readLocation">
                  <i class="fa-solid fa-location-dot"></i>
                  <span id="readLocationText"></span>
                </span>
              </div>
            </div>
          </div>

          <!-- HERO -->
          <div class="read-hero">
            <img id="readHeroImg">

            <div class="map-overlay">
              <div id="readMiniMap"></div>
            </div>
          </div>

          <!-- CONTENT -->
          <div class="read-content">
            <h3 id="readTitle"></h3>

            <div class="story-text">
              <p id="readDescription"></p>
              
            </div>

            <div class="read-footer">
              <i class="fa-solid fa-heart heart-icon"></i>

              <button onclick="window.location.hash = '#/'" class="btn-close-blue">
                <i class="fa-solid fa-xmark"></i> CLOSE
              </button>
            </div>
          </div>

        </div>
      </div>
    `;
  }

  async afterRender() {
    const id = window.location.hash.split('/')[2];

    const result = await getStoryById(id);

    if (result.error) {
      document.querySelector('.read-more-container').innerHTML =
        `<p>${result.message}</p>`;
      return;
    }

    const story = result.story;

    // ================= SET DATA =================
    document.getElementById('readAvatar').src =
      `https://i.pravatar.cc/100?u=${story.name}`;

    document.getElementById('readUsername').innerText = story.name;

    document.getElementById('readLocationText').innerText =
      story.lat && story.lon
        ? `${story.lat.toFixed(4)}, ${story.lon.toFixed(4)}`
        : 'Unknown location';

    document.getElementById('readHeroImg').src = story.photoUrl;

    document.getElementById('readTitle').innerText = story.name;

    document.getElementById('readDescription').innerText =
      story.description;

    // ================= FIX LEAFLET =================
    if (story.lat && story.lon) {
      setTimeout(() => {

        if (readMiniMap) {
          readMiniMap.remove();
          readMiniMap = null;
        }

        const container = L.DomUtil.get('readMiniMap');
        if (container) {
          container.innerHTML = "";
        }

        readMiniMap = L.map('readMiniMap', {
          zoomControl: false,
          dragging: false,
          scrollWheelZoom: false,
        }).setView([story.lat, story.lon], 15);

        L.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        ).addTo(readMiniMap);

        L.marker([story.lat, story.lon]).addTo(readMiniMap);

        setTimeout(() => readMiniMap.invalidateSize(), 200);

      }, 300);
    }
  }
}