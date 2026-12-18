import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  calculateItemPrice,
  formatINR,
  formatWeightLabel,
  getProductById,
  type CartItem,
  type QuantityKg,
} from '../shared/catalog';
import { ResilientImage } from './ResilientImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, quantityKg: QuantityKg) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedItems = items
    .map((item) => {
      const product = getProductById(item.productId);
      if (!product) return null;
      return {
        ...item,
        product,
        lineTotal: calculateItemPrice(product, item.quantityKg),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = resolvedItems.reduce((sum, entry) => sum + entry.lineTotal, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close shopping cart"
        onClick={onClose}
        className="fixed inset-0 bg-earth-900/45 backdrop-blur-[1px] transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-cream-50 shadow-xl">
        <div className="flex items-center justify-between border-b border-cream-200 px-5 py-4">
          <h2 className="font-display text-xl font-semibold text-earth-900">
            Your Cart
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-earth-700 transition-colors hover:bg-cream-200 focus-visible:outline-2 focus-visible:outline-sage-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {resolvedItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-earth-400" aria-hidden="true" />
            <p className="mt-4 font-display text-lg font-medium text-earth-900">
              Your cart is empty
            </p>
            <p className="mt-1.5 text-sm text-earth-600">
              Choose homemade laddoos in 500g or 1 KG packs, or Khas Khas in 250g and 500g packs.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 min-h-11 rounded-lg bg-earth-800 px-5 py-2.5 text-sm font-semibold text-cream-50 transition-colors hover:bg-earth-900"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto divide-y divide-cream-200 px-5">
              {resolvedItems.map(({ product, quantityKg, lineTotal }) => (
                <div key={product.id} className="py-5">
                  <div className="flex gap-3.5">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-cream-100">
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.imageAlt}
                        fallbackTitle={product.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-semibold leading-snug text-earth-900">
                          {product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.name} from cart`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-earth-500 transition-colors hover:bg-cream-200 hover:text-earth-900"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <p className="mt-0.5 text-xs text-earth-600 tabular-nums">
                        {product.priceDisplay ?? `${formatINR(product.pricePerKg)}/KG`}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div
                          role="group"
                          aria-label={`Change pack weight for ${product.name}`}
                          className="inline-flex rounded-md bg-cream-200/80 p-0.5"
                        >
                          {product.availableWeightsKg.map((kg) => (
                            <button
                              key={kg}
                              type="button"
                              onClick={() => onUpdateQuantity(product.id, kg)}
                              aria-pressed={quantityKg === kg}
                              className={`min-h-8 rounded px-2.5 py-1 text-xs font-semibold tabular-nums whitespace-nowrap transition-colors ${
                                quantityKg === kg
                                  ? 'bg-earth-800 text-cream-50'
                                  : 'text-earth-700 hover:text-earth-900'
                              }`}
                            >
                              {formatWeightLabel(kg)}
                            </button>
                          ))}
                        </div>

                        <span className="text-sm font-semibold text-earth-900 tabular-nums whitespace-nowrap">
                          {formatINR(lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-cream-200 bg-white px-5 py-5">
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between text-earth-600">
                  <span>Shipping</span>
                  <span className="font-semibold text-sage-700">Free</span>
                </div>
                <div className="flex items-center justify-between border-t border-cream-200 pt-2.5 text-base font-semibold text-earth-900">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onProceedToCheckout}
                className="mt-4 flex min-h-12 w-full items-center justify-center rounded-lg bg-earth-800 px-5 py-3 text-sm font-semibold text-cream-50 transition-colors hover:bg-earth-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-earth-800"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
