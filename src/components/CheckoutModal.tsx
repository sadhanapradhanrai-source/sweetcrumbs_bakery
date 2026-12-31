import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  CreditCard,
  Landmark,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DELIVERY_SLOTS,
  formatINR,
  type OrderQuote,
  type PaymentMethod,
  type PaymentSettings,
  type PublicTrackedOrder,
} from '../../shared/catalog';
import { fetchOrderQuote, fetchPaymentSettings, placeOrder } from '../utils/api';
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  isValidCardLuhn,
  isValidExpiry,
  isValidIndianPhone,
  isValidPincode,
  isValidUpiId,
} from '../utils/format';
import type { CartEntry } from './CartDrawer';

const BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'State Bank of India',
  'Axis Bank',
  'Kotak Mahindra Bank',
];

interface CheckoutModalProps {
  open: boolean;
  items: CartEntry[];
  appliedPromoCode: string;
  onClose: () => void;
  onOrderSuccess: (order: PublicTrackedOrder) => void;
  onTrackOrder: (orderId: string) => void;
}

export function CheckoutModal({
  open,
  items,
  appliedPromoCode,
  onClose,
  onOrderSuccess,
  onTrackOrder,
}: CheckoutModalProps) {
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [step, setStep] = useState<'address' | 'payment' | 'verifying' | 'success'>('address');
  const [confirmedOrder, setConfirmedOrder] = useState<PublicTrackedOrder | null>(null);
  const [copied, setCopied] = useState(false);

  // Delivery fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Jaipur');
  const [pincode, setPincode] = useState('');
  const [deliverySlot, setDeliverySlot] = useState<string>(DELIVERY_SLOTS[0].id);
  const [deliveryNote, setDeliveryNote] = useState('');

  // Payment fields (raw card data never leaves browser memory)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState(BANKS[0]);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [storePayment, setStorePayment] = useState<PaymentSettings | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep('address');
    setPaymentMethod('upi');
    setFormError(null);
    setConfirmedOrder(null);
    setCopied(false);

    let cancelled = false;
    fetchOrderQuote(
      items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
        isEggless: i.isEggless,
        cakeMessage: i.cakeMessage,
      })),
      appliedPromoCode || undefined
    )
      .then((q) => {
        if (!cancelled) {
          setQuote(q);
          setQuoteError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setQuoteError(err instanceof Error ? err.message : 'Unable to load order summary.');
        }
      });

    fetchPaymentSettings()
      .then((settings) => {
        if (!cancelled) setStorePayment(settings);
      })
      .catch(() => {
        if (!cancelled) setStorePayment(null);
      });

    return () => {
      cancelled = true;
    };
  }, [open, items, appliedPromoCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && step !== 'verifying') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, step, onClose]);

  if (!open) return null;

  const validateAddressFields = (): string | null => {
    if (name.trim().length < 2) {
      return 'Please enter the recipient full name.';
    }
    if (!isValidIndianPhone(phone)) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address or leave it blank.';
    }
    if (address.trim().length < 8) {
      return 'Please enter a complete house/flat and street address.';
    }
    if (city.trim().length < 2) {
      return 'Please enter your city.';
    }
    if (!isValidPincode(pincode)) {
      return 'Please enter a valid 6-digit PIN code.';
    }
    return null;
  };

  const handleContinueToPayment = () => {
    const err = validateAddressFields();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setStep('payment');
  };

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (step === 'address') {
      handleContinueToPayment();
      return;
    }

    const addrErr = validateAddressFields();
    if (addrErr) {
      setStep('address');
      setFormError(addrErr);
      return;
    }

    let safePaymentPayload: {
      method: PaymentMethod;
      upiId?: string;
      cardBrand?: string;
      cardLast4?: string;
      bankName?: string;
    } = { method: paymentMethod };

    if (paymentMethod === 'upi') {
      if (!isValidUpiId(upiId)) {
        setFormError('Please enter a valid UPI ID (e.g., name@okicici or mobile@ybl).');
        return;
      }
      safePaymentPayload = { method: 'upi', upiId: upiId.trim() };
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!isValidCardLuhn(digits)) {
        setFormError('Please enter a valid card number.');
        return;
      }
      if (cardName.trim().length < 2) {
        setFormError('Please enter the name printed on your card.');
        return;
      }
      if (!isValidExpiry(cardExpiry)) {
        setFormError('Please enter a valid future expiry date (MM/YY).');
        return;
      }
      const cvvDigits = cardCvv.replace(/\D/g, '');
      if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        setFormError('Please enter a valid 3- or 4-digit CVV.');
        return;
      }
      // Only tokenized metadata (brand + last 4 digits) is transmitted; raw card number & CVV are cleared immediately.
      safePaymentPayload = {
        method: 'card',
        cardBrand: detectCardBrand(digits),
        cardLast4: digits.slice(-4),
      };
    } else if (paymentMethod === 'netbanking') {
      safePaymentPayload = { method: 'netbanking', bankName };
    }

    setSubmitting(true);
    setStep('verifying');

    try {
      // Brief encrypted-gateway verification transition
      await new Promise((resolve) => setTimeout(resolve, paymentMethod === 'cod' ? 500 : 1200));

      const order = await placeOrder({
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
          isEggless: i.isEggless,
          cakeMessage: i.cakeMessage,
        })),
        promoCode: appliedPromoCode || undefined,
        customer: {
          name: name.trim(),
          phone: phone.replace(/\D/g, ''),
          email: email.trim() || undefined,
          address: address.trim(),
          landmark: landmark.trim() || undefined,
          city: city.trim(),
          pincode: pincode.trim(),
          deliverySlot,
          deliveryNote: deliveryNote.trim() || undefined,
        },
        payment: safePaymentPayload,
      });

      // Clear sensitive card inputs from memory right after order placement
      setCardNumber('');
      setCardCvv('');
      setCardExpiry('');
      setConfirmedOrder(order);
      setStep('success');
      onOrderSuccess(order);
    } catch (err) {
      setStep('payment');
      setFormError(err instanceof Error ? err.message : 'Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyOrderId = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.orderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Secure checkout"
      onClick={() => {
        if (step !== 'verifying') onClose();
      }}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E4E0D8] bg-[#FAF9F6] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-[#4A1F24]" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              {step === 'success' ? 'Order Confirmed' : 'Secure Checkout'}
            </h2>
          </div>
          {step !== 'verifying' && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917]"
              aria-label="Close checkout"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {step === 'verifying' && (
          <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E4E0D8] border-t-[#4A1F24]" />
            <p className="mt-5 font-display text-2xl font-medium text-[#1C1917]">
              {paymentMethod === 'cod' ? 'Confirming your order' : 'Verifying payment securely'}
            </p>
            <p className="mt-2 max-w-sm text-sm text-[#57534E]">
              {paymentMethod === 'cod'
                ? 'Reserving fresh kitchen preparation and generating your tracking ID.'
                : 'Sandbox gateway verification in progress. Card numbers and CVVs are never stored on our server.'}
            </p>
          </div>
        )}

        {step === 'success' && confirmedOrder && (
          <div className="px-6 py-10 sm:px-10">
            <div className="mx-auto max-w-xl text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#2F5233]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-3xl font-medium text-[#1C1917]">
                Thank you, {confirmedOrder.customerFirstName}.
              </h3>
              <p className="mt-2 text-sm text-[#57534E]">
                Your 100% Pure Veg order from SWEET CRUMBS BY SADHANA is confirmed and is now being freshly prepared just for you.
              </p>

              <div className="mt-6 rounded-xl border border-[#E4E0D8] bg-white p-6 text-left">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E0D8] pb-4">
                  <div>
                    <p className="text-xs text-[#57534E]">Order Tracking ID</p>
                    <p className="mt-0.5 font-mono text-lg font-medium text-[#1C1917]">
                      {confirmedOrder.orderId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={copyOrderId}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E0D8] px-3 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copied ? 'Copied' : 'Copy ID'}</span>
                  </button>
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-[#57534E]">Estimated delivery</dt>
                    <dd className="mt-0.5 font-medium text-[#1C1917]">{confirmedOrder.estimatedDelivery}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#57534E]">Total amount</dt>
                    <dd className="mt-0.5 font-semibold text-[#1C1917] tabular-nums">
                      {formatINR(confirmedOrder.total)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#57534E]">Payment</dt>
                    <dd className="mt-0.5 font-medium text-[#1C1917]">{confirmedOrder.payment.detail}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#57534E]">Reference</dt>
                    <dd className="mt-0.5 font-mono text-xs text-[#1C1917]">{confirmedOrder.payment.reference}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTrackOrder(confirmedOrder.orderId);
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-6 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#361519]"
                >
                  Track Live Order Status
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] bg-white px-6 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        )}

        {(step === 'address' || step === 'payment') && (
          <form onSubmit={validateAndSubmit} className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-12 lg:p-8">
            <div className="space-y-6 lg:col-span-7">
              {/* 2-Step Progress Indicator */}
              <div className="flex items-center gap-3 border-b border-[#E4E0D8] pb-4 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setStep('address');
                  }}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 transition-colors ${
                    step === 'address'
                      ? 'bg-[#4A1F24] text-[#FAF9F6]'
                      : 'bg-[#2F5233]/10 text-[#2F5233]'
                  }`}
                >
                  <span>1. Name &amp; Full Address</span>
                </button>
                <span className="text-[#A8A29E]" aria-hidden="true">→</span>
                <button
                  type="button"
                  onClick={handleContinueToPayment}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 transition-colors ${
                    step === 'payment'
                      ? 'bg-[#4A1F24] text-[#FAF9F6]'
                      : 'bg-[#F3F1EC] text-[#57534E]'
                  }`}
                >
                  <span>2. Payment (UPI / QR)</span>
                </button>
              </div>

              {step === 'address' && (
                <section>
                  <h3 className="font-display text-lg font-medium text-[#1C1917]">
                    Enter Name &amp; Full Delivery Address
                  </h3>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Fill in your details first, then proceed to UPI / QR payment.
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="co-name" className="block text-xs font-medium text-[#57534E]">
                        Full Name *
                      </label>
                      <input
                        id="co-name"
                        type="text"
                        required
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Priya Sharma"
                        className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917]"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-phone" className="block text-xs font-medium text-[#57534E]">
                        Mobile Number (India) *
                      </label>
                      <input
                        id="co-phone"
                        type="tel"
                        required
                        maxLength={14}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="98XXXXXXXX"
                        className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="co-address" className="block text-xs font-medium text-[#57534E]">
                        Full Address (House / Flat No., Building &amp; Street) *
                      </label>
                      <textarea
                        id="co-address"
                        rows={2}
                        required
                        maxLength={220}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Flat 3B, Palm Court, Station Road"
                        className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917]"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-landmark" className="block text-xs font-medium text-[#57534E]">
                        Landmark (Optional)
                      </label>
                      <input
                        id="co-landmark"
                        type="text"
                        maxLength={100}
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Near City Park"
                        className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="co-city" className="block text-xs font-medium text-[#57534E]">
                          City *
                        </label>
                        <input
                          id="co-city"
                          type="text"
                          required
                          maxLength={60}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917]"
                        />
                      </div>
                      <div>
                        <label htmlFor="co-pin" className="block text-xs font-medium text-[#57534E]">
                          PIN Code *
                        </label>
                        <input
                          id="co-pin"
                          type="text"
                          required
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="302006"
                          className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="co-email" className="block text-xs font-medium text-[#57534E]">
                        Email for Receipt (Optional)
                      </label>
                      <input
                        id="co-email"
                        type="email"
                        maxLength={100}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917]"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <span className="block text-xs font-medium text-[#57534E]">Delivery Slot</span>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {DELIVERY_SLOTS.map((slot) => {
                        const active = deliverySlot === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => setDeliverySlot(slot.id)}
                            className={`cursor-pointer rounded-lg border p-3 text-left transition-colors ${
                              active
                                ? 'border-[#4A1F24] bg-[#4A1F24]/5'
                                : 'border-[#E4E0D8] bg-white hover:border-[#1C1917]/30'
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#1C1917]">{slot.label}</p>
                            <p className="mt-0.5 text-[11px] text-[#57534E]">{slot.hint}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4">
                    <label htmlFor="co-note" className="block text-xs font-medium text-[#57534E]">
                      Delivery Instructions (Optional)
                    </label>
                    <input
                      id="co-note"
                      type="text"
                      maxLength={180}
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                      placeholder="e.g., Surprise delivery, call on arrival"
                      className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917]"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="mt-4 rounded-lg bg-[#9B1C1C]/8 px-3.5 py-2.5 text-xs font-medium text-[#9B1C1C]">
                      {formError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleContinueToPayment}
                    className="mt-5 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#4A1F24] px-5 py-3 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#361519]"
                  >
                    <span>Continue to Payment (UPI / QR)</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </section>
              )}

              {step === 'payment' && (
                <section className="space-y-5">
                  {/* Compact Summary of Step 1 Address */}
                  <div className="flex items-start justify-between gap-4 rounded-xl border border-[#E4E0D8] bg-white p-4">
                    <div className="min-w-0 text-xs leading-relaxed text-[#57534E]">
                      <p className="font-semibold text-[#1C1917]">
                        {name} · <span className="tabular-nums font-normal">{phone}</span>
                      </p>
                      <p className="mt-0.5">
                        {address}
                        {landmark ? `, ${landmark}` : ''}, {city} - {pincode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setStep('address');
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-medium text-[#1C1917]">
                        Choose Payment Method
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#57534E]">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#2F5233]" aria-hidden="true" />
                        Demo sandbox · No real charge
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(
                        [
                          { id: 'upi', label: 'UPI / QR', Icon: Smartphone },
                          { id: 'card', label: 'Card', Icon: CreditCard },
                          { id: 'netbanking', label: 'Net Banking', Icon: Landmark },
                          { id: 'cod', label: 'Cash on Delivery', Icon: Truck },
                        ] as const
                      ).map(({ id, label, Icon }) => {
                        const active = paymentMethod === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setPaymentMethod(id);
                              setFormError(null);
                            }}
                            className={`flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#4A1F24] bg-[#4A1F24] text-[#FAF9F6]'
                                : 'border-[#E4E0D8] bg-white text-[#1C1917] hover:border-[#1C1917]/30'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            <span className="whitespace-nowrap">{label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 rounded-xl border border-[#E4E0D8] bg-white p-4 sm:p-5">
                      {paymentMethod === 'upi' && (
                        <div className="space-y-4">
                          <div className="flex flex-col items-center gap-4 rounded-xl border border-[#D8BE94] bg-[#FAF6EE] p-4 sm:flex-row sm:items-center">
                            {storePayment?.qrCodeDataUrl ? (
                              <div className="shrink-0 overflow-hidden rounded-lg border border-[#E4E0D8] bg-white p-2 shadow-xs">
                                <img
                                  src={storePayment.qrCodeDataUrl}
                                  alt={`UPI QR code for ${storePayment.merchantName}`}
                                  referrerPolicy="no-referrer"
                                  className="h-40 w-40 object-contain"
                                />
                              </div>
                            ) : (
                              <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-[#C7B391] bg-white px-3 text-center text-[11px] text-[#78716C]">
                                <QrCode className="mb-1.5 h-8 w-8 text-[#A8A29E]" aria-hidden="true" />
                                <span>QR code can be uploaded in Admin</span>
                              </div>
                            )}

                            <div className="min-w-0 flex-1 text-center sm:text-left">
                              <p className="text-xs font-medium text-[#6B4E2E]">Scan QR or Pay via UPI</p>
                              <p className="mt-0.5 font-display text-base font-medium text-[#1C1917]">
                                {storePayment?.merchantName || 'SWEET CRUMBS BY SADHANA'}
                              </p>
                              {storePayment?.upiId ? (
                                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                  <span className="font-mono text-sm font-medium text-[#4A1F24]">
                                    {storePayment.upiId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(storePayment.upiId);
                                        setCopiedUpi(true);
                                        setTimeout(() => setCopiedUpi(false), 1800);
                                      } catch {
                                        setCopiedUpi(false);
                                      }
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D8BE94] bg-white px-2.5 py-1 text-[11px] font-medium text-[#4A1F24] hover:bg-[#F7EFE2]"
                                  >
                                    <Copy className="h-3 w-3" aria-hidden="true" />
                                    <span>{copiedUpi ? 'Copied' : 'Copy UPI ID'}</span>
                                  </button>
                                </div>
                              ) : (
                                <p className="mt-1.5 text-xs text-[#6B4E2E]">
                                  Store UPI ID will appear here once saved in Admin Settings.
                                </p>
                              )}
                              {storePayment?.paymentNote && (
                                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                                  {storePayment.paymentNote}
                                </p>
                              )}
                            </div>
                          </div>

                          <div>
                            <label htmlFor="pay-upi" className="block text-xs font-medium text-[#57534E]">
                              Enter Your UPI ID to Confirm (GPay, PhonePe, Paytm, BHIM) *
                            </label>
                            <input
                              id="pay-upi"
                              type="text"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              placeholder="yourname@okicici"
                              className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
                            />
                            <p className="mt-1.5 text-xs text-[#57534E]">
                              Enter your UPI ID (example: <span className="font-mono">name@okicici</span>) after scanning the QR code.
                            </p>
                          </div>
                        </div>
                      )}

                      {paymentMethod === 'card' && (
                        <div className="space-y-3">
                          <div>
                            <label htmlFor="pay-card-num" className="block text-xs font-medium text-[#57534E]">
                              Card Number
                            </label>
                            <input
                              id="pay-card-num"
                              type="text"
                              inputMode="numeric"
                              value={cardNumber}
                              onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                              placeholder="4242 4242 4242 4242"
                              autoComplete="off"
                              className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-sm text-[#1C1917]"
                            />
                          </div>
                          <div>
                            <label htmlFor="pay-card-name" className="block text-xs font-medium text-[#57534E]">
                              Cardholder Name
                            </label>
                            <input
                              id="pay-card-name"
                              type="text"
                              value={cardName}
                              onChange={(e) => setCardName(e.target.value)}
                              placeholder="PRIYA SHARMA"
                              autoComplete="off"
                              className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label htmlFor="pay-card-exp" className="block text-xs font-medium text-[#57534E]">
                                Expiry (MM/YY)
                              </label>
                              <input
                                id="pay-card-exp"
                                type="text"
                                inputMode="numeric"
                                value={cardExpiry}
                                onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                                placeholder="12/28"
                                autoComplete="off"
                                className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-sm text-[#1C1917]"
                              />
                            </div>
                            <div>
                              <label htmlFor="pay-card-cvv" className="block text-xs font-medium text-[#57534E]">
                                CVV
                              </label>
                              <input
                                id="pay-card-cvv"
                                type="password"
                                inputMode="numeric"
                                maxLength={4}
                                value={cardCvv}
                                onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                placeholder="•••"
                                autoComplete="off"
                                className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-sm text-[#1C1917]"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#57534E]">
                            Only the card brand and last 4 digits are recorded for your receipt. Full card numbers and CVVs are never sent or stored.
                          </p>
                        </div>
                      )}

                      {paymentMethod === 'netbanking' && (
                        <div>
                          <label htmlFor="pay-bank" className="block text-xs font-medium text-[#57534E]">
                            Choose your bank
                          </label>
                          <select
                            id="pay-bank"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
                          >
                            {BANKS.map((bank) => (
                              <option key={bank} value={bank}>
                                {bank}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {paymentMethod === 'cod' && (
                        <p className="text-sm leading-relaxed text-[#57534E]">
                          Pay the exact order total in cash or via our rider’s UPI QR code when your freshly baked box arrives at your doorstep.
                        </p>
                      )}
                    </div>

                    {formError && (
                      <p role="alert" className="mt-3 rounded-lg bg-[#9B1C1C]/8 px-3.5 py-2.5 text-xs font-medium text-[#9B1C1C]">
                        {formError}
                      </p>
                    )}
                  </div>
                </section>
              )}
            </div>

            <aside className="lg:col-span-5">
              <div className="sticky top-20 rounded-xl border border-[#E4E0D8] bg-white p-5 sm:p-6">
                <h3 className="font-display text-lg font-medium text-[#1C1917]">Order Summary</h3>

                {quoteError && (
                  <p className="mt-3 text-xs text-[#9B1C1C]">{quoteError}</p>
                )}

                {quote && (
                  <>
                    <ul className="mt-4 divide-y divide-[#E4E0D8] text-sm">
                      {quote.items.map((item, idx) => (
                        <li key={`${item.productId}-${item.variantId}-${idx}`} className="flex justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="font-medium text-[#1C1917]">
                              {item.quantity} × {item.productName}
                            </p>
                            <p className="text-xs text-[#57534E]">
                              {item.variantLabel} · <span className="text-[#2F5233]">100% Pure Veg</span>
                            </p>
                          </div>
                          <span className="shrink-0 tabular-nums text-[#1C1917]">
                            {formatINR(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <dl className="mt-4 space-y-2 border-t border-[#E4E0D8] pt-4 text-sm">
                      <div className="flex justify-between text-[#57534E]">
                        <dt>Subtotal</dt>
                        <dd className="tabular-nums text-[#1C1917]">{formatINR(quote.subtotal)}</dd>
                      </div>
                      {quote.discount > 0 && (
                        <div className="flex justify-between text-[#2F5233]">
                          <dt>Discount ({quote.promoCodeApplied})</dt>
                          <dd className="tabular-nums">−{formatINR(quote.discount)}</dd>
                        </div>
                      )}
                      <div className="flex justify-between text-[#57534E]">
                        <dt>Home Delivery</dt>
                        <dd className="tabular-nums text-[#1C1917]">
                          {quote.deliveryFee === 0 ? 'Free' : formatINR(quote.deliveryFee)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[#57534E]">
                        <dt>GST (5%)</dt>
                        <dd className="tabular-nums text-[#1C1917]">{formatINR(quote.tax)}</dd>
                      </div>
                      <div className="flex justify-between border-t border-[#E4E0D8] pt-3 text-base font-semibold text-[#1C1917]">
                        <dt>Total Payable</dt>
                        <dd className="tabular-nums">{formatINR(quote.total)}</dd>
                      </div>
                    </dl>
                  </>
                )}

                {step === 'address' ? (
                  <button
                    type="button"
                    disabled={!quote}
                    onClick={handleContinueToPayment}
                    className="mt-5 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#4A1F24] px-5 py-3 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#361519] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>Next: Pay via UPI / QR</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || !quote}
                    className="mt-5 flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-5 py-3 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#361519] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {paymentMethod === 'cod'
                      ? `Place Order · ${quote ? formatINR(quote.total) : ''}`
                      : `Confirm & Pay · ${quote ? formatINR(quote.total) : ''}`}
                  </button>
                )}
                <p className="mt-2.5 text-center text-[11px] text-[#57534E]">
                  100% Pure Veg · Freshly made only after order confirmation
                </p>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
