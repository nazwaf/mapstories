import HomePage from '../pages/home/home-page';
import MapPage from '../pages/map/map-page';
import BookmarkPage from '../pages/bookmark/bookmark-page';
import DetailPage from '../pages/detail/detail-page';
import AddStoryPage from '../pages/add/add-story-page';
import LoginPage from '../pages/login/login-page';
import RegisterPage from '../pages/register/register-page';

const routes = {
  '/': HomePage,
  '/map': MapPage,
  '/bookmark': BookmarkPage,
  '/detail': DetailPage,
  '/add': AddStoryPage,
'/login': LoginPage,
'/register': RegisterPage,
};

export default routes;