import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useState } from 'react';
import { BRAND_CONFIG, formatINR, formatWeightLabel, type OrderJsonPayload } from '../shared/catalog';

interface OrderSuccessViewProps {
  order: OrderJsonPayload;
  whatsappUrl: string;
  whatsappMessage: string;
  onReturnToShop: () => void;
}

export function OrderSuccessView({
  order,
  whatsappUrl,
  whatsappMessage,
  onReturnToShop,
}: OrderSuccessViewProps) {
  const [copiedMessage, setCopiedMessage] = useState(false);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = whatsappMessage;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedMessage(true);
        window.setTimeout(() => setCopiedMessage(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="rounded-xl border border-cream-200 bg-white p-6 sm:p-9">
        <div className="flex items-start gap-3">
          <MessageCircle className="mt-1 h-7 w-7 shrink-0 text-sage-600" aria-hidden="true" />
          <div>
            <h1 className="font-display text-2xl font-semibold text-earth-900 sm:text-3xl">
              Your order is ready!
            </h1>
            <p className="mt-1 text-sm font-medium text-earth-800">
              Your order is ready! Please send the WhatsApp message to confirm your order.
            </p>
          </div>
        </div>

        {/* Direct Click-to-Chat Action Card (handles popup blockers gracefully) */}
        <div className="mt-6 rounded-xl border border-sage-200 bg-sage-50/70 p-4 sm:p-5">
          <p className="text-xs leading-relaxed text-earth-700">
            WhatsApp should have opened with your complete order details prefilled. If it did not
            open automatically (or was blocked by your browser), tap the button below, press{' '}
            <strong className="font-semibold text-earth-900">Send</strong>, and attach your UPI
            payment screenshot in the chat.
          </p>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-sage-600 px-5 py-3 text-sm font-semibold text-cream-50 transition-colors hover:bg-sage-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-600"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open WhatsApp &amp; Send Order</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-cream-300 bg-white px-4 py-3 text-sm font-semibold text-earth-800 whitespace-nowrap transition-colors hover:bg-cream-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-600"
            >
              {copiedMessage ? (
                <>
                  <Check className="h-4 w-4 text-sage-600" aria-hidden="true" />
                  <span>Message Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Message</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Honest Status Summary — never claims confirmed until WhatsApp message is sent */}
        <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-cream-200 bg-cream-50 p-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs text-earth-500">Order ID</span>
            <span className="mt-0.5 block font-mono text-sm font-semibold text-earth-900">
              {order.orderId}
            </span>
          </div>
          <div>
            <span className="block text-xs text-earth-500">Order Status</span>
            <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-earth-900">
              <Clock className="h-4 w-4 text-earth-600" aria-hidden="true" />
              <span>Pending WhatsApp Message</span>
            </span>
          </div>
          <div>
            <span className="block text-xs text-earth-500">Payment Status</span>
            <span className="mt-0.5 block text-sm font-semibold text-earth-900">
              {order.payment.status}
            </span>
          </div>
          <div>
            <span className="block text-xs text-earth-500">UTR / Transaction ID</span>
            <span className="mt-0.5 block font-mono text-sm font-medium text-earth-900 break-all">
              {order.payment.utrNumber}
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-earth-600">
          Your order is <strong className="text-earth-900">not confirmed yet</strong> until you send
          the prefilled WhatsApp message and our team verifies your UPI payment of{' '}
          <strong className="tabular-nums text-earth-900">{formatINR(order.totalAmount)}</strong>.
          Estimated delivery: <strong className="text-earth-900">{order.delivery.estimatedDays}</strong>.
        </p>

        {/* Itemized Receipt */}
        <div className="mt-6 border-t border-cream-200 pt-5">
          <h2 className="font-display text-base font-semibold text-earth-900">
            Order Summary
          </h2>
          <ul className="mt-3 divide-y divide-cream-200 text-sm">
            {order.items.map((item) => (
              <li
                key={`${item.productName}-${item.quantityKg}`}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <span className="text-earth-800">
                  {item.productName} ({formatWeightLabel(item.quantityKg)})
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
              <span>Total Amount (UPI: {order.payment.upiId})</span>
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
          <p className="tabular-nums">
            {order.customer.mobile}
            {order.customer.alternateMobile ? ` · Alt: ${order.customer.alternateMobile}` : ''}
          </p>
          <p className="mt-1 leading-relaxed">
            {order.customer.houseStreet ? `${order.customer.houseStreet}, ` : ''}
            {order.customer.address}, {order.customer.village}, {order.customer.city},{' '}
            {order.customer.district}, {order.customer.state} — {order.customer.pincode}
          </p>
          {order.customer.landmark && (
            <p className="mt-0.5 text-xs text-earth-600">Landmark: {order.customer.landmark}</p>
          )}
          {order.customer.deliveryInstructions && (
            <p className="mt-0.5 text-xs text-earth-600">
              Order Notes: {order.customer.deliveryInstructions}
            </p>
          )}
        </div>

        {/* Support */}
        <div className="mt-6 rounded-xl border border-cream-200 bg-cream-50 p-4 text-xs text-earth-700">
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
