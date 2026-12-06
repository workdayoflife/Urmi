import { ShoppingBag } from 'lucide-react';
import { BRAND_CONFIG } from '../shared/catalog';

interface HeaderProps {
  cartCount: number;
  isCheckoutView: boolean;
  onLogoClick: () => void;
  onOpenCart: () => void;
}

export function Header({
  cartCount,
  isCheckoutView,
  onLogoClick,
  onOpenCart,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-cream-200/90 bg-cream-50/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onLogoClick();
          }}
          className="font-display text-lg font-semibold tracking-tight text-earth-900 whitespace-nowrap shrink-0 sm:text-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-600"
        >
          {BRAND_CONFIG.name}
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        {!isCheckoutView && (
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-earth-600"
          >
            <a
              href="#laddoos"
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-earth-900 hover:underline hover:underline-offset-4"
            >
              Laddoos
            </a>
            <a
              href="#our-story"
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-earth-900 hover:underline hover:underline-offset-4"
            >
              Our Story
            </a>
            <a
              href="#how-to-order"
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-earth-900 hover:underline hover:underline-offset-4"
            >
              How to Order
            </a>
            <a
              href="#support"
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-earth-900 hover:underline hover:underline-offset-4"
            >
              Support
            </a>
          </nav>
        )}

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {isCheckoutView ? (
            <button
              type="button"
              onClick={onLogoClick}
              className="min-h-10 rounded-lg border border-cream-300 bg-cream-100 px-3.5 py-2 text-xs font-semibold text-earth-800 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-cream-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-600 sm:text-sm"
            >
              Back to Shop
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sage-600 px-3.5 py-2 text-xs font-semibold text-cream-50 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-sage-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-600 sm:px-4 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cart</span>
              <span className="tabular-nums opacity-95">({cartCount})</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
