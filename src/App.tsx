import { Mail, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView, type ReadyOrderSubmission } from './components/CheckoutView';
import { Header } from './components/Header';
import { OrderSuccessView } from './components/OrderSuccessView';
import { ProductCard } from './components/ProductCard';
import { ResilientImage } from './components/ResilientImage';
import {
  BRAND_CONFIG,
  HERO_IMAGE,
  PRODUCTS,
  getProductById,
  isValidQuantityForProduct,
  type CartItem,
  type Product,
  type QuantityKg,
} from './shared/catalog';

const CART_STORAGE_KEY = 'laddoo_by_urmi_cart_v1';

type ViewMode = 'shop' | 'checkout' | 'success';

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof entry.productId === 'string' &&
        Boolean(getProductById(entry.productId)) &&
        isValidQuantityForProduct(entry.productId, entry.quantityKg)
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadSavedCart());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('shop');
  const [directCheckoutItems, setDirectCheckoutItems] = useState<CartItem[] | null>(null);
  const [readySubmission, setReadySubmission] = useState<ReadyOrderSubmission | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }, [cartItems]);

  const handleAddToCart = (product: Product, quantityKg: QuantityKg) => {
    setCartItems((prev) => {
      const exists = prev.some((item) => item.productId === product.id);
      if (exists) {
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantityKg } : item
        );
      }
      return [...prev, { productId: product.id, quantityKg }];
    });
  };

  const handleUpdateCartQuantity = (productId: string, quantityKg: QuantityKg) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantityKg } : item
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleBuyNow = (product: Product, quantityKg: QuantityKg) => {
    setDirectCheckoutItems([{ productId: product.id, quantityKg }]);
    setIsCartOpen(false);
    setViewMode('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCheckoutFromCart = () => {
    setDirectCheckoutItems(null);
    setIsCartOpen(false);
    setViewMode('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnToShop = () => {
    setDirectCheckoutItems(null);
    setViewMode('shop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderReady = (submission: ReadyOrderSubmission) => {
    // Clear cart only if order was placed from the cart (not direct Buy Now)
    if (directCheckoutItems === null) {
      setCartItems([]);
    }
    setDirectCheckoutItems(null);
    setReadySubmission(submission);
    setViewMode('success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const checkoutItems = directCheckoutItems ?? cartItems;
  const totalCartPacks = cartItems.length;

  return (
    <div id="top" className="flex min-h-screen flex-col bg-cream-50 text-earth-900">
      <Header
        cartCount={totalCartPacks}
        isCheckoutView={viewMode !== 'shop'}
        onLogoClick={handleReturnToShop}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1">
        {viewMode === 'checkout' ? (
          <CheckoutView
            items={checkoutItems}
            onBackToShop={handleReturnToShop}
            onOrderReady={handleOrderReady}
          />
        ) : viewMode === 'success' && readySubmission ? (
          <OrderSuccessView
            order={readySubmission.order}
            whatsappUrl={readySubmission.whatsappUrl}
            whatsappMessage={readySubmission.whatsappMessage}
            onReturnToShop={handleReturnToShop}
          />
        ) : (
          <>
            {/* Section 1: Storefront Hero */}
            <section className="border-b border-cream-200/80 bg-cream-100/60">
              <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 md:py-14 lg:grid-cols-12 lg:gap-12 lg:py-16">
                <div className="flex flex-col justify-center lg:col-span-6">
                  <p className="text-xs font-semibold tracking-wide text-sage-700 sm:text-sm">
                    Own-Farm Flaxseeds &amp; Peanuts · Free Shipping Across India
                  </p>
                  <h1 className="mt-3 max-w-xl font-display text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.1] tracking-tight text-earth-900 [text-wrap:balance]">
                    Pure Ingredients. Homemade Love.
                  </h1>
                  <p className="mt-4 max-w-lg text-base leading-relaxed text-earth-700">
                    Hand-rolled traditional Indian laddoos made fresh in small batches with
                    flaxseeds and peanuts harvested from our own farms, natural jaggery, pure cow
                    ghee, and carefully selected dry fruits.
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <a
                      href="#laddoos"
                      className="inline-flex min-h-12 items-center justify-center rounded-lg bg-earth-800 px-6 py-3 text-sm font-semibold text-cream-50 whitespace-nowrap transition-colors duration-150 hover:bg-earth-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-earth-800"
                    >
                      Order Fresh Laddoos
                    </a>
                    <a
                      href="#our-story"
                      className="inline-flex min-h-12 items-center justify-center rounded-lg border border-cream-300 bg-cream-50 px-5 py-3 text-sm font-semibold text-earth-800 whitespace-nowrap transition-colors duration-150 hover:bg-cream-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-600"
                    >
                      Our Kitchen Story
                    </a>
                  </div>

                  <div className="mt-8 grid grid-cols-3 gap-4 border-t border-cream-300/70 pt-6">
                    <div>
                      <p className="font-display text-lg font-semibold text-earth-900">100%</p>
                      <p className="mt-0.5 text-xs text-earth-600">Pure cow ghee &amp; jaggery</p>
                    </div>
                    <div>
                      <p className="font-display text-lg font-semibold text-earth-900">Free</p>
                      <p className="mt-0.5 text-xs text-earth-600">Pan-India shipping</p>
                    </div>
                    <div>
                      <p className="font-display text-lg font-semibold text-earth-900">5–7 Days</p>
                      <p className="mt-0.5 text-xs text-earth-600">Fresh batch delivery</p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-cream-200 bg-cream-200 lg:h-full">
                    <ResilientImage
                      src={HERO_IMAGE.url}
                      alt={HERO_IMAGE.alt}
                      fallbackTitle={BRAND_CONFIG.name}
                      loading="eager"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Featured Product Collection */}
            <section id="laddoos" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-sage-700">
                  Freshly Packed to Order · Laddoos in 500g &amp; 1 KG · Khas Khas in 250g &amp; 500g
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-earth-900 [text-wrap:balance] sm:text-4xl">
                  Our Homemade Laddoos &amp; Khas Khas
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-earth-600 sm:text-base">
                  Choose your pack weight below to see the exact price. Tap Buy Now for quick
                  single-item checkout, or Add to Cart to order multiple varieties together.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                {PRODUCTS.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onBuyNow={handleBuyNow}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            </section>

            {/* Section 3: Brand Story & Simple 3-Step Ordering */}
            <section
              id="our-story"
              className="border-y border-cream-200 bg-cream-100/70 py-12 sm:py-16"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
                  <div className="lg:col-span-6">
                    <p className="text-xs font-semibold text-sage-700">
                      From Our Farms to Your Home
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-earth-900 [text-wrap:balance] sm:text-3xl">
                      Crafted the way our family has always made them
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-earth-700 sm:text-base">
                      At {BRAND_CONFIG.name}, every laddoo begins with honest ingredients you can
                      taste. Our flaxseeds and peanuts are harvested from our own farms, cleaned by
                      hand, slow-roasted for deep aroma, and folded with traditional jaggery, pure
                      cow ghee, and quality dry fruits.
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-earth-700 sm:text-base">
                      We prepare fresh batches only after orders are confirmed—preserving authentic
                      homemade texture, natural nourishment, and clean flavour without artificial
                      preservatives.
                    </p>
                  </div>

                  <div
                    id="how-to-order"
                    className="rounded-xl border border-cream-200 bg-white p-6 sm:p-7 lg:col-span-6"
                  >
                    <h3 className="font-display text-xl font-semibold text-earth-900">
                      How Ordering Works
                    </h3>
                    <ol className="mt-5 space-y-4 text-sm">
                      <li className="border-b border-cream-200 pb-4">
                        <p className="font-semibold text-earth-900">
                          01. Choose Products &amp; Pack Weight
                        </p>
                        <p className="mt-1 text-earth-600">
                          Select 500g or 1 KG packs for laddoos, and 250g or 500g packs for Khas
                          Khas. Shipping is completely free on every order.
                        </p>
                      </li>
                      <li className="border-b border-cream-200 pb-4">
                        <p className="font-semibold text-earth-900">
                          02. Pay Directly via Dynamic UPI QR
                        </p>
                        <p className="mt-1 text-earth-600">
                          Scan the order-specific QR code in your UPI app, then enter your UTR
                          number and upload the payment screenshot.
                        </p>
                      </li>
                      <li>
                        <p className="font-semibold text-earth-900">
                          03. Verification &amp; Fresh Dispatch
                        </p>
                        <p className="mt-1 text-earth-600">
                          We verify your payment manually, prepare your fresh batch, and deliver
                          within 5–7 days after confirmation.
                        </p>
                      </li>
                    </ol>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Section 4: Clean Footer */}
      <footer id="support" className="border-t border-cream-200 bg-cream-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="font-display text-lg font-semibold text-earth-900">
                {BRAND_CONFIG.name}
              </p>
              <p className="mt-1.5 text-sm text-earth-600">{BRAND_CONFIG.tagline}</p>
              <p className="mt-2 text-xs leading-relaxed text-earth-500">
                Homemade traditional laddoos crafted with farm-sourced flaxseeds and peanuts,
                natural jaggery, cow ghee, and dry fruits.
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-earth-900">Customer Support</p>
              <ul className="mt-2.5 space-y-2 text-sm text-earth-700">
                <li>
                  <a
                    href={`mailto:${BRAND_CONFIG.supportEmail}`}
                    className="inline-flex items-center gap-2 hover:text-earth-900 hover:underline"
                  >
                    <Mail className="h-4 w-4 text-sage-700" aria-hidden="true" />
                    <span>{BRAND_CONFIG.supportEmail}</span>
                  </a>
                </li>
                <li className="inline-flex items-center gap-2 tabular-nums">
                  <Phone className="h-4 w-4 text-sage-700" aria-hidden="true" />
                  <span>WhatsApp: {BRAND_CONFIG.adminWhatsappDisplay}</span>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-sm font-semibold text-earth-900">Shipping &amp; Payment</p>
              <p className="mt-2.5 text-xs leading-relaxed text-earth-600">
                Free shipping on all orders. Direct UPI payments ({BRAND_CONFIG.merchantUpiId}) are
                manually verified before dispatch. Delivery takes{' '}
                {BRAND_CONFIG.estimatedDeliveryText}.
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-cream-200 pt-6 text-xs text-earth-500">
            © {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={handleCheckoutFromCart}
      />
    </div>
  );
}
