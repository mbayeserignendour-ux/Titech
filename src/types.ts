export interface ProductSpec {
  label: string;
  value: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  iconKey: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: number;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: number | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  price: number;
  oldPrice: number | null;
  stock: number;
  description: string;
  specsJson: ProductSpec[];
  imagesJson: string[];
  isPublished: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  salesCount: number;
  ratingAvg: string;
  createdAt?: string;
}

export interface Review {
  id: number;
  productId: number;
  userId: number | null;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface User {
  id: number;
  uid: string;
  email: string;
  username?: string | null;
  fullName: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  role: 'customer' | 'admin' | string;
  isActive?: boolean;
  mustChangePassword?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number | null;
  productName: string;
  productSku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentReference?: string | null;
  status: string;
  promoCode?: string | null;
  discountAmount: number;
  shippingFee: number;
  subtotal: number;
  total: number;
  notes?: string | null;
  createdAt: string;
  items?: OrderItem[];
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  whatsappNumber: string;
  openingHours: string;
  currency: string;
  deliveryInfo: string;
  shippingFees: {
    pickup_thies: number;
    standard_thies: number;
    express_dakar: number;
    national_senegal: number;
    [key: string]: number;
  };
  paymentMethods: {
    cash_on_delivery: boolean;
    wave: boolean;
    orange_money: boolean;
    free_money: boolean;
    [key: string]: boolean;
  };
  socialLinks: {
    instagram: string;
    facebook: string;
    youtube: string;
    tiktok: string;
  };
  heroBanner: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    imageUrl: string;
  };
  promoBanner: {
    enabled: boolean;
    text: string;
  };
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  outOfStockProducts: number;
  pendingOrders: number;
  deliveredOrders: number;
  salesChart: { label: string; amount: number; count: number }[];
  recentOrders: Order[];
  topProducts: Product[];
}

export interface CommunityPost {
  id: number;
  customerName: string;
  customerRole: string;
  city: string;
  caption: string;
  imageUrl: string;
  productId: number | null;
  createdAt: string;
  productName?: string | null;
  productSlug?: string | null;
  productPrice?: number | null;
  productBrand?: string | null;
  productImages?: string[] | null;
}

export interface CustomerReviewItem {
  id: number;
  productId: number;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  productName: string;
  productSlug: string;
  productBrand: string;
  productImages?: string[] | null;
}

