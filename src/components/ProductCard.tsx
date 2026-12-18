import { Check, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import {
  calculateItemPrice,
  formatINR,
  formatWeightLabel,
  type Product,
  type QuantityKg,
} from '../shared/catalog';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  onBuyNow: (product: Product, quantityKg: QuantityKg) => void;
  onAddToCart: (product: Product, quantityKg: QuantityKg) => void;
}

export function ProductCard({ product, onBuyNow, onAddToCart }: ProductCardProps) {
  const [selectedKg, setSelectedKg] = useState<QuantityKg>(product.defaultWeightKg);
  const [justAdded, setJustAdded] = useState(false);

  const calculatedTotal = calculateItemPrice(product, selectedKg);
  const unitRateLabel = product.priceDisplay ?? `${formatINR(product.pricePerKg)}/KG`;

  const handleAddClick = () => {
    onAddToCart(product, selectedKg);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-cream-200 bg-white transition-transform duration-200 ease-out hover:-translate-y-0.5">
      {/* Uniform 4:3 product photography */}
      <div className="aspect-[4/3] w-full overflow-hidden bg-cream-100">
        <ResilientImage
          src={product.imageUrl}
          alt={product.imageAlt}
          fallbackTitle={product.name}
          className="h-full w-full object-cover"
        />
      </div>

      {/* Product body with consistent field order */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="text-xs font-medium text-earth-500">
          {product.ingredientsSummary}
        </p>

        <div className="mt-2 flex items-baseline justify-between gap-3">
          <h3 className="font-display text-xl font-semibold leading-snug text-earth-900">
            {product.name}
          </h3>
          <span className="shrink-0 text-sm font-semibold text-earth-700 tabular-nums whitespace-nowrap">
            {unitRateLabel}
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-earth-600">
          {product.shortDescription}
        </p>

        {product.dietaryNote && (
          <p className="mt-3 rounded-lg border border-cream-200 bg-cream-50 px-3 py-2 text-xs leading-relaxed text-earth-700">
            {product.dietaryNote}
          </p>
        )}

        {/* Per-product pack weight selector */}
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between text-xs text-earth-600">
            <span className="font-medium text-earth-800">Select pack weight</span>
            <span className="tabular-nums font-semibold text-earth-900">
              Total: {formatINR(calculatedTotal)}
            </span>
          </div>

          <div
            role="group"
            aria-label={`Select pack weight for ${product.name}`}
            className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg bg-cream-100 p-1"
          >
            {product.availableWeightsKg.map((kg) => {
              const active = selectedKg === kg;
              const weightLabel = formatWeightLabel(kg);
              const packPrice = calculateItemPrice(product, kg);
              return (
                <button
                  key={kg}
                  type="button"
                  onClick={() => setSelectedKg(kg)}
                  aria-pressed={active}
                  className={`min-h-11 rounded-md px-2 py-2 text-xs font-semibold tabular-nums whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sage-600 sm:text-sm ${
                    active
                      ? 'bg-earth-800 text-cream-50'
                      : 'text-earth-700 hover:bg-cream-200/80 hover:text-earth-900'
                  }`}
                >
                  {weightLabel} · {formatINR(packPrice)}
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-xs text-sage-700 tabular-nums">
            {formatWeightLabel(selectedKg)} Pack = {formatINR(calculatedTotal)} · Free shipping
          </p>

          {/* Individual Buy Now + Add to Cart CTAs */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onBuyNow(product, selectedKg)}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-earth-800 px-4 py-2.5 text-sm font-semibold text-cream-50 whitespace-nowrap transition-colors duration-150 hover:bg-earth-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-earth-800"
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={handleAddClick}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-600 ${
                justAdded
                  ? 'border-sage-600 bg-sage-600 text-cream-50'
                  : 'border-sage-600 bg-sage-50 text-sage-800 hover:bg-sage-100'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
