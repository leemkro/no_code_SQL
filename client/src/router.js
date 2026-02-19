import { createRouter, createWebHistory } from 'vue-router';
import Dashboard from './views/Dashboard.vue';
import Connections from './views/Connections.vue';
import History from './views/History.vue';
import Reports from './views/Reports.vue';

const routes = [
  { path: '/', name: 'Dashboard', component: Dashboard },
  { path: '/connections', name: 'Connections', component: Connections },
  { path: '/history', name: 'History', component: History },
  { path: '/reports', name: 'Reports', component: Reports },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
