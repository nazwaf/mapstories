import { getAllStories } from '../../data/story-api';

export default class MapPage {
  async render() {
    return `<div id="map" style="height:500px"></div>`;
  }

  async afterRender() {
    const map = L.map('map').setView([-6.2088, 106.8456], 5);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png')
      .addTo(map);

    const result = await getAllStories({ location: 1 });

    if (!result.error) {
      result.listStory.forEach(story => {
        if (story.lat && story.lon) {
          L.marker([story.lat, story.lon])
            .addTo(map)
            .bindPopup(`<b>${story.name}</b><br>${story.description}`);
        }
      });
    }
  }
}