export interface Route {
  path: string;
  label: string;
  pageFile: string;
}

export const routes: Route[] = [
  { path: '/', label: 'Home', pageFile: 'HomePage' },
  { path: '/network', label: 'Global Network', pageFile: 'GlobalNetworkPage' },
  { path: '/global-network', label: 'Global Network', pageFile: 'GlobalNetworkPage' },
];
