import { CheckCircle2, Clock, Mail, Phone } from 'lucide-react';
import { BRAND_CONFIG, formatINR, type OrderJsonPayload } from '../shared/catalog';

interface OrderSuccessViewProps {
  order: OrderJsonPayload;
  onReturnToShop: () => void;
}

export function OrderSuccessView({ order, onReturnToShop }: OrderSuccessViewProps) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="rounded-xl border border-cream-200 bg-white p-6 sm:p-9">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-7 w-7 shrink-0 text-sage-600" aria-hidden="true" />
          <div>
            <h1 className="font-display text-2xl font-semibold text-earth-900 sm:text-3xl">
              Order Submitted
            </h1>
            <p className="mt-0.5 text-sm text-earth-600">
              Your order details and payment screenshot have been received for verification.
            </p>
          </div>
        </div>

        {/* Status Summary — explicit text + icons, never hue-only */}
        <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-cream-200 bg-cream-50 p-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs text-earth-500">Order ID</span>
            <span className="mt-0.5 block font-mono text-sm font-semibold text-earth-900">
              {order.orderId}
            </span>
          </div>
          <div>
            <span className="block text-xs text-earth-500">Payment Status</span>
            <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-earth-900">
              <Clock className="h-4 w-4 text-earth-600" aria-hidden="true" />
              <span>{order.payment.status}</span>
            </span>
          </div>
          <div>
            <span className="block text-xs text-earth-500">UTR / Transaction ID</span>
            <span className="mt-0.5 block font-mono text-sm font-medium text-earth-900 break-all">
              {order.payment.utrNumber}
            </span>
          </div>
          <div>
            <span className="block text-xs text-earth-500">Delivery Status</span>
            <span className="mt-0.5 block text-sm font-semibold text-earth-900">
              {order.delivery.status}
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-earth-600">
          Estimated delivery: <strong className="text-earth-900">{order.delivery.estimatedDays}</strong>.
          Our team will verify your UPI payment of{' '}
          <strong className="tabular-nums text-earth-900">{formatINR(order.totalAmount)}</strong>{' '}
          shortly and confirm your order.
        </p>

        {/* Itemized Receipt */}
        <div className="mt-6 border-t border-cream-200 pt-5">
          <h2 className="font-display text-base font-semibold text-earth-900">
            Items Ordered
          </h2>
          <ul className="mt-3 divide-y divide-cream-200 text-sm">
            {order.items.map((item) => (
              <li
                key={`${item.productName}-${item.quantityKg}`}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <span className="text-earth-800">
                  {item.productName} ({item.quantityKg} KG × {formatINR(item.unitPrice)}/KG)
                </span>
                <span className="shrink-0 font-semibold text-earth-900 tabular-nums">
                  {formatINR(item.totalPrice)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-3 space-y-1.5 border-t border-cream-200 pt-3 text-sm">
            <div className="flex justify-between text-earth-600">
              <span>Shipping</span>
              <span className="font-semibold text-sage-700">{order.shipping}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-earth-900">
              <span>Total Paid via UPI ({order.payment.upiId})</span>
              <span className="tabular-nums">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Delivery Address */}
        <div className="mt-6 border-t border-cream-200 pt-5 text-sm text-earth-700">
          <h2 className="font-display text-base font-semibold text-earth-900">
            Delivery Address
          </h2>
          <p className="mt-2 font-medium text-earth-900">{order.customer.name}</p>
          <p className="tabular-nums">{order.customer.mobile}</p>
          <p className="mt-1 leading-relaxed">
            {order.customer.houseStreet ? `${order.customer.houseStreet}, ` : ''}
            {order.customer.address}, {order.customer.village}, {order.customer.city},{' '}
            {order.customer.district}, {order.customer.state} — {order.customer.pincode}
          </p>
          {order.customer.landmark && (
            <p className="mt-0.5 text-xs text-earth-600">Landmark: {order.customer.landmark}</p>
          )}
        </div>

        {/* Support */}
        <div className="mt-6 rounded-xl border border-cream-200 bg-sage-50/70 p-4 text-xs text-earth-700">
          <p className="font-semibold text-earth-900">Need help with your order?</p>
          <div className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-5">
            <a
              href={`mailto:${BRAND_CONFIG.supportEmail}`}
              className="inline-flex items-center gap-1.5 font-medium text-earth-800 hover:underline"
            >
              <Mail className="h-3.5 w-3.5 text-sage-700" aria-hidden="true" />
              <span>{BRAND_CONFIG.supportEmail}</span>
            </a>
            <span className="inline-flex items-center gap-1.5 font-medium text-earth-800 tabular-nums">
              <Phone className="h-3.5 w-3.5 text-sage-700" aria-hidden="true" />
              <span>WhatsApp: {BRAND_CONFIG.adminWhatsappDisplay}</span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onReturnToShop}
          className="mt-6 flex min-h-12 w-full items-center justify-center rounded-lg bg-earth-800 px-6 py-3 text-sm font-semibold text-cream-50 transition-colors hover:bg-earth-900"
        >
          Back to Laddoo by Urmi
        </button>
      </div>
    </section>
  );
}
