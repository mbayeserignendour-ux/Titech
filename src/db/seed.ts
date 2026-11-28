import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  categories,
  communityPosts,
  orderItems,
  orders,
  products,
  promoCodes,
  reviews,
  storeSettings,
  users,
} from './schema.ts';
import { hashPassword } from '../lib/security.ts';

// Precomputed scrypt salt:hash for the initial provisional demo account so no plaintext password exists in source.
const INITIAL_ADMIN_SCRYPT_HASH =
  'ba9a2e935ee1b9231a113139eb7d2bd0:3064b45cf6765f62d20ae02f7bedee82d28eefedd80e5b20cf5cf5e6a1ce46eedd7ad7c4c9bec0acb770a9c38bc5effdc05d770e6c4fa8ebab4f71082f76fe80';

const IMG_HERO = '/src/assets/images/hero_titech_studio_1795859596134.jpg';
const IMG_MIRRORLESS = '/src/assets/images/product_mirrorless_camera_1795859596082.jpg';
const IMG_CINEMA = '/src/assets/images/product_cinema_rig_1795859597377.jpg';
const IMG_MIC = '/src/assets/images/product_wireless_mic_1795859596887.jpg';
const IMG_LED = '/src/assets/images/product_led_cob_light_1795859597418.jpg';
const IMG_AUDIO = '/src/assets/images/product_studio_audio_1795859598571.jpg';

export const DEFAULT_SETTINGS = {
  storeName: 'TITECH',
  tagline: "L'excellence audiovisuelle à Thiès & partout au Sénégal",
  address: 'Cité Ouvrière, Thiès, Sénégal',
  phone: '+221 78 440 68 56',
  email: 'toubainnovtech@gmail.com',
  whatsappNumber: '221784406856',
  openingHours: 'Lun - Sam : 09h00 - 19h30',
  currency: 'FCFA',
  deliveryInfo:
    'Livraison le jour même à Thiès, 24h à Dakar et 48h dans toutes les régions du Sénégal. Retrait gratuit en boutique.',
  shippingFees: {
    pickup_thies: 0,
    standard_thies: 2000,
    express_dakar: 4000,
    national_senegal: 6000,
  },
  paymentMethods: {
    cash_on_delivery: true,
    wave: true,
    orange_money: true,
    free_money: true,
  },
  socialLinks: {
    instagram: 'https://instagram.com/titech.sn',
    facebook: 'https://facebook.com/titech.sn',
    youtube: 'https://youtube.com/@titechsenegal',
    tiktok: 'https://tiktok.com/@titech.sn',
  },
  heroBanner: {
    eyebrow: 'Thiès · Sénégal — Équipement Audiovisuel Pro',
    title: 'Capturez chaque détail avec une précision studio.',
    subtitle:
      'Caméras cinéma, boîtiers plein format, micros broadcast, éclairage COB et sonorisation professionnelle disponibles immédiatement à Thiès avec livraison nationale.',
    ctaLabel: 'Découvrir nos produits',
    imageUrl: IMG_HERO,
  },
  promoBanner: {
    enabled: true,
    text: 'Offre Studio 2026 : -10% sur votre première commande avec le code TITECH10 · Livraison gratuite dès 500 000 FCFA à Thiès & Dakar.',
  },
};

export async function seedDatabaseIfEmpty() {
  // 1. Ensure provisional admin account exists
  const existingAdmin = await db
    .select()
    .from(users)
    .where(eq(users.username, 'admin'))
    .limit(1);

  if (!existingAdmin[0]) {
    const envBootstrap = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();
    const passwordHash = envBootstrap
      ? hashPassword(envBootstrap)
      : INITIAL_ADMIN_SCRYPT_HASH;

    await db
      .insert(users)
      .values({
        uid: 'admin-local-root',
        email: 'admin@titech.sn',
        username: 'admin',
        fullName: 'Administrateur TITECH',
        phone: '+221 78 440 68 56',
        address: 'Cité Ouvrière, Thiès, Sénégal',
        city: 'Thiès',
        passwordHash,
        role: 'admin',
        isActive: true,
        mustChangePassword: true,
      })
      .onConflictDoNothing();
  }

  // 2. Ensure store settings exist
  const existingSettings = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.key, 'general'))
    .limit(1);

  if (!existingSettings[0]) {
    await db
      .insert(storeSettings)
      .values({
        key: 'general',
        valueJson: DEFAULT_SETTINGS,
      })
      .onConflictDoNothing();
  }

  // 3. Seed 14 categories if empty
  const [{ value: catCount }] = await db
    .select({ value: count() })
    .from(categories);

  if (Number(catCount) === 0) {
    const seedCategories = [
      {
        slug: 'appareils-photo',
        name: 'Appareils photo',
        description: 'Hybrides plein format, APS-C et boîtiers professionnels.',
        imageUrl: IMG_MIRRORLESS,
        iconKey: 'camera',
        sortOrder: 1,
      },
      {
        slug: 'cameras-video',
        name: 'Caméras vidéo',
        description: 'Caméras cinéma 4K/6K/8K, caméscopes broadcast et rigs.',
        imageUrl: IMG_CINEMA,
        iconKey: 'video',
        sortOrder: 2,
      },
      {
        slug: 'objectifs-optiques',
        name: 'Objectifs et optiques',
        description: 'Optiques cinéma, zooms f/2.8 et focales fixes lumineuses.',
        imageUrl: IMG_MIRRORLESS,
        iconKey: 'aperture',
        sortOrder: 3,
      },
      {
        slug: 'micros-microphones',
        name: 'Micros et microphones',
        description: 'Micros canon, cravates sans fil HF et statiques studio.',
        imageUrl: IMG_MIC,
        iconKey: 'mic',
        sortOrder: 4,
      },
      {
        slug: 'eclairage-projecteurs-led',
        name: 'Éclairage et projecteurs LED',
        description: 'Projecteurs COB bi-colore, panneaux RGBWW et modeleurs.',
        imageUrl: IMG_LED,
        iconKey: 'sun',
        sortOrder: 5,
      },
      {
        slug: 'trepieds-stabilisateurs',
        name: 'Trépieds et stabilisateurs',
        description: 'Gimbals 3 axes motorisés, trépieds carbone et têtes fluides.',
        imageUrl: IMG_CINEMA,
        iconKey: 'move',
        sortOrder: 6,
      },
      {
        slug: 'drones',
        name: 'Drones',
        description: 'Drones cinéma 4K/5.1K homologués et nacelles stabilisées.',
        imageUrl: IMG_HERO,
        iconKey: 'compass',
        sortOrder: 7,
      },
      {
        slug: 'enregistreurs-audio',
        name: 'Enregistreurs audio',
        description: 'Enregistreurs multipistes 32 bits flottant et terrain.',
        imageUrl: IMG_AUDIO,
        iconKey: 'disc',
        sortOrder: 8,
      },
      {
        slug: 'consoles-mixage',
        name: 'Consoles de mixage',
        description: 'Tables de mixage analogiques, numériques et podcast.',
        imageUrl: IMG_AUDIO,
        iconKey: 'sliders',
        sortOrder: 9,
      },
      {
        slug: 'casques-audio',
        name: 'Casques audio',
        description: 'Casques de monitoring fermés et ouverts de référence.',
        imageUrl: IMG_AUDIO,
        iconKey: 'headphones',
        sortOrder: 10,
      },
      {
        slug: 'haut-parleurs-enceintes',
        name: 'Haut-parleurs et enceintes',
        description: 'Enceintes de monitoring studio et sonorisation active.',
        imageUrl: IMG_AUDIO,
        iconKey: 'speaker',
        sortOrder: 11,
      },
      {
        slug: 'accessoires-audiovisuels',
        name: 'Accessoires audiovisuels',
        description: 'Cartes CFexpress, batteries V-Mount, câbles XLR et cages.',
        imageUrl: IMG_MIC,
        iconKey: 'cable',
        sortOrder: 12,
      },
      {
        slug: 'materiel-streaming',
        name: 'Matériel de streaming',
        description: 'Mélangeurs vidéo HDMI/SDI, cartes de capture et régies.',
        imageUrl: IMG_CINEMA,
        iconKey: 'radio',
        sortOrder: 13,
      },
      {
        slug: 'materiel-studio',
        name: 'Matériel de studio',
        description: 'Fonds photo, pieds girafe, réflecteurs et tables régie.',
        imageUrl: IMG_LED,
        iconKey: 'layers',
        sortOrder: 14,
      },
    ];

    await db.insert(categories).values(seedCategories);
  }

  // 4. Seed products if empty
  const [{ value: prodCount }] = await db
    .select({ value: count() })
    .from(products);

  if (Number(prodCount) === 0) {
    const allCats = await db.select().from(categories);
    const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

    const seedProducts = [
      {
        sku: 'TT-CAM-A7IV',
        slug: 'sony-alpha-7-iv-kit-24-70-gm',
        name: 'Sony Alpha 7 IV + Optique 24-70mm f/2.8 GM II',
        brand: 'Sony',
        categoryId: catBySlug.get('appareils-photo') || null,
        price: 2150000,
        oldPrice: 2350000,
        stock: 6,
        description:
          'Boîtier hybride plein format 33 MP avec vidéo 4K 60p 10-bit 4:2:2 et optique zoom standard G Master f/2.8. Idéal pour la production documentaire, le mariage haut de gamme et le studio commercial.',
        specsJson: [
          { label: 'Capteur', value: 'Plein format CMOS Exmor R 33 MP' },
          { label: 'Vidéo', value: '4K 60p 10-bit 4:2:2 S-Cinetone' },
          { label: 'Stabilisation', value: '5 axes IBIS (5,5 stops)' },
          { label: 'Monture', value: 'Sony E — 24-70mm f/2.8 GM II inclus' },
        ],
        imagesJson: [IMG_MIRRORLESS, IMG_HERO],
        isFeatured: true,
        isBestSeller: true,
        isNew: false,
        salesCount: 28,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-CIN-BMPCC6K',
        slug: 'blackmagic-cinema-camera-6k-pro-rig',
        name: 'Blackmagic Cinema Camera 6K Pro — Pack Rig Complet',
        brand: 'Blackmagic Design',
        categoryId: catBySlug.get('cameras-video') || null,
        price: 1890000,
        oldPrice: 2050000,
        stock: 4,
        description:
          'Caméra cinéma numérique plein format 6K avec filtres ND motorisés intégrés, écran HDR orientable 1500 nits, cage aluminium, matte box et moniteur externe.',
        specsJson: [
          { label: 'Résolution', value: '6048 × 4032 Blackmagic RAW 12-bit' },
          { label: 'Plage dynamique', value: '13 diaphs Double ISO natif' },
          { label: 'Audio', value: '2× Mini XLR avec alimentation fantôme +48V' },
          { label: 'Accessoires', value: 'Matte box carbone, cage & poignée inclus' },
        ],
        imagesJson: [IMG_CINEMA, IMG_HERO],
        isFeatured: true,
        isBestSeller: true,
        isNew: true,
        salesCount: 19,
        ratingAvg: '5.0',
      },
      {
        sku: 'TT-MIC-WPRO',
        slug: 'rode-wireless-pro-kit-ntg',
        name: 'RØDE Wireless PRO Dual + Micro Canon NTG Broadcast',
        brand: 'RØDE',
        categoryId: catBySlug.get('micros-microphones') || null,
        price: 385000,
        oldPrice: 420000,
        stock: 14,
        description:
          'Système HF double canal 2,4 GHz avec enregistrement interne 32-bit float, timecode intégré, boîtier de charge intelligent et micro canon directionnel pour tournage extérieur.',
        specsJson: [
          { label: 'Portée sans fil', value: '260 m en champ libre (2,4 GHz)' },
          { label: 'Enregistrement', value: '32-bit float interne (32 Go / TX)' },
          { label: 'Autonomie', value: '7h + 2 recharges via boîtier USB-C' },
          { label: 'Contenu', value: '2 TX, 1 RX, 2 Lavalier II, 1 Micro Canon' },
        ],
        imagesJson: [IMG_MIC, IMG_AUDIO],
        isFeatured: true,
        isBestSeller: true,
        isNew: true,
        salesCount: 47,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-LED-300X',
        slug: 'aputure-amaran-300c-cob-bi-color',
        name: 'Projecteur LED COB 300W Bi-Colore Pro-Lumina Bowens',
        brand: 'Aputure',
        categoryId: catBySlug.get('eclairage-projecteurs-led') || null,
        price: 345000,
        oldPrice: 390000,
        stock: 9,
        description:
          'Projecteur LED studio haute puissance 300W (2700K–6500K) avec IRC ≥ 96, monture Bowens universelle, refroidissement silencieux et contrôle DMX/Bluetooth.',
        specsJson: [
          { label: 'Puissance', value: '300W COB LED — 26 580 lux @ 1m' },
          { label: 'Température', value: '2700K à 6500K (IRC 96+ / TLCI 97+)' },
          { label: 'Monture', value: 'Bowens S-Type universelle' },
          { label: 'Contrôle', value: 'Écran OLED, DMX512 & Application mobile' },
        ],
        imagesJson: [IMG_LED, IMG_HERO],
        isFeatured: true,
        isBestSeller: false,
        isNew: true,
        salesCount: 22,
        ratingAvg: '4.8',
      },
      {
        sku: 'TT-AUD-PACK',
        slug: 'pack-mixage-zoom-f3-casque-monitoring',
        name: 'Pack Studio Audio : Console 8 Canaux + Zoom F3 + Casque HD',
        brand: 'Zoom / Sennheiser',
        categoryId: catBySlug.get('consoles-mixage') || null,
        price: 495000,
        oldPrice: 540000,
        stock: 7,
        description:
          'Station complète de prise de son et mixage : console 8 voies avec préamplis faible bruit, enregistreur terrain Zoom F3 32-bit float et casque de référence ouvert.',
        specsJson: [
          { label: 'Canaux console', value: '8 entrées (4 XLR + 2 Stéréo)' },
          { label: 'Enregistreur', value: 'Zoom F3 Dual AD 32-bit float' },
          { label: 'Casque', value: 'Réponse 12 Hz - 38 kHz, impédance 150 Ω' },
          { label: 'Connectivité', value: 'USB-C Audio Interface 24-bit/192 kHz' },
        ],
        imagesJson: [IMG_AUDIO, IMG_MIC],
        isFeatured: true,
        isBestSeller: true,
        isNew: false,
        salesCount: 31,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-OPT-50GM',
        slug: 'sony-fe-50mm-f12-gm-cine',
        name: 'Objectif Sony FE 50mm f/1.2 GM Plein Format',
        brand: 'Sony',
        categoryId: catBySlug.get('objectifs-optiques') || null,
        price: 1290000,
        oldPrice: null,
        stock: 3,
        description:
          'Focale fixe d’exception f/1.2 offrant un piqué chirurgical dès la pleine ouverture et un bokeh crémeux pour le portrait éditorial et la fiction.',
        specsJson: [
          { label: 'Ouverture', value: 'f/1.2 à f/16 (diaphragme 11 lamelles)' },
          { label: 'Autofocus', value: '4 moteurs linéaires XD ultra-rapides' },
          { label: 'Diamètre filtre', value: '72 mm' },
        ],
        imagesJson: [IMG_MIRRORLESS],
        isFeatured: false,
        isBestSeller: false,
        isNew: true,
        salesCount: 11,
        ratingAvg: '5.0',
      },
      {
        sku: 'TT-GMB-RS4',
        slug: 'dji-rs4-pro-stabilisateur-carbone',
        name: 'DJI RS 4 Pro Combo — Stabilisateur 3 Axes Carbone',
        brand: 'DJI',
        categoryId: catBySlug.get('trepieds-stabilisateurs') || null,
        price: 620000,
        oldPrice: 660000,
        stock: 8,
        description:
          'Nacelle de stabilisation professionnelle en fibre de carbone supportant jusqu’à 4,5 kg de charge utile avec transmission vidéo sans fil RavenEye et moteur Focus Pro.',
        specsJson: [
          { label: 'Charge utile', value: "Jusqu'à 4,5 kg" },
          { label: 'Bras', value: 'Fibre de carbone haute rigidité' },
          { label: 'Autonomie', value: '13 heures (charge rapide PD)' },
        ],
        imagesJson: [IMG_CINEMA],
        isFeatured: false,
        isBestSeller: true,
        isNew: true,
        salesCount: 25,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-DRN-M3PRO',
        slug: 'dji-mavic-3-pro-cine-fly-more',
        name: 'DJI Mavic 3 Pro Fly More Combo (RC Pro)',
        brand: 'DJI',
        categoryId: catBySlug.get('drones') || null,
        price: 1680000,
        oldPrice: 1790000,
        stock: 5,
        description:
          'Drone tri-caméra Hasselblad 4/3 CMOS 5.1K avec téléobjectif 70mm et 166mm, détection d’obstacles omnidirectionnelle et autonomie de vol de 43 minutes.',
        specsJson: [
          { label: 'Capteur principal', value: 'Hasselblad 4/3 CMOS 20 MP' },
          { label: 'Vidéo', value: '5.1K 50fps / 4K 120fps Apple ProRes' },
          { label: 'Autonomie vol', value: '43 min (3 batteries incluses)' },
        ],
        imagesJson: [IMG_HERO, IMG_CINEMA],
        isFeatured: true,
        isBestSeller: true,
        isNew: false,
        salesCount: 16,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-REC-H6E',
        slug: 'zoom-h6-essential-enregistreur-6-pistes',
        name: 'Zoom H6essential — Enregistreur Multipiste 32-Bit Float',
        brand: 'Zoom',
        categoryId: catBySlug.get('enregistreurs-audio') || null,
        price: 215000,
        oldPrice: null,
        stock: 11,
        description:
          'Enregistreur portable 6 pistes sans réglage de gain grâce à ses doubles convertisseurs 32 bits à virgule flottante. Parfait pour podcasts, concerts et documentaires.',
        specsJson: [
          { label: 'Pistes', value: '6 pistes simultanées (4 XLR/TRS + Capsule XY)' },
          { label: 'Format', value: 'WAV 32-bit float / 96 kHz' },
          { label: 'Stockage', value: "SDXC jusqu'à 1 To" },
        ],
        imagesJson: [IMG_AUDIO],
        isFeatured: false,
        isBestSeller: false,
        isNew: true,
        salesCount: 18,
        ratingAvg: '4.8',
      },
      {
        sku: 'TT-HD-650',
        slug: 'sennheiser-hd-650-monitoring-studio',
        name: 'Sennheiser HD 650 — Casque Référence Studio',
        brand: 'Sennheiser',
        categoryId: catBySlug.get('casques-audio') || null,
        price: 265000,
        oldPrice: 295000,
        stock: 10,
        description:
          'Casque audiophile et de mastering à architecture ouverte offrant une neutralité acoustique exemplaire et un confort longue durée.',
        specsJson: [
          { label: 'Type', value: 'Circum-aural ouvert dynamique' },
          { label: 'Impédance', value: '300 Ω' },
          { label: 'Réponse', value: '10 – 41 000 Hz' },
        ],
        imagesJson: [IMG_AUDIO],
        isFeatured: false,
        isBestSeller: false,
        isNew: false,
        salesCount: 21,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-SPK-HS8',
        slug: 'paire-enceintes-yamaha-hs8-monitoring',
        name: 'Yamaha HS8 (Paire) — Moniteurs Studio Actifs 120W',
        brand: 'Yamaha',
        categoryId: catBySlug.get('haut-parleurs-enceintes') || null,
        price: 480000,
        oldPrice: null,
        stock: 6,
        description:
          'Paire d’enceintes bi-amplifiées 8 pouces reconnues dans le monde entier pour la précision de leur courbe de réponse en mixage audio et post-production.',
        specsJson: [
          { label: 'Puissance', value: '120W par enceinte (75W LF + 45W HF)' },
          { label: 'Haut-parleur', value: 'Woofer 8" + Tweeter dôme 1"' },
          { label: 'Entrées', value: 'XLR symétrique & Jack TRS 6,35 mm' },
        ],
        imagesJson: [IMG_AUDIO],
        isFeatured: false,
        isBestSeller: false,
        isNew: false,
        salesCount: 14,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-ACC-VM150',
        slug: 'pack-batterie-vmount-150wh-chargeur',
        name: 'Pack Batterie V-Mount 150Wh USB-C PD + Plaque D-Tap',
        brand: 'SmallRig',
        categoryId: catBySlug.get('accessoires-audiovisuels') || null,
        price: 145000,
        oldPrice: 165000,
        stock: 0,
        description:
          'Batterie V-Mount compacte haute capacité avec écran OLED, double sortie D-Tap et port USB-C Power Delivery 100W pour alimenter caméra, moniteur et projecteur LED.',
        specsJson: [
          { label: 'Capacité', value: '150 Wh / 10 400 mAh @ 14.8V' },
          { label: 'Ports', value: '2× D-Tap, USB-C 100W PD, USB-A' },
        ],
        imagesJson: [IMG_CINEMA],
        isFeatured: false,
        isBestSeller: false,
        isNew: false,
        salesCount: 33,
        ratingAvg: '4.7',
      },
      {
        sku: 'TT-STR-ATEM',
        slug: 'blackmagic-atem-mini-pro-iso',
        name: 'Blackmagic ATEM Mini Pro ISO — Régie Streaming 4 Entrées',
        brand: 'Blackmagic Design',
        categoryId: catBySlug.get('materiel-streaming') || null,
        price: 365000,
        oldPrice: 395000,
        stock: 8,
        description:
          'Mélangeur vidéo 4 entrées HDMI avec encodeur matériel RTMP direct, enregistrement ISO des 4 flux sur SSD USB-C et création automatique du projet DaVinci Resolve.',
        specsJson: [
          { label: 'Entrées vidéo', value: '4× HDMI Type A 1080p60' },
          { label: 'Streaming', value: 'Ethernet direct YouTube / Facebook / Twitch' },
          { label: 'Enregistrement', value: '5 flux H.264 simultanés sur USB-C' },
        ],
        imagesJson: [IMG_CINEMA, IMG_HERO],
        isFeatured: false,
        isBestSeller: true,
        isNew: false,
        salesCount: 29,
        ratingAvg: '4.9',
      },
      {
        sku: 'TT-STD-KIT',
        slug: 'kit-studio-fond-pied-c-stand-softbox',
        name: 'Kit Studio Complet : C-Stand Acier + Softbox Octogonale 120cm',
        brand: 'Godox / Aputure',
        categoryId: catBySlug.get('materiel-studio') || null,
        price: 175000,
        oldPrice: 195000,
        stock: 12,
        description:
          'Ensemble robuste pour plateau photo et vidéo : pied C-Stand chrome avec bras girafe 127 cm et boîte à lumière octogonale Bowens à montage rapide avec grille nid d’abeille.',
        specsJson: [
          { label: 'Hauteur C-Stand', value: '145 cm à 320 cm (acier inoxydable)' },
          { label: 'Softbox', value: '120 cm octogonale + grille 45°' },
        ],
        imagesJson: [IMG_LED],
        isFeatured: false,
        isBestSeller: false,
        isNew: true,
        salesCount: 15,
        ratingAvg: '4.8',
      },
    ];

    const insertedProducts = await db
      .insert(products)
      .values(seedProducts)
      .returning();

    // Seed authentic client reviews
    if (insertedProducts[0] && insertedProducts[1] && insertedProducts[2]) {
      await db.insert(reviews).values([
        {
          productId: insertedProducts[0].id,
          authorName: 'Cheikh Diop — Dakar Production',
          rating: 5,
          comment:
            'Boîtier récupéré à la boutique de Thiès le jour même. Scellé d’origine, facture conforme et conseils précieux sur les profils S-Log3.',
        },
        {
          productId: insertedProducts[1].id,
          authorName: 'Aïssatou Ndiaye — Réalisatrice',
          rating: 5,
          comment:
            'Image Blackmagic RAW exceptionnelle pour nos documentaires au Sénégal. Livraison express reçue en moins de 24h à Dakar.',
        },
        {
          productId: insertedProducts[2].id,
          authorName: 'Moussa Fall — Studio Teranga',
          rating: 5,
          comment:
            'Le mode 32-bit float du Wireless PRO nous a sauvés sur plusieurs tournages en extérieur venteux. Service TITECH irréprochable.',
        },
      ]);
    }
  }

  // 5. Seed promo codes if empty
  const [{ value: promoCount }] = await db
    .select({ value: count() })
    .from(promoCodes);

  if (Number(promoCount) === 0) {
    await db
      .insert(promoCodes)
      .values([
        { code: 'TITECH10', discountPercent: 10, minOrderAmount: 50000, isActive: true },
        { code: 'STUDIO15', discountPercent: 15, minOrderAmount: 500000, isActive: true },
      ])
      .onConflictDoNothing();
  }

  // 6. Seed sample customer + historical orders if empty (for realistic admin metrics & tracking demo)
  const [{ value: orderCount }] = await db
    .select({ value: count() })
    .from(orders);

  if (Number(orderCount) === 0) {
    const sampleCustomerRes = await db
      .insert(users)
      .values({
        uid: 'demo-customer-thies-1',
        email: 'ibrahima.sarr@dakarstudio.sn',
        fullName: 'Ibrahima Sarr',
        phone: '+221 77 512 34 89',
        address: 'Cité Lamy, Villa 14',
        city: 'Thiès',
        passwordHash: hashPassword('TitechClient2026!'),
        role: 'customer',
        isActive: true,
        mustChangePassword: false,
      })
      .onConflictDoNothing()
      .returning();

    const sampleUser = sampleCustomerRes[0];
    const prods = await db.select().from(products).limit(4);
    if (prods.length >= 2) {
      const o1 = await db
        .insert(orders)
        .values({
          orderNumber: 'TT-2026-1001',
          userId: sampleUser?.id || null,
          customerName: 'Ibrahima Sarr',
          customerPhone: '+221 77 512 34 89',
          customerEmail: 'ibrahima.sarr@dakarstudio.sn',
          shippingAddress: 'Cité Lamy, Villa 14',
          city: 'Thiès',
          deliveryMethod: 'standard_thies',
          paymentMethod: 'cash_on_delivery',
          paymentStatus: 'paid',
          paymentReference: 'COD-TT-2026-1001',
          status: 'delivered',
          subtotal: prods[2]?.price || 385000,
          shippingFee: 2000,
          discountAmount: 0,
          total: (prods[2]?.price || 385000) + 2000,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
        })
        .returning();

      if (o1[0] && prods[2]) {
        await db.insert(orderItems).values({
          orderId: o1[0].id,
          productId: prods[2].id,
          productName: prods[2].name,
          productSku: prods[2].sku,
          unitPrice: prods[2].price,
          quantity: 1,
          lineTotal: prods[2].price,
        });
      }

      const o2 = await db
        .insert(orders)
        .values({
          orderNumber: 'TT-2026-1002',
          userId: sampleUser?.id || null,
          customerName: 'Fatou Binetou Diallo',
          customerPhone: '+221 78 309 11 42',
          customerEmail: 'fatou@mediasenegal.sn',
          shippingAddress: 'Sacré-Cœur 3, VDN',
          city: 'Dakar',
          deliveryMethod: 'express_dakar',
          paymentMethod: 'cash_on_delivery',
          paymentStatus: 'pending',
          paymentReference: 'COD-TT-2026-1002',
          status: 'pending',
          subtotal: prods[0].price,
          shippingFee: 4000,
          discountAmount: 0,
          total: prods[0].price + 4000,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
        })
        .returning();

      if (o2[0]) {
        await db.insert(orderItems).values({
          orderId: o2[0].id,
          productId: prods[0].id,
          productName: prods[0].name,
          productSku: prods[0].sku,
          unitPrice: prods[0].price,
          quantity: 1,
          lineTotal: prods[0].price,
        });
      }
    }
  }

  // 7. Seed Titech Community customer showcases if empty
  const [{ value: communityCount }] = await db
    .select({ value: count() })
    .from(communityPosts);

  if (Number(communityCount) === 0) {
    const allProds = await db.select().from(products);
    const bySku = new Map(allProds.map((p) => [p.sku, p.id]));

    await db.insert(communityPosts).values([
      {
        customerName: 'Cheikh Tidiane Diop',
        customerRole: 'Photographe & Réalisateur',
        city: 'Thiès',
        caption:
          'Reportage urbain à Thiès avec le Sony Alpha 7 IV + 24-70mm GM II acquis au showroom. Piqué remarquable même en fin de journée.',
        imageUrl: '/src/assets/images/community_filmmaker_thies_1795860534713.jpg',
        productId: bySku.get('TT-CAM-A7IV') || null,
        isPublished: true,
      },
      {
        customerName: 'Aïssatou Ndiaye',
        customerRole: 'Réalisatrice Documentaire',
        city: 'Dakar',
        caption:
          'Plateau pub équipé avec notre rig Blackmagic 6K Pro et l’éclairage COB 300W TITECH. Rendu cinéma immédiat.',
        imageUrl: '/src/assets/images/community_director_studio_1795860535220.jpg',
        productId: bySku.get('TT-CIN-BMPCC6K') || null,
        isPublished: true,
      },
      {
        customerName: 'Moussa Fall',
        customerRole: 'Ingénieur du son & Podcast',
        city: 'Thiès',
        caption:
          'Enregistrement de notre podcast hebdomadaire avec la console 8 canaux, Zoom F3 et nos micros sans fil TITECH.',
        imageUrl: '/src/assets/images/community_podcaster_audio_1795860536482.jpg',
        productId: bySku.get('TT-AUD-PACK') || null,
        isPublished: true,
      },
      {
        customerName: 'Ousmane Faye',
        customerRole: 'Télépilote & Vidéaste aérien',
        city: 'Saly / Mbour',
        caption:
          'Captation côtière 5.1K au coucher du soleil avec le Mavic 3 Pro Fly More livré en 24h par TITECH.',
        imageUrl: '/src/assets/images/community_drone_creator_1795860535498.jpg',
        productId: bySku.get('TT-DRN-M3PRO') || null,
        isPublished: true,
      },
    ]);
  }

  // 8. Ensure at least 6 rich reviews exist for the Customer Reviews showcase
  const [{ value: reviewCount }] = await db
    .select({ value: count() })
    .from(reviews);

  if (Number(reviewCount) < 5) {
    const allProds = await db.select().from(products);
    const bySku = new Map(allProds.map((p) => [p.sku, p.id]));
    const extraReviews = [
      {
        sku: 'TT-LED-300X',
        authorName: 'Khadija Mbaye — Studio Lumière Dakar',
        rating: 5,
        comment:
          'Projecteur COB 300W ultra silencieux avec une colorimétrie fidèle. Parfait pour nos interviews corporate et shootings mode.',
      },
      {
        sku: 'TT-DRN-M3PRO',
        authorName: 'Ousmane Faye — Aerial Sénégal',
        rating: 5,
        comment:
          'Autonomie réelle impressionnante face au vent côtier. Pack complet testé et calibré avec les techniciens de TITECH à Thiès.',
      },
      {
        sku: 'TT-STR-ATEM',
        authorName: 'Serigne Saliou Gueye — WebTV Thiès',
        rating: 5,
        comment:
          'L’ATEM Mini Pro ISO a transformé nos directs multi-caméras. Livraison le jour même à Thiès et facture officielle reçue.',
      },
    ];

    for (const r of extraReviews) {
      const pid = bySku.get(r.sku);
      if (pid) {
        await db.insert(reviews).values({
          productId: pid,
          authorName: r.authorName,
          rating: r.rating,
          comment: r.comment,
        });
      }
    }
  }
}

