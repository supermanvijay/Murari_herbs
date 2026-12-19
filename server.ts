import 'dotenv/config';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  createCustomerOrder,
  deleteAdminCampaign,
  deleteAdminProduct,
  deleteAllAdminProducts,
  getAdminSettings,
  getAllAdminOrders,
  getOrCreateUser,
  getStorefrontData,
  lookupPublicOrders,
  restoreDefaultCatalogProducts,
  updateAdminOrderStatus,
  updateAdminSettings,
  upsertAdminCampaign,
  upsertAdminProduct,
} from './src/db/storeRepo.ts';
import {
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

const PORT = 3000;

function sendRouteError(res: Response, error: unknown, defaultStatus = 400) {
  const message =
    error instanceof Error && error.message
      ? error.message
      : 'Request could not be processed.';
  const status = message.includes('already exists')
    ? 409
    : message.includes('not found')
    ? 404
    : message.includes('Database') || message.includes('Failed to')
    ? 500
    : defaultStatus;
  res.status(status).json({ error: message });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Public Storefront Payload (settings + products + campaigns)
  app.get('/api/storefront', async (_req: Request, res: Response) => {
    try {
      res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate'
      );
      res.setHeader('Pragma', 'no-cache');
      const data = await getStorefrontData();
      res.json(data);
    } catch (error) {
      sendRouteError(res, error, 500);
    }
  });

  // Public Order Creation (recomputes prices & shipping strictly from Cloud SQL)
  app.post('/api/orders', async (req: Request, res: Response) => {
    try {
      const order = await createCustomerOrder({
        items: req.body?.items ?? [],
        address: req.body?.address,
        paymentMethod: req.body?.paymentMethod,
        promoCode: req.body?.promoCode,
      });
      res.status(201).json({ order });
    } catch (error) {
      sendRouteError(res, error, 400);
    }
  });

  // Public Order Lookup by exact Order ID or exact 10-digit phone
  app.get('/api/orders/lookup', async (req: Request, res: Response) => {
    try {
      const query = typeof req.query.q === 'string' ? req.query.q : '';
      const orders = await lookupPublicOrders(query);
      res.json({ orders });
    } catch (error) {
      sendRouteError(res, error, 500);
    }
  });

  // Admin Session Check (returns { user, isAdmin } for signed-in Google account)
  app.get(
    '/api/admin/session',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const email = req.user?.email ?? '';
        const uid = req.user?.uid ?? '';
        if (!email || !uid || req.user?.email_verified === false) {
          res.json({ isAdmin: false, email: email || null });
          return;
        }
        const dbUser = await getOrCreateUser(uid, email);
        res.json({
          isAdmin: dbUser.role === 'admin',
          email: dbUser.email,
        });
      } catch (error) {
        sendRouteError(res, error, 500);
      }
    }
  );

  // Admin Full Workspace Overview
  app.get(
    '/api/admin/overview',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res: Response) => {
      try {
        const [storefront, fullSettings, orders] = await Promise.all([
          getStorefrontData(),
          getAdminSettings(),
          getAllAdminOrders(),
        ]);
        res.json({
          settings: fullSettings,
          products: storefront.products,
          campaigns: storefront.campaigns,
          orders,
        });
      } catch (error) {
        sendRouteError(res, error, 500);
      }
    }
  );

  // Admin Products CRUD
  app.post(
    '/api/admin/products',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const product = await upsertAdminProduct(req.body ?? {});
        res.status(201).json({ product });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  app.put(
    '/api/admin/products/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const product = await upsertAdminProduct(req.body ?? {}, req.params.id);
        res.json({ product });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  app.delete(
    '/api/admin/products/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        await deleteAdminProduct(req.params.id);
        res.json({ ok: true });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  app.delete(
    '/api/admin/products',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res: Response) => {
      try {
        await deleteAllAdminProducts();
        res.json({ ok: true });
      } catch (error) {
        sendRouteError(res, error, 500);
      }
    }
  );

  app.post(
    '/api/admin/products/restore',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res: Response) => {
      try {
        const count = await restoreDefaultCatalogProducts();
        res.json({ ok: true, count });
      } catch (error) {
        sendRouteError(res, error, 500);
      }
    }
  );

  // Admin Campaigns (Recent Posts Ads) CRUD
  app.post(
    '/api/admin/campaigns',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const campaign = await upsertAdminCampaign(req.body ?? {});
        res.status(201).json({ campaign });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  app.put(
    '/api/admin/campaigns/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const campaign = await upsertAdminCampaign(req.body ?? {}, req.params.id);
        res.json({ campaign });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  app.delete(
    '/api/admin/campaigns/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        await deleteAdminCampaign(req.params.id);
        res.json({ ok: true });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  // Admin Store Settings, About Copy, Promos, Admin Emails
  app.put(
    '/api/admin/settings',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const settings = await updateAdminSettings(req.body ?? {});
        res.json({ settings });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  // Admin Orders Status Management
  app.get(
    '/api/admin/orders',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res: Response) => {
      try {
        const orders = await getAllAdminOrders();
        res.json({ orders });
      } catch (error) {
        sendRouteError(res, error, 500);
      }
    }
  );

  app.patch(
    '/api/admin/orders/:orderId',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const order = await updateAdminOrderStatus(
          req.params.orderId,
          String(req.body?.status ?? '')
        );
        res.json({ order });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  // Vite dev middleware vs Production static assets
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Express server:', err);
  process.exit(1);
});
