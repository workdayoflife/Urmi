export type QuantityKg = 1 | 3 | 5;

export const ALLOWED_QUANTITIES_KG: readonly QuantityKg[] = [1, 3, 5] as const;

export const BRAND_CONFIG = {
  name: 'Laddoo by Urmi',
  tagline: 'Pure Ingredients. Homemade Love.',
  merchantUpiId: 'unbob897@ybl',
  adminWhatsappDisplay: '+91 8982703507',
  adminWhatsappDigits: '918982703507',
  supportEmail: 'earnsocialdigital@gmail.com',
  shippingLabel: 'Free',
  estimatedDeliveryText: '5-7 days after order confirmation and payment verification',
} as const;

export interface Product {
  id: string;
  name: string;
  pricePerKg: number;
  shortDescription: string;
  ingredientsSummary: string;
  dietaryNote?: string;
  imageUrl: string;
  imageAlt: string;
}

export const HERO_IMAGE = {
  url: '/src/assets/images/hero_homemade_laddoos_1796548058484.jpg',
  alt: 'Assortment of handmade Laddoo by Urmi laddoos served on a cream ceramic platter with roasted peanuts, flaxseeds, jaggery, almonds, pistachios, and cow ghee',
} as const;

export const PRODUCTS: readonly Product[] = [
  {
    id: 'peanut-gud-laddoo',
    name: 'Peanut Gud Laddoo',
    pricePerKg: 800,
    shortDescription:
      'Slow-roasted farm-grown peanuts bound in traditional organic jaggery and pure cow ghee for a rich, nutty crunch.',
    ingredientsSummary: 'Farm-grown peanuts · Traditional jaggery · Pure cow ghee',
    imageUrl: '/src/assets/images/peanut_gud_laddoo_1796548060307.jpg',
    imageAlt: 'Homemade Peanut Gud Laddoos stacked on a matte cream stoneware dish beside roasted peanuts and jaggery',
  },
  {
    id: 'alsi-gud-laddoo',
    name: 'Alsi Gud Laddoo',
    pricePerKg: 1000,
    shortDescription:
      'Wholesome flaxseeds harvested from our own farms, gently roasted and hand-rolled with natural jaggery and cow ghee.',
    ingredientsSummary: 'Own-farm flaxseeds (Alsi) · Traditional jaggery · Cow ghee',
    imageUrl: '/src/assets/images/alsi_gud_laddoo_1796548060655.jpg',
    imageAlt: 'Traditional dark brown Alsi Gud Laddoos arranged on a beige ceramic plate with whole flaxseeds',
  },
  {
    id: 'alsi-dry-fruit-laddoo',
    name: 'Alsi Dry Fruit Laddoo',
    pricePerKg: 900,
    shortDescription:
      'A nourishing blend of farm-sourced roasted flaxseeds, traditional jaggery, cow ghee, and generous chopped almonds, cashews, and pistachios.',
    ingredientsSummary: 'Farm flaxseeds · Almonds, cashews & pistachios · Jaggery · Cow ghee',
    imageUrl: '/src/assets/images/alsi_dryfruit_laddoo_1796548063287.jpg',
    imageAlt: 'Alsi Dry Fruit Laddoos studded with chopped almonds, cashews, pistachios, and golden raisins in a ceramic bowl',
  },
  {
    id: 'alsi-dry-fruit-khajur-laddoo',
    name: 'Alsi Dry Fruit Khajur Laddoo',
    pricePerKg: 1200,
    shortDescription:
      'Roasted farm flaxseeds and crunchy dry fruits bound naturally with soft dates and pure cow ghee, with no added refined sugar.',
    ingredientsSummary: 'Farm flaxseeds · Soft dates (Khajur) · Dry fruits · Cow ghee',
    dietaryNote:
      'Note: Dates contain natural sugar. This laddoo is not sugar-free and may not be suitable for all diabetic diets.',
    imageUrl: '/src/assets/images/alsi_khajur_laddoo_1796548065781.jpg',
    imageAlt: 'Mahogany brown Alsi Dry Fruit Khajur Laddoos packed with dry fruits beside soft dates and flaxseeds',
  },
  {
    id: 'khas-khas-laddoo',
    name: 'Khas Khas (Poppy Seed) Laddoo',
    pricePerKg: 2500,
    shortDescription:
      'Our prized small-batch specialty crafted from slow-roasted white poppy seeds, rich cow ghee, traditional jaggery, and slivered dry fruits.',
    ingredientsSummary: 'White poppy seeds (Khas Khas) · Cow ghee · Jaggery · Dry fruits',
    imageUrl: '/src/assets/images/khaskhas_poppy_laddoo_1796548064413.jpg',
    imageAlt: 'Creamy golden Khas Khas Poppy Seed Laddoos garnished with slivered pistachios and almonds on a cream ceramic plate',
  },
] as const;

export function getProductById(productId: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === productId);
}

export function isValidQuantityKg(val: unknown): val is QuantityKg {
  return val === 1 || val === 3 || val === 5;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export interface CartItem {
  productId: string;
  quantityKg: QuantityKg;
}

export interface CheckoutCustomerForm {
  name: string;
  mobile: string;
  alternateMobile: string;
  address: string;
  houseStreet: string;
  village: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  landmark: string;
  deliveryInstructions: string;
}

export interface OrderJsonItem {
  productName: string;
  quantityKg: QuantityKg;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderJsonPayload {
  orderId: string;
  customer: {
    name: string;
    mobile: string;
    alternateMobile?: string;
    address: string;
    houseStreet?: string;
    village: string;
    city: string;
    district: string;
    state: string;
    pincode: string;
    landmark: string;
    deliveryInstructions?: string;
  };
  items: OrderJsonItem[];
  totalAmount: number;
  shipping: 'Free';
  payment: {
    method: 'UPI';
    upiId: string;
    utrNumber: string;
    screenshot: string;
    status: 'Pending Verification';
  };
  delivery: {
    estimatedDays: string;
    status: 'Pending Confirmation';
  };
}
