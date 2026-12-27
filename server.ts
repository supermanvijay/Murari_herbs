import 'dotenv/config';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  bulkDeleteAdminProducts,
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
  toggleAdminProductActive,
  updateAdminOrderStatus,
  updateAdminSettings,
  upsertAdminCampaign,
  upsertAdminProduct,
} from './src/db/storeRepo.ts';
import {
  isSupabaseAdminConfigured,
  uploadStoreImage,
} from './src/lib/supabaseAdmin.ts';
import {
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

function detectImageType(
  buffer: Buffer
): { contentType: string; ext: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { contentType: 'image/jpeg', ext: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { contentType: 'image/png', ext: 'png' };
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return { contentType: 'image/gif', ext: 'gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { contentType: 'image/webp', ext: 'webp' };
  }
  return null;
}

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

  // Route-scoped larger JSON parser strictly for authenticated gallery image uploads
  app.post(
    '/api/admin/upload-image',
    express.json({ limit: '8mb' }),
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        if (!isSupabaseAdminConfigured()) {
          res.status(503).json({
            error:
              'Supabase Storage is not configured. Please add SUPABASE_URL and SUPABASE_SECRET_KEY in Secrets.',
          });
          return;
        }

        const rawBase64 = String(req.body?.dataBase64 ?? '').trim();
        const cleanedBase64 = rawBase64.includes(',')
          ? rawBase64.split(',')[1]
          : rawBase64;
        if (!cleanedBase64) {
          res.status(400).json({ error: 'No image data provided.' });
          return;
        }

        const buffer = Buffer.from(cleanedBase64, 'base64');
        const MAX_BYTES = 4 * 1024 * 1024;
        if (buffer.length === 0 || buffer.length > MAX_BYTES) {
          res.status(400).json({
            error: 'Image must be smaller than 4 MB.',
          });
          return;
        }

        const detected = detectImageType(buffer);
        if (!detected) {
          res.status(400).json({
            error: 'Unsupported image format. Please choose JPG, PNG, WebP, or GIF.',
          });
          return;
        }

        const folder =
          req.body?.folder === 'campaigns' ? 'campaigns' : 'products';
        const url = await uploadStoreImage(
          buffer,
          detected.contentType,
          detected.ext,
          folder
        );
        res.status(201).json({ url });
      } catch (error) {
        sendRouteError(res, error, 500);
      }
    }
  );

  app.use(express.json({ limit: '1mb' }));

  // Prevent browser/CDN caching on all API endpoints so live updates arrive immediately
  app.use('/api', (_req, res, next) => {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate'
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // Public runtime Supabase config (publishable/anon key only — never exposes secret key)
  app.get('/api/public-config', (_req: Request, res: Response) => {
    const rawUrl = (
      process.env.VITE_SUPABASE_URL ||
      process.env.SUPABASE_URL ||
      ''
    )
      .trim()
      .replace(/\/rest\/v1\/?$/i, '')
      .replace(/\/+$/, '');
    const rawKey = (
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      ''
    ).trim();
    const safeKey = rawKey.startsWith('sb_secret_') ? '' : rawKey;
    res.json({
      supabaseUrl: rawUrl,
      supabasePublishableKey: safeKey,
    });
  });

  // Public Storefront Payload (settings + products + campaigns)
  app.get('/api/storefront', async (_req: Request, res: Response) => {
    try {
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

  // Admin Session Check (returns { email, isAdmin } for signed-in Supabase Auth user)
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
        res.setHeader('Cache-Control', 'no-store');
        const [storefront, fullSettings, orders] = await Promise.all([
          getStorefrontData({ includeHidden: true }),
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

  app.patch(
    '/api/admin/products/:id/active',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const product = await toggleAdminProductActive(
          req.params.id,
          Boolean(req.body?.isActive)
        );
        res.json({ product });
      } catch (error) {
        sendRouteError(res, error, 400);
      }
    }
  );

  app.post(
    '/api/admin/products/bulk-delete',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
        const count = await bulkDeleteAdminProducts(ids);
        res.json({ ok: true, count });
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
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate'
      );
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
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
