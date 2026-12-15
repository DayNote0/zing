import { httpRouter } from 'convex/server';
import { auth } from './auth';
import {
  httpBanUser,
  httpDashboard,
  httpListReports,
  httpListUsers,
  httpLogin,
  httpResolveReport,
  httpSetRandomVideo,
  httpUnbanUser,
} from './websiteAdmin';

const http = httpRouter();
auth.addHttpRoutes(http);

const adminRoutes: Array<{
  path: string;
  handler: typeof httpLogin;
}> = [
  { path: '/website-admin/login', handler: httpLogin },
  { path: '/website-admin/dashboard', handler: httpDashboard },
  { path: '/website-admin/users', handler: httpListUsers },
  { path: '/website-admin/reports', handler: httpListReports },
  { path: '/website-admin/ban', handler: httpBanUser },
  { path: '/website-admin/unban', handler: httpUnbanUser },
  { path: '/website-admin/resolve-report', handler: httpResolveReport },
  { path: '/website-admin/set-random-video', handler: httpSetRandomVideo },
];

for (const route of adminRoutes) {
  http.route({ path: route.path, method: 'POST', handler: route.handler });
  http.route({ path: route.path, method: 'OPTIONS', handler: route.handler });
}

export default http;
