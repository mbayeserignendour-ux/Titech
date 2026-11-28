import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  categories,
  communityPosts,
  newsletterSubscribers,
  orderItems,
  orders,
  products,
  promoCodes,
  reviews,
  storeSettings,
  users,
  wishlists,
} from './src/db/schema.ts';
import { DEFAULT_SETTINGS, seedDatabaseIfEmpty } from './src/db/seed.ts';
import {
  hashPassword,
  isSafeHttpOrLocalPath,
  signSessionToken,
  verifyPassword,
} from './src/lib/security.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import { initiateSenegalPayment } from './src/services/payments.ts';

const isVercel = process.env.VERCEL === '1';
const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = isVercel
  ? '/tmp/uploads'
  : path.resolve(process.cwd(), 'uploads');
try {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch {
  // Ignore if filesystem is read-only
}

let seedPromise: Promise<void> | null = null;
function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedDatabaseIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

const storage = isVercel
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
      filename: (_req, file, cb) => {
        const extMap: Record<string, string> = {
          'image/jpeg': '.jpg',
          'image/png': '.png',
          'image/webp': '.webp',
        };
        const ext = extMap[file.mimetype] || '.jpg';
        const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
        cb(null, safeName);
      },
    });

const upload = multer({
  storage,
  limits: { fileSize: isVercel ? 2 * 1024 * 1024 : 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format de fichier non autorisé (JPEG, PNG ou WebP uniquement).'));
    }
  },
});

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

async function getGeneralSettings() {
  const rows = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.key, 'general'))
    .limit(1);
  if (!rows[0]) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...(rows[0].valueJson as Record<string, unknown>) };
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Lazy seed on API requests (no top-level DB probe at startup)
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await ensureSeeded();
    next();
  } catch (err) {
    console.error('Database initialization error:', err);
    res.status(503).json({
      error: 'Service temporairement indisponible. Réessayez dans un instant.',
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'titech-ecommerce' });
});

// ---------------- PUBLIC SETTINGS & CATALOG ----------------

app.get('/api/settings', async (_req, res) => {
  try {
    const settings = await getGeneralSettings();
    res.json(settings);
  } catch (err) {
    console.error('Error fetching settings:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des paramètres.' });
  }
});

app.get('/api/categories', async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(categories.sortOrder, categories.id);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des catégories.' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const categorySlug =
      typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const brand = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';
    const minPrice = Number(req.query.minPrice) || 0;
    const maxPrice = Number(req.query.maxPrice) || 0;
    const inStock = req.query.inStock === 'true';
    const promo = req.query.promo === 'true';
    const featured = req.query.featured === 'true';
    const bestSeller = req.query.bestSeller === 'true';
    const isNew = req.query.isNew === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popular';

    const conditions = [eq(products.isPublished, true)];

    if (categorySlug) {
      const catRows = await db
        .select()
        .from(categories)
        .where(eq(categories.slug, categorySlug))
        .limit(1);
      if (catRows[0]) {
        conditions.push(eq(products.categoryId, catRows[0].id));
      } else {
        return res.json([]);
      }
    }

    if (q) {
      const pattern = `%${q}%`;
      const qCond = or(
        ilike(products.name, pattern),
        ilike(products.brand, pattern),
        ilike(products.sku, pattern),
        ilike(products.description, pattern)
      );
      if (qCond) conditions.push(qCond);
    }

    if (brand) {
      conditions.push(ilike(products.brand, `%${brand}%`));
    }
    if (minPrice > 0) {
      conditions.push(sql`${products.price} >= ${minPrice}`);
    }
    if (maxPrice > 0) {
      conditions.push(sql`${products.price} <= ${maxPrice}`);
    }
    if (inStock) {
      conditions.push(sql`${products.stock} > 0`);
    }
    if (promo) {
      conditions.push(sql`${products.oldPrice} IS NOT NULL AND ${products.oldPrice} > ${products.price}`);
    }
    if (featured) {
      conditions.push(eq(products.isFeatured, true));
    }
    if (bestSeller) {
      conditions.push(eq(products.isBestSeller, true));
    }
    if (isNew) {
      conditions.push(eq(products.isNew, true));
    }

    let orderByClause = desc(products.salesCount);
    if (sort === 'price_asc') orderByClause = sql`${products.price} ASC`;
    else if (sort === 'price_desc') orderByClause = sql`${products.price} DESC`;
    else if (sort === 'newest') orderByClause = desc(products.createdAt);

    const rows = await db
      .select({
        id: products.id,
        sku: products.sku,
        slug: products.slug,
        name: products.name,
        brand: products.brand,
        categoryId: products.categoryId,
        price: products.price,
        oldPrice: products.oldPrice,
        stock: products.stock,
        description: products.description,
        specsJson: products.specsJson,
        imagesJson: products.imagesJson,
        isPublished: products.isPublished,
        isFeatured: products.isFeatured,
        isBestSeller: products.isBestSeller,
        isNew: products.isNew,
        salesCount: products.salesCount,
        ratingAvg: products.ratingAvg,
        createdAt: products.createdAt,
        categoryName: categories.name,
        categorySlug: categories.slug,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(orderByClause);

    res.json(rows);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des produits.' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const slugParam = String(req.params.slug || '').trim();
    const rows = await db
      .select({
        id: products.id,
        sku: products.sku,
        slug: products.slug,
        name: products.name,
        brand: products.brand,
        categoryId: products.categoryId,
        price: products.price,
        oldPrice: products.oldPrice,
        stock: products.stock,
        description: products.description,
        specsJson: products.specsJson,
        imagesJson: products.imagesJson,
        isPublished: products.isPublished,
        isFeatured: products.isFeatured,
        isBestSeller: products.isBestSeller,
        isNew: products.isNew,
        salesCount: products.salesCount,
        ratingAvg: products.ratingAvg,
        createdAt: products.createdAt,
        categoryName: categories.name,
        categorySlug: categories.slug,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.slug, slugParam), eq(products.isPublished, true)))
      .limit(1);

    const product = rows[0];
    if (!product) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }

    const productReviews = await db
      .select()
      .from(reviews)
      .where(eq(reviews.productId, product.id))
      .orderBy(desc(reviews.createdAt));

    const similar = await db
      .select({
        id: products.id,
        sku: products.sku,
        slug: products.slug,
        name: products.name,
        brand: products.brand,
        categoryId: products.categoryId,
        price: products.price,
        oldPrice: products.oldPrice,
        stock: products.stock,
        imagesJson: products.imagesJson,
        isNew: products.isNew,
        isBestSeller: products.isBestSeller,
        ratingAvg: products.ratingAvg,
        categoryName: categories.name,
        categorySlug: categories.slug,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          eq(products.isPublished, true),
          sql`${products.id} != ${product.id}`,
          product.categoryId
            ? eq(products.categoryId, product.categoryId)
            : sql`true`
        )
      )
      .limit(4);

    res.json({ product, reviews: productReviews, similar });
  } catch (err) {
    console.error('Error fetching product detail:', err);
    res.status(500).json({ error: 'Erreur lors du chargement du produit.' });
  }
});

app.get('/api/community', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: communityPosts.id,
        customerName: communityPosts.customerName,
        customerRole: communityPosts.customerRole,
        city: communityPosts.city,
        caption: communityPosts.caption,
        imageUrl: communityPosts.imageUrl,
        productId: communityPosts.productId,
        createdAt: communityPosts.createdAt,
        productName: products.name,
        productSlug: products.slug,
        productPrice: products.price,
        productBrand: products.brand,
        productImages: products.imagesJson,
      })
      .from(communityPosts)
      .leftJoin(products, eq(communityPosts.productId, products.id))
      .where(eq(communityPosts.isPublished, true))
      .orderBy(desc(communityPosts.id));
    res.json(rows);
  } catch (err) {
    console.error('Error fetching community posts:', err);
    res.status(500).json({ error: 'Erreur lors du chargement de Titech Community.' });
  }
});

app.get('/api/reviews', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        authorName: reviews.authorName,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        productName: products.name,
        productSlug: products.slug,
        productBrand: products.brand,
        productImages: products.imagesJson,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .where(eq(products.isPublished, true))
      .orderBy(desc(reviews.createdAt))
      .limit(24);

    const totalReviews = rows.length;
    const averageRating =
      totalReviews > 0
        ? (
            rows.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(1)
        : '4.9';

    res.json({ reviews: rows, totalReviews, averageRating });
  } catch (err) {
    console.error('Error fetching reviews:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des avis.' });
  }
});

app.post('/api/promo/validate', async (req, res) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal) || 0;
    if (!code) {
      return res.status(400).json({ error: 'Veuillez saisir un code promo.' });
    }

    const rows = await db
      .select()
      .from(promoCodes)
      .where(and(eq(promoCodes.code, code), eq(promoCodes.isActive, true)))
      .limit(1);

    const promo = rows[0];
    if (!promo) {
      return res.status(404).json({ error: 'Code promotionnel invalide ou expiré.' });
    }
    if (subtotal < promo.minOrderAmount) {
      return res.status(400).json({
        error: `Montant minimum de ${promo.minOrderAmount.toLocaleString('fr-FR')} FCFA requis pour ce code.`,
      });
    }

    const discountAmount = Math.round((subtotal * promo.discountPercent) / 100);
    res.json({
      code: promo.code,
      discountPercent: promo.discountPercent,
      discountAmount,
    });
  } catch (err) {
    console.error('Promo validation error:', err);
    res.status(500).json({ error: 'Erreur de validation du code promo.' });
  }
});

app.post('/api/newsletter', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Adresse e-mail invalide.' });
    }
    await db
      .insert(newsletterSubscribers)
      .values({ email })
      .onConflictDoNothing();
    res.json({ ok: true, message: 'Inscription confirmée à la newsletter TITECH.' });
  } catch (err) {
    console.error('Newsletter error:', err);
    res.status(500).json({ error: "Erreur lors de l'inscription." });
  }
});

// ---------------- AUTHENTICATION (CUSTOMER & ADMIN) ----------------

app.post('/api/auth/register', async (req, res) => {
  try {
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const address = String(req.body?.address || '').trim();
    const city = String(req.body?.city || 'Thiès').trim();
    const password = String(req.body?.password || '');

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: 'Nom complet requis.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Adresse e-mail invalide.' });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
    }

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing[0]) {
      return res
        .status(409)
        .json({ error: 'Un compte existe déjà avec cette adresse e-mail.' });
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: `local_${crypto.randomUUID()}`,
        email,
        fullName,
        phone,
        address,
        city,
        passwordHash: hashPassword(password),
        role: 'customer',
        isActive: true,
        mustChangePassword: false,
      })
      .returning();

    const user = inserted[0];
    const token = signSessionToken({
      userId: user.id,
      uid: user.uid,
      role: user.role,
      email: user.email,
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address,
        city: user.city,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: "Erreur lors de l'inscription." });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail et mot de passe requis.' });
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const user = rows[0];
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Identifiants incorrects.' });
    }
    if (!user.isActive) {
      return res
        .status(403)
        .json({ error: 'Ce compte client a été désactivé par un administrateur.' });
    }

    const token = signSessionToken({
      userId: user.id,
      uid: user.uid,
      role: user.role,
      email: user.email,
    });

    res.json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address,
        city: user.city,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Erreur lors de la connexion.' });
  }
});

app.post('/api/auth/firebase', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: req.authUser });
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: req.authUser });
});

app.put('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const fullName = String(req.body?.fullName || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const address = String(req.body?.address || '').trim();
    const city = String(req.body?.city || '').trim();

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: 'Nom complet requis.' });
    }

    const updated = await db
      .update(users)
      .set({ fullName, phone, address, city })
      .where(eq(users.id, userId))
      .returning();

    const u = updated[0];
    res.json({
      user: {
        id: u.id,
        uid: u.uid,
        email: u.email,
        username: u.username,
        fullName: u.fullName,
        phone: u.phone,
        address: u.address,
        city: u.city,
        role: u.role,
        mustChangePassword: u.mustChangePassword,
      },
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du profil.' });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (newPassword.length < 8) {
      return res.status(400).json({
        error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.',
      });
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const user = rows[0];
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable.' });

    if (user.passwordHash) {
      if (!verifyPassword(currentPassword, user.passwordHash)) {
        return res
          .status(401)
          .json({ error: 'Mot de passe actuel incorrect.' });
      }
      if (currentPassword === newPassword) {
        return res.status(400).json({
          error: 'Le nouveau mot de passe doit être différent de l’ancien.',
        });
      }
    }

    const updated = await db
      .update(users)
      .set({
        passwordHash: hashPassword(newPassword),
        mustChangePassword: false,
      })
      .where(eq(users.id, userId))
      .returning();

    const u = updated[0];
    res.json({
      ok: true,
      user: {
        id: u.id,
        uid: u.uid,
        email: u.email,
        username: u.username,
        fullName: u.fullName,
        phone: u.phone,
        address: u.address,
        city: u.city,
        role: u.role,
        mustChangePassword: u.mustChangePassword,
      },
    });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Erreur lors du changement de mot de passe.' });
  }
});

app.post('/api/admin/login', async (req, res) => {
  try {
    const identifier = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      return res
        .status(400)
        .json({ error: "Nom d'utilisateur et mot de passe requis." });
    }

    const rows = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.role, 'admin'),
          or(eq(users.username, identifier), eq(users.email, identifier))
        )
      )
      .limit(1);

    const admin = rows[0];
    if (!admin || !admin.passwordHash || !verifyPassword(password, admin.passwordHash)) {
      return res.status(401).json({ error: 'Identifiants administrateur invalides.' });
    }
    if (!admin.isActive) {
      return res.status(403).json({ error: 'Compte administrateur désactivé.' });
    }

    const token = signSessionToken({
      userId: admin.id,
      uid: admin.uid,
      role: admin.role,
      email: admin.email,
    });

    res.json({
      token,
      user: {
        id: admin.id,
        uid: admin.uid,
        email: admin.email,
        username: admin.username,
        fullName: admin.fullName,
        role: admin.role,
        mustChangePassword: admin.mustChangePassword,
      },
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Erreur de connexion administrateur.' });
  }
});

// ---------------- WISHLIST, REVIEWS & CUSTOMER ORDERS ----------------

app.get('/api/wishlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const rows = await db
      .select({
        wishlistId: wishlists.id,
        product: products,
      })
      .from(wishlists)
      .innerJoin(products, eq(wishlists.productId, products.id))
      .where(eq(wishlists.userId, userId))
      .orderBy(desc(wishlists.createdAt));

    res.json(rows.map((r) => r.product));
  } catch (err) {
    console.error('Wishlist fetch error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des favoris.' });
  }
});

app.post('/api/wishlist/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const productId = Number(req.body?.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Produit invalide.' });
    }

    const existing = await db
      .select()
      .from(wishlists)
      .where(and(eq(wishlists.userId, userId), eq(wishlists.productId, productId)))
      .limit(1);

    if (existing[0]) {
      await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
      return res.json({ saved: false });
    }

    await db.insert(wishlists).values({ userId, productId });
    res.json({ saved: true });
  } catch (err) {
    console.error('Wishlist toggle error:', err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour des favoris.' });
  }
});

app.post('/api/products/:id/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const productId = Number(req.params.id);
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));
    const comment = String(req.body?.comment || '').trim();

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Produit invalide.' });
    }
    if (comment.length < 5) {
      return res
        .status(400)
        .json({ error: 'Votre avis doit contenir au moins 5 caractères.' });
    }

    const inserted = await db
      .insert(reviews)
      .values({
        productId,
        userId: req.authUser!.id,
        authorName: req.authUser!.fullName,
        rating,
        comment,
      })
      .returning();

    const allReviews = await db
      .select()
      .from(reviews)
      .where(eq(reviews.productId, productId));
    const avg =
      allReviews.reduce((acc, r) => acc + r.rating, 0) /
      Math.max(1, allReviews.length);

    await db
      .update(products)
      .set({ ratingAvg: avg.toFixed(1) })
      .where(eq(products.id, productId));

    res.status(201).json(inserted[0]);
  } catch (err) {
    console.error('Review submit error:', err);
    res.status(500).json({ error: "Erreur lors de l'envoi de l'avis." });
  }
});

app.get('/api/my-orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    const orderIds = userOrders.map((o) => o.id);
    const items = orderIds.length
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : [];

    const itemsMap = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemsMap.get(item.orderId) || [];
      list.push(item);
      itemsMap.set(item.orderId, list);
    }

    res.json(
      userOrders.map((o) => ({
        ...o,
        items: itemsMap.get(o.id) || [],
      }))
    );
  } catch (err) {
    console.error('My orders error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement de vos commandes.' });
  }
});

// ---------------- ORDER CHECKOUT, TRACKING & PAYMENT WEBHOOKS ----------------

app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const customerName = String(req.body?.customerName || '').trim();
    const customerPhone = String(req.body?.customerPhone || '').trim();
    const customerEmail = String(req.body?.customerEmail || '').trim().toLowerCase();
    const shippingAddress = String(req.body?.shippingAddress || '').trim();
    const city = String(req.body?.city || '').trim();
    const deliveryMethod = String(req.body?.deliveryMethod || 'standard_thies');
    const paymentMethod = String(req.body?.paymentMethod || 'cash_on_delivery') as
      | 'cash_on_delivery'
      | 'wave'
      | 'orange_money'
      | 'free_money';
    const promoCodeInput = String(req.body?.promoCode || '').trim().toUpperCase();
    const notes = String(req.body?.notes || '').trim();
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!customerName || !customerPhone || !customerEmail || !shippingAddress || !city) {
      return res.status(400).json({
        error: 'Veuillez remplir tous les champs de livraison obligatoires.',
      });
    }
    if (!['cash_on_delivery', 'wave', 'orange_money', 'free_money'].includes(paymentMethod)) {
      return res.status(400).json({ error: 'Moyen de paiement non supporté.' });
    }
    if (rawItems.length === 0) {
      return res.status(400).json({ error: 'Votre panier est vide.' });
    }

    const settings = await getGeneralSettings();
    const shippingFeesMap = (settings.shippingFees || {}) as Record<string, number>;
    const shippingFee =
      typeof shippingFeesMap[deliveryMethod] === 'number'
        ? shippingFeesMap[deliveryMethod]
        : 2000;

    const appBaseUrl =
      process.env.APP_URL?.trim() ||
      `${req.protocol}://${req.get('host') || 'localhost:3000'}`;

    const result = await db.transaction(async (tx) => {
      const productIds = rawItems
        .map((i: { productId?: number }) => Number(i.productId))
        .filter((id: number) => Number.isInteger(id) && id > 0);

      if (productIds.length === 0) {
        throw new Error('INVALID_CART_ITEMS');
      }

      const dbProducts = await tx
        .select()
        .from(products)
        .where(and(inArray(products.id, productIds), eq(products.isPublished, true)));

      const prodMap = new Map(dbProducts.map((p) => [p.id, p]));
      let subtotal = 0;
      const verifiedItems: {
        productId: number;
        productName: string;
        productSku: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }[] = [];

      for (const item of rawItems as { productId: number; quantity: number }[]) {
        const pid = Number(item.productId);
        const qty = Math.max(1, Math.min(50, Math.round(Number(item.quantity) || 1)));
        const prod = prodMap.get(pid);
        if (!prod) {
          throw new Error('PRODUCT_NOT_FOUND');
        }
        if (prod.stock < qty) {
          throw new Error(`INSUFFICIENT_STOCK:${prod.name}`);
        }

        const lineTotal = prod.price * qty;
        subtotal += lineTotal;
        verifiedItems.push({
          productId: prod.id,
          productName: prod.name,
          productSku: prod.sku,
          unitPrice: prod.price,
          quantity: qty,
          lineTotal,
        });
      }

      let discountAmount = 0;
      let appliedPromoCode: string | null = null;
      if (promoCodeInput) {
        const promoRows = await tx
          .select()
          .from(promoCodes)
          .where(
            and(eq(promoCodes.code, promoCodeInput), eq(promoCodes.isActive, true))
          )
          .limit(1);
        const promo = promoRows[0];
        if (promo && subtotal >= promo.minOrderAmount) {
          discountAmount = Math.round((subtotal * promo.discountPercent) / 100);
          appliedPromoCode = promo.code;
        }
      }

      // Free shipping at Thiès/Dakar over 500,000 FCFA
      const finalShippingFee =
        subtotal >= 500000 &&
        ['standard_thies', 'express_dakar', 'pickup_thies'].includes(deliveryMethod)
          ? 0
          : shippingFee;

      const total = Math.max(0, subtotal - discountAmount + finalShippingFee);
      const orderNumber = `TT-${new Date().getFullYear()}-${Math.floor(
        100000 + Math.random() * 900000
      )}`;

      const paymentInit = await initiateSenegalPayment({
        orderNumber,
        amountXof: total,
        customerName,
        customerPhone,
        customerEmail,
        paymentMethod,
        appBaseUrl,
      });

      if (!paymentInit.ok) {
        const err = new Error(paymentInit.errorMessage || 'Erreur paiement');
        (err as Error & { code?: string; status?: number }).code =
          paymentInit.errorCode || 'PAYMENT_FAILED';
        (err as Error & { code?: string; status?: number }).status = 422;
        throw err;
      }

      for (const v of verifiedItems) {
        await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${v.quantity}`,
            salesCount: sql`${products.salesCount} + ${v.quantity}`,
          })
          .where(eq(products.id, v.productId));
      }

      const [createdOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: req.authUser?.id || null,
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress,
          city,
          deliveryMethod,
          paymentMethod,
          paymentStatus: paymentInit.gatewayStatus,
          paymentReference: paymentInit.paymentReference || null,
          status: 'pending',
          promoCode: appliedPromoCode,
          discountAmount,
          shippingFee: finalShippingFee,
          subtotal,
          total,
          notes,
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          verifiedItems.map((v) => ({
            orderId: createdOrder.id,
            ...v,
          }))
        )
        .returning();

      return {
        order: { ...createdOrder, items: insertedItems },
        redirectUrl: paymentInit.redirectUrl || null,
      };
    });

    res.status(201).json(result);
  } catch (err) {
    const error = err as Error & { code?: string; status?: number };
    if (error.status === 422) {
      return res.status(422).json({
        error: error.message,
        code: error.code,
      });
    }
    if (error.message.startsWith('INSUFFICIENT_STOCK:')) {
      return res.status(409).json({
        error: `Stock insuffisant pour : ${error.message.split(':')[1]}`,
      });
    }
    if (error.message === 'PRODUCT_NOT_FOUND' || error.message === 'INVALID_CART_ITEMS') {
      return res.status(400).json({ error: 'Un ou plusieurs articles ne sont plus disponibles.' });
    }
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Erreur lors de la création de la commande.' });
  }
});

app.get('/api/orders/track', async (req, res) => {
  try {
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const contact = String(req.query.contact || '').trim().toLowerCase();

    if (!orderNumber) {
      return res.status(400).json({ error: 'Numéro de commande requis.' });
    }

    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    const order = rows[0];
    if (!order) {
      return res.status(404).json({ error: 'Commande introuvable.' });
    }

    // Basic contact verification when querying publicly
    if (contact) {
      const cleanPhone = order.customerPhone.replace(/\s+/g, '');
      const cleanContact = contact.replace(/\s+/g, '');
      const matches =
        order.customerEmail.toLowerCase() === contact ||
        cleanPhone.endsWith(cleanContact.slice(-6));
      if (!matches) {
        return res.status(403).json({
          error: "L'e-mail ou le téléphone ne correspond pas à cette commande.",
        });
      }
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    res.json({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      deliveryMethod: order.deliveryMethod,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      shippingAddress: order.shippingAddress,
      city: order.city,
      promoCode: order.promoCode,
      discountAmount: order.discountAmount,
      shippingFee: order.shippingFee,
      subtotal: order.subtotal,
      total: order.total,
      createdAt: order.createdAt,
      items,
    });
  } catch (err) {
    console.error('Track order error:', err);
    res.status(500).json({ error: 'Erreur lors du suivi de commande.' });
  }
});

app.post('/api/payments/webhook/wave', async (req, res) => {
  try {
    const secret = process.env.WAVE_WEBHOOK_SECRET?.trim();
    if (secret) {
      const sig = String(req.headers['wave-signature'] || '');
      const expected = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(req.body || {}))
        .digest('hex');
      if (!sig || !sig.includes(expected)) {
        return res.status(401).json({ error: 'Signature Wave invalide.' });
      }
    }
    const clientRef = String(req.body?.data?.client_reference || '');
    const paymentStatus = String(req.body?.data?.payment_status || '');
    if (clientRef && paymentStatus === 'succeeded') {
      await db
        .update(orders)
        .set({ paymentStatus: 'paid', status: 'confirmed', updatedAt: new Date() })
        .where(eq(orders.orderNumber, clientRef));
    }
    res.json({ received: true });
  } catch (err) {
    console.error('Wave webhook error:', err);
    res.status(500).json({ error: 'Webhook error' });
  }
});

app.post('/api/payments/webhook/orange', async (req, res) => {
  try {
    const orderId = String(req.body?.order_id || '');
    const status = String(req.body?.status || '');
    if (orderId && status === 'SUCCESS') {
      await db
        .update(orders)
        .set({ paymentStatus: 'paid', status: 'confirmed', updatedAt: new Date() })
        .where(eq(orders.orderNumber, orderId));
    }
    res.json({ received: true });
  } catch (err) {
    console.error('Orange webhook error:', err);
    res.status(500).json({ error: 'Webhook error' });
  }
});

app.post('/api/payments/webhook/paytech', async (req, res) => {
  try {
    const ref = String(req.body?.ref_command || '');
    const typeEvent = String(req.body?.type_event || '');
    if (ref && typeEvent === 'sale_complete') {
      await db
        .update(orders)
        .set({ paymentStatus: 'paid', status: 'confirmed', updatedAt: new Date() })
        .where(eq(orders.orderNumber, ref));
    }
    res.json({ received: true });
  } catch (err) {
    console.error('PayTech webhook error:', err);
    res.status(500).json({ error: 'Webhook error' });
  }
});

// ---------------- ADMIN ENDPOINTS ----------------

app.get('/api/admin/stats', requireAdmin, async (_req, res) => {
  try {
    const allOrders = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));
    const allProducts = await db.select().from(products);
    const allCustomers = await db
      .select()
      .from(users)
      .where(eq(users.role, 'customer'));

    const nonCancelled = allOrders.filter((o) => o.status !== 'cancelled');
    const totalRevenue = nonCancelled.reduce((acc, o) => acc + o.total, 0);
    const pendingOrders = allOrders.filter((o) => o.status === 'pending').length;
    const deliveredOrders = allOrders.filter((o) => o.status === 'delivered').length;
    const outOfStockProducts = allProducts.filter((p) => p.stock <= 0).length;

    // 7-day sales chart data
    const salesChart: { label: string; amount: number; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
      });
      const dayOrders = nonCancelled.filter(
        (o) => new Date(o.createdAt).toISOString().slice(0, 10) === dayKey
      );
      salesChart.push({
        label,
        amount: dayOrders.reduce((s, o) => s + o.total, 0),
        count: dayOrders.length,
      });
    }

    const recentOrders = allOrders.slice(0, 8);
    const topProducts = [...allProducts]
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, 6);

    res.json({
      totalRevenue,
      totalOrders: allOrders.length,
      totalCustomers: allCustomers.length,
      totalProducts: allProducts.length,
      outOfStockProducts,
      pendingOrders,
      deliveredOrders,
      salesChart,
      recentOrders,
      topProducts,
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des statistiques.' });
  }
});

app.post(
  '/api/admin/upload',
  requireAdmin,
  upload.array('images', 8),
  (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    const urls = files.map((f) =>
      isVercel && f.buffer
        ? `data:${f.mimetype};base64,${f.buffer.toString('base64')}`
        : `/uploads/${f.filename}`
    );
    res.json({ urls });
  }
);

app.get('/api/admin/products', requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: products.id,
        sku: products.sku,
        slug: products.slug,
        name: products.name,
        brand: products.brand,
        categoryId: products.categoryId,
        price: products.price,
        oldPrice: products.oldPrice,
        stock: products.stock,
        description: products.description,
        specsJson: products.specsJson,
        imagesJson: products.imagesJson,
        isPublished: products.isPublished,
        isFeatured: products.isFeatured,
        isBestSeller: products.isBestSeller,
        isNew: products.isNew,
        salesCount: products.salesCount,
        ratingAvg: products.ratingAvg,
        categoryName: categories.name,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .orderBy(desc(products.id));
    res.json(rows);
  } catch (err) {
    console.error('Admin products error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des produits.' });
  }
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const brand = String(req.body?.brand || '').trim();
    const sku = String(req.body?.sku || '').trim().toUpperCase();
    const categoryId = req.body?.categoryId ? Number(req.body.categoryId) : null;
    const price = Math.max(0, Math.round(Number(req.body?.price) || 0));
    const oldPrice = req.body?.oldPrice
      ? Math.max(0, Math.round(Number(req.body.oldPrice)))
      : null;
    const stock = Math.max(0, Math.round(Number(req.body?.stock) || 0));
    const description = String(req.body?.description || '').trim();
    const isPublished = req.body?.isPublished !== false;
    const isFeatured = Boolean(req.body?.isFeatured);
    const isBestSeller = Boolean(req.body?.isBestSeller);
    const isNew = Boolean(req.body?.isNew);
    const specsJson = Array.isArray(req.body?.specsJson) ? req.body.specsJson : [];
    const imagesJson = Array.isArray(req.body?.imagesJson)
      ? req.body.imagesJson.filter((u: string) => isSafeHttpOrLocalPath(String(u)))
      : [];

    if (!name || !brand || !sku || price <= 0 || !description) {
      return res.status(400).json({
        error: 'Nom, marque, référence SKU, prix et description sont requis.',
      });
    }

    const slug = `${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`;
    const [created] = await db
      .insert(products)
      .values({
        sku,
        slug,
        name,
        brand,
        categoryId,
        price,
        oldPrice,
        stock,
        description,
        specsJson,
        imagesJson,
        isPublished,
        isFeatured,
        isBestSeller,
        isNew,
      })
      .returning();

    res.status(201).json(created);
  } catch (err) {
    console.error('Admin create product error:', err);
    res.status(500).json({ error: 'Erreur lors de la création du produit.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID produit invalide.' });
    }

    const name = String(req.body?.name || '').trim();
    const brand = String(req.body?.brand || '').trim();
    const sku = String(req.body?.sku || '').trim().toUpperCase();
    const categoryId = req.body?.categoryId ? Number(req.body.categoryId) : null;
    const price = Math.max(0, Math.round(Number(req.body?.price) || 0));
    const oldPrice = req.body?.oldPrice
      ? Math.max(0, Math.round(Number(req.body.oldPrice)))
      : null;
    const stock = Math.max(0, Math.round(Number(req.body?.stock) || 0));
    const description = String(req.body?.description || '').trim();
    const isPublished = req.body?.isPublished !== false;
    const isFeatured = Boolean(req.body?.isFeatured);
    const isBestSeller = Boolean(req.body?.isBestSeller);
    const isNew = Boolean(req.body?.isNew);
    const specsJson = Array.isArray(req.body?.specsJson) ? req.body.specsJson : [];
    const imagesJson = Array.isArray(req.body?.imagesJson)
      ? req.body.imagesJson.filter((u: string) => isSafeHttpOrLocalPath(String(u)))
      : [];

    const [updated] = await db
      .update(products)
      .set({
        sku,
        name,
        brand,
        categoryId,
        price,
        oldPrice,
        stock,
        description,
        specsJson,
        imagesJson,
        isPublished,
        isFeatured,
        isBestSeller,
        isNew,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Produit introuvable.' });
    res.json(updated);
  } catch (err) {
    console.error('Admin update product error:', err);
    res.status(500).json({ error: 'Erreur lors de la modification du produit.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID produit invalide.' });
    }
    await db.delete(products).where(eq(products.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Admin delete product error:', err);
    res.status(500).json({ error: 'Erreur lors de la suppression du produit.' });
  }
});

app.get('/api/admin/categories', requireAdmin, async (_req, res) => {
  const rows = await db
    .select()
    .from(categories)
    .orderBy(categories.sortOrder, categories.id);
  res.json(rows);
});

app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    const imageUrl = String(req.body?.imageUrl || '').trim();
    const iconKey = String(req.body?.iconKey || 'camera').trim();
    const sortOrder = Number(req.body?.sortOrder) || 0;
    const isActive = req.body?.isActive !== false;

    if (!name) return res.status(400).json({ error: 'Nom de catégorie requis.' });
    const slug = slugify(name);

    const [created] = await db
      .insert(categories)
      .values({
        name,
        slug,
        description,
        imageUrl: isSafeHttpOrLocalPath(imageUrl) ? imageUrl : '',
        iconKey,
        sortOrder,
        isActive,
      })
      .returning();

    res.status(201).json(created);
  } catch (err) {
    console.error('Admin create category error:', err);
    res.status(500).json({ error: 'Erreur lors de la création de la catégorie.' });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    const imageUrl = String(req.body?.imageUrl || '').trim();
    const iconKey = String(req.body?.iconKey || 'camera').trim();
    const sortOrder = Number(req.body?.sortOrder) || 0;
    const isActive = req.body?.isActive !== false;

    const [updated] = await db
      .update(categories)
      .set({
        name,
        description,
        imageUrl: isSafeHttpOrLocalPath(imageUrl) ? imageUrl : '',
        iconKey,
        sortOrder,
        isActive,
      })
      .where(eq(categories.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Catégorie introuvable.' });
    res.json(updated);
  } catch (err) {
    console.error('Admin update category error:', err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(categories).where(eq(categories.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Admin delete category error:', err);
    res.status(500).json({ error: 'Erreur lors de la suppression.' });
  }
});

app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  try {
    const allOrders = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));

    const orderIds = allOrders.map((o) => o.id);
    const items = orderIds.length
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : [];

    const itemsMap = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemsMap.get(item.orderId) || [];
      list.push(item);
      itemsMap.set(item.orderId, list);
    }

    res.json(
      allOrders.map((o) => ({
        ...o,
        items: itemsMap.get(o.id) || [],
      }))
    );
  } catch (err) {
    console.error('Admin orders error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des commandes.' });
  }
});

app.put('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '');
    const paymentStatus = req.body?.paymentStatus
      ? String(req.body.paymentStatus)
      : undefined;

    const allowedStatuses = [
      'pending',
      'confirmed',
      'preparing',
      'shipped',
      'delivered',
      'cancelled',
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Statut de commande invalide.' });
    }

    const updateData: {
      status: string;
      updatedAt: Date;
      paymentStatus?: string;
    } = {
      status,
      updatedAt: new Date(),
    };
    if (paymentStatus) {
      updateData.paymentStatus = paymentStatus;
    } else if (status === 'delivered') {
      updateData.paymentStatus = 'paid';
    }

    const [updated] = await db
      .update(orders)
      .set(updateData)
      .where(eq(orders.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Commande introuvable.' });
    res.json(updated);
  } catch (err) {
    console.error('Admin order status error:', err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du statut.' });
  }
});

app.get('/api/admin/customers', requireAdmin, async (_req, res) => {
  try {
    const customerRows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        address: users.address,
        city: users.city,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.role, 'customer'))
      .orderBy(desc(users.createdAt));

    const allOrders = await db.select().from(orders);
    const statsByUser = new Map<number, { count: number; spent: number }>();
    for (const o of allOrders) {
      if (o.userId && o.status !== 'cancelled') {
        const cur = statsByUser.get(o.userId) || { count: 0, spent: 0 };
        cur.count += 1;
        cur.spent += o.total;
        statsByUser.set(o.userId, cur);
      }
    }

    res.json(
      customerRows.map((c) => ({
        ...c,
        ordersCount: statsByUser.get(c.id)?.count || 0,
        totalSpent: statsByUser.get(c.id)?.spent || 0,
      }))
    );
  } catch (err) {
    console.error('Admin customers error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement des clients.' });
  }
});

app.put('/api/admin/customers/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const fullName = String(req.body?.fullName || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const address = String(req.body?.address || '').trim();
    const city = String(req.body?.city || '').trim();
    const isActive = Boolean(req.body?.isActive);

    const [updated] = await db
      .update(users)
      .set({ fullName, phone, address, city, isActive })
      .where(and(eq(users.id, id), eq(users.role, 'customer')))
      .returning({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        address: users.address,
        city: users.city,
        isActive: users.isActive,
      });

    if (!updated) return res.status(404).json({ error: 'Client introuvable.' });
    res.json(updated);
  } catch (err) {
    console.error('Admin update customer error:', err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du client.' });
  }
});

app.get('/api/admin/customers/:id/orders', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, id))
      .orderBy(desc(orders.createdAt));
    res.json(rows);
  } catch (err) {
    console.error('Customer orders error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement.' });
  }
});

app.get('/api/admin/promos', requireAdmin, async (_req, res) => {
  const rows = await db.select().from(promoCodes).orderBy(desc(promoCodes.id));
  res.json(rows);
});

app.post('/api/admin/promos', requireAdmin, async (req, res) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const discountPercent = Math.min(90, Math.max(1, Number(req.body?.discountPercent) || 10));
    const minOrderAmount = Math.max(0, Number(req.body?.minOrderAmount) || 0);
    if (!code) return res.status(400).json({ error: 'Code requis.' });

    const [created] = await db
      .insert(promoCodes)
      .values({ code, discountPercent, minOrderAmount, isActive: true })
      .returning();
    res.status(201).json(created);
  } catch (err) {
    console.error('Admin promo create error:', err);
    res.status(500).json({ error: 'Erreur lors de la création du code promo.' });
  }
});

app.put('/api/admin/promos/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const isActive = Boolean(req.body?.isActive);
  const [updated] = await db
    .update(promoCodes)
    .set({ isActive })
    .where(eq(promoCodes.id, id))
    .returning();
  res.json(updated);
});

app.delete('/api/admin/promos/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(promoCodes).where(eq(promoCodes.id, id));
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  try {
    const incoming = req.body && typeof req.body === 'object' ? req.body : {};
    const current = await getGeneralSettings();
    const merged = { ...current, ...incoming };

    await db
      .insert(storeSettings)
      .values({
        key: 'general',
        valueJson: merged,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: { valueJson: merged, updatedAt: new Date() },
      });

    res.json(merged);
  } catch (err) {
    console.error('Admin update settings error:', err);
    res.status(500).json({ error: 'Erreur lors de la sauvegarde des paramètres.' });
  }
});

app.get('/api/admin/community', requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: communityPosts.id,
        customerName: communityPosts.customerName,
        customerRole: communityPosts.customerRole,
        city: communityPosts.city,
        caption: communityPosts.caption,
        imageUrl: communityPosts.imageUrl,
        productId: communityPosts.productId,
        isPublished: communityPosts.isPublished,
        createdAt: communityPosts.createdAt,
        productName: products.name,
      })
      .from(communityPosts)
      .leftJoin(products, eq(communityPosts.productId, products.id))
      .orderBy(desc(communityPosts.id));
    res.json(rows);
  } catch (err) {
    console.error('Admin community error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement.' });
  }
});

app.post('/api/admin/community', requireAdmin, async (req, res) => {
  try {
    const customerName = String(req.body?.customerName || '').trim();
    const customerRole = String(req.body?.customerRole || '').trim();
    const city = String(req.body?.city || 'Thiès').trim();
    const caption = String(req.body?.caption || '').trim();
    const imageUrl = String(req.body?.imageUrl || '').trim();
    const productId = req.body?.productId ? Number(req.body.productId) : null;

    if (!customerName || !customerRole || !caption || !isSafeHttpOrLocalPath(imageUrl)) {
      return res.status(400).json({
        error: 'Nom client, activité, légende et image valide requis.',
      });
    }

    const [created] = await db
      .insert(communityPosts)
      .values({
        customerName,
        customerRole,
        city,
        caption,
        imageUrl,
        productId,
        isPublished: true,
      })
      .returning();

    res.status(201).json(created);
  } catch (err) {
    console.error('Admin create community error:', err);
    res.status(500).json({ error: 'Erreur lors de la création.' });
  }
});

app.delete('/api/admin/community/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(communityPosts).where(eq(communityPosts.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Admin delete community error:', err);
    res.status(500).json({ error: 'Erreur lors de la suppression.' });
  }
});

// ---------------- VITE / STATIC SPA SERVING ----------------

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TITECH server running on http://0.0.0.0:${PORT}`);
  });
}

if (!isVercel) {
  startServer();
}

export default app;
