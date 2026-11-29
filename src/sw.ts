import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
  PrecacheEntry,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';

interface SwNotificationAction {
  action: string;
  title: string;
}

interface SwNotificationOptions {
  body?: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, unknown>;
  vibrate?: number[];
  renotify?: boolean;
  actions?: SwNotificationAction[];
}

interface SwWindowClient {
  url: string;
  focused?: boolean;
  focus: () => Promise<SwWindowClient>;
  navigate?: (url: string) => Promise<SwWindowClient | null>;
}

interface SwExtendableEvent extends Event {
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwPushEvent extends SwExtendableEvent {
  data?: {
    json: () => unknown;
    text: () => string;
  } | null;
}

interface SwNotificationClickEvent extends SwExtendableEvent {
  notification: {
    data?: { url?: unknown };
    close: () => void;
  };
}

interface SwGlobalScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  location: Location;
  registration: {
    showNotification: (title: string, options?: SwNotificationOptions) => Promise<void>;
  };
  clients: {
    claim: () => Promise<void>;
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SwWindowClient[]>;
    openWindow: (url: string) => Promise<SwWindowClient | null>;
  };
  skipWaiting: () => Promise<void>;
  addEventListener: (type: string, listener: (event: Event) => void) => void;
}

declare global {
  interface Window {
    __WB_MANIFEST: Array<PrecacheEntry | string>;
  }
}

const sw = self as unknown as SwGlobalScope;

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

// Nunca colocar arquivos protegidos (PDF/Áudio) nem APIs privadas em cache offline
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkOnly()
);

// Cache em runtime para imagens estáticas do portal e ativos não empacotados (/src/assets/*)
registerRoute(
  ({ request, url }) =>
    request.destination === 'image' &&
    url.origin === sw.location.origin &&
    (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/src/assets/')),
  new StaleWhileRevalidate({
    cacheName: 'portal-images-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

// Fallback SPA offline para navegação, preservando rotas /api/* e arquivos diretos
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//, /\/[^/?]+\.[^/]+$/],
  })
);

// Cache de fontes Google
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

sw.addEventListener('install', () => {
  void sw.skipWaiting();
});

sw.addEventListener('activate', (event) => {
  const extEvent = event as SwExtendableEvent;
  extEvent.waitUntil(sw.clients.claim());
});

sw.addEventListener('message', (event) => {
  const msgEvent = event as MessageEvent<{ type?: string }>;
  if (msgEvent.data && msgEvent.data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

// Recebimento de Notificações Push (Web Push / VAPID)
sw.addEventListener('push', (event) => {
  const pushEvent = event as SwPushEvent;
  let title = 'Atualização do E-book';
  let body = 'Há uma nova mensagem ou atualização disponível na sua Área do Comprador.';
  let targetUrl = '/?acesso=1';
  let tag = 'ebook-push-update';

  if (pushEvent.data) {
    try {
      const parsed = pushEvent.data.json() as {
        title?: unknown;
        body?: unknown;
        url?: unknown;
        tag?: unknown;
      };
      if (typeof parsed.title === 'string' && parsed.title.trim()) {
        title = parsed.title.trim();
      }
      if (typeof parsed.body === 'string' && parsed.body.trim()) {
        body = parsed.body.trim();
      }
      if (typeof parsed.url === 'string' && parsed.url.startsWith('/')) {
        targetUrl = parsed.url;
      }
      if (typeof parsed.tag === 'string' && parsed.tag.trim()) {
        tag = parsed.tag.trim();
      }
    } catch {
      const rawText = pushEvent.data.text();
      if (rawText) {
        body = rawText;
      }
    }
  }

  pushEvent.waitUntil(
    sw.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag,
      renotify: true,
      vibrate: [150, 75, 150],
      data: { url: targetUrl },
    })
  );
});

// Clique na notificação abre diretamente a Área do Comprador na mesma origem
sw.addEventListener('notificationclick', (event) => {
  const clickEvent = event as SwNotificationClickEvent;
  clickEvent.notification.close();

  const rawUrl = clickEvent.notification.data?.url;
  const safePath =
    typeof rawUrl === 'string' && rawUrl.startsWith('/') ? rawUrl : '/?acesso=1';
  const absoluteTarget = new URL(safePath, sw.location.origin).toString();

  clickEvent.waitUntil(
    (async () => {
      const windowClients = await sw.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        if (client.url.startsWith(sw.location.origin)) {
          if (typeof client.navigate === 'function') {
            await client.navigate(absoluteTarget);
          }
          await client.focus();
          return;
        }
      }

      await sw.clients.openWindow(absoluteTarget);
    })()
  );
});
