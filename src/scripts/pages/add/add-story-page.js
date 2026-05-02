import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

import { addNewStory } from '../../data/story-api';

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export default class AddStoryPage {
  async render() {
    return `
      <div class="modal-overlay" id="modalCreate" style="display:flex;">
        <div class="modal-content create-story-view">
          <h2>CREATE STORY</h2>

          <div class="create-grid">
            
            <!-- LEFT -->
            <div class="upload-section">
              <div class="upload-placeholder" style="cursor:pointer;">
                <div class="upload-icons">
                  <span><i class="fa-solid fa-camera"></i> Upload photo</span>
                </div>
                <input type="file" id="photoInput" accept="image/*" hidden />
              </div>
            </div>

            <!-- RIGHT -->
            <div class="form-section">

              <textarea id="description" placeholder="Write your story..." class="input-field textarea"></textarea>

              <!-- LOCATION -->
              <div class="tag-location">
                <label>Tag Location</label>

                <div class="location-input">
                  <i class="fa-solid fa-location-dot"></i>
                  <input id="locationSearch" type="text" placeholder="Type city or place...">
                </div>

                <div id="miniMap" style="height:200px; border-radius:10px;"></div>

                <div class="coords-display">
                  <span>Lat: <b id="latVal">-6.2088</b></span>
                  <span>Long: <b id="lngVal">106.8456</b></span>
                </div>
              </div>

              <!-- ACTION -->
              <div class="modal-actions">
                <button id="btnCancel" class="btn-cancel">Cancel</button>
                <button id="btnPost" class="btn-post">POST</button>
              </div>
            </div>

          </div>
        </div>
      </div>
    `;
  }

  async afterRender() {

    // =========================
    // INIT MAP
    // =========================
    const map = L.map('miniMap', { zoomControl: false })
      .setView([-6.2088, 106.8456], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png')
      .addTo(map);

    const marker = L.marker([-6.2088, 106.8456]).addTo(map);

    setTimeout(() => map.invalidateSize(), 200);

    // =========================
    // CLICK MAP
    // =========================
    map.on('click', (e) => {
      const { lat, lng } = e.latlng;

      marker.setLatLng([lat, lng]);

      document.getElementById('latVal').innerText = lat.toFixed(4);
      document.getElementById('lngVal').innerText = lng.toFixed(4);
    });

    // =========================
    // SEARCH LOCATION
    // =========================
    const input = document.getElementById('locationSearch');

    input.addEventListener('change', async () => {
      const query = input.value;

      if (query.length < 3) return;

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${query}`
        );

        const data = await res.json();

        if (data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lon = parseFloat(data[0].lon);

          map.setView([lat, lon], 15);
          marker.setLatLng([lat, lon]);

          document.getElementById('latVal').innerText = lat.toFixed(4);
          document.getElementById('lngVal').innerText = lon.toFixed(4);
        }
      } catch (err) {
        console.error(err);
      }
    });

    // =========================
    // UPLOAD + PREVIEW
    // =========================
    const fileInput = document.getElementById('photoInput');
    const uploadBox = document.querySelector('.upload-placeholder');

    uploadBox.addEventListener('click', () => {
      fileInput.click();
    });

    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (!file) return;

      const reader = new FileReader();

      reader.onload = (e) => {
        uploadBox.innerHTML = `
          <div style="position:relative; width:100%; height:100%;">
            <img src="${e.target.result}" 
              style="width:100%; height:100%; object-fit:cover; border-radius:10px;" />

            <div style="
              position:absolute;
              bottom:10px;
              left:50%;
              transform:translateX(-50%);
              background:rgba(0,0,0,0.6);
              color:white;
              padding:5px 10px;
              border-radius:6px;
              font-size:12px;
            ">
              Change Photo
            </div>
          </div>
        `;
      };

      reader.readAsDataURL(file);
    });

    // =========================
    // CANCEL
    // =========================
    document.getElementById('btnCancel')
      .addEventListener('click', () => {
        window.location.hash = '#/';
      });

    // =========================
    // POST API
    // =========================
    document.getElementById('btnPost')
      .addEventListener('click', async () => {

        const desc = document.getElementById('description').value;
        const lat = document.getElementById('latVal').innerText;
        const lon = document.getElementById('lngVal').innerText;
        const file = fileInput.files[0];

        if (!desc) {
          alert('Isi deskripsi dulu!');
          return;
        }

        if (!file) {
          alert('Upload foto dulu!');
          return;
        }

        const formData = new FormData();
        formData.append('description', desc);
        formData.append('photo', file);
        formData.append('lat', lat);
        formData.append('lon', lon);

        const result = await addNewStory(formData);

        if (result.error) {
          alert(result.message);
          return;
        }

        if (result.offline) {
          alert('Disimpan offline, akan dikirim saat online');
        } else {
          alert('Story berhasil dikirim!');
        }

        window.location.hash = '#/';
      });
  }
}