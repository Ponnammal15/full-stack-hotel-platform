import { useMemo, useState } from 'react';
import {
  createBooking, fmt, getHotel, getRooms, quote, validateCoupon,
} from '../lib/store';
import type { Booking, Coupon, Payment, PaymentMethod } from '../types';
import { useAuth } from '../context/AuthContext';
import { Field, inputCls } from '../components/ui';

const METHODS: Array<{ id: PaymentMethod; name: string; icon: string; note: string }> = [
  { id: 'stripe', name: 'Stripe', icon: '💳', note: 'International cards via Stripe' },
  { id: 'razorpay', name: 'Razorpay', icon: '🇮🇳', note: 'Cards, UPI & wallets (India)' },
  { id: 'upi', name: 'UPI', icon: '📱', note: 'GPay, PhonePe, Paytm' },
  { id: 'card', name: 'Credit / Debit Card', icon: '🏦', note: 'Visa, Mastercard, Amex, RuPay' },
  { id: 'netbanking', name: 'Net Banking', icon: '🌐', note: '50+ supported banks' },
];

export function Checkout({ hotelId, params }: { hotelId: number; params: URLSearchParams }) {
  const { user } = useAuth();
  const hotel = getHotel(hotelId);
  const roomIds = (params.get('rooms') || '').split(',').map(Number).filter(Boolean);
  const checkIn = params.get('in') || '';
  const checkOut = params.get('out') || '';
  const guests = +(params.get('guests') || 2);

  const rooms = useMemo(() => getRooms(hotelId).filter((r) => roomIds.includes(r.id)), [hotelId]);

  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('stripe');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ booking: Booking; payment: Payment } | null>(null);

  if (!user) return <Center>Please <a className="text-teal-600 underline" href="#/auth">sign in</a> to complete your booking.</Center>;
  if (!hotel || rooms.length === 0) return <Center>Invalid booking session. <a className="text-teal-600 underline" href="#/hotels">Start over</a></Center>;

  const q = quote(roomIds, checkIn, checkOut, coupon);

  const applyCoupon = () => {
    try {
      const c = validateCoupon(couponInput, user.id);
      setCoupon(c);
      setCouponMsg({ ok: true, text: `${c.code} applied — ${c.discountPct}% off!` });
    } catch (e) {
      setCoupon(null);
      setCouponMsg({ ok: false, text: (e as Error).message });
    }
  };

  const pay = () => {
    setProcessing(true);
    setError('');
    setTimeout(() => {
      try {
        const res = createBooking({
          customerId: user.id, hotelId, roomIds, checkIn, checkOut, guests,
          couponCode: coupon?.code || null, method,
        });
        setResult(res);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setProcessing(false);
      }
    }, 1400);
  };

  /* ---- Confirmation screen ---- */
  if (result) {
    const { booking, payment } = result;
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-3xl">✅</div>
          <h1 className="text-2xl font-extrabold text-slate-900">Booking Confirmed!</h1>
          <p className="mt-1 text-sm text-slate-500">
            A confirmation email with your e-voucher has been sent to <b>{user.email}</b>.
          </p>

          <div className="mt-6 rounded-xl bg-slate-50 p-5 text-left text-sm">
            <Row k="Booking reference" v={booking.ref} bold />
            <Row k="Hotel" v={`${hotel.name}, ${hotel.city}`} />
            <Row k="Rooms" v={rooms.map((r) => `${r.type} #${r.roomNumber}`).join(', ')} />
            <Row k="Stay" v={`${booking.checkIn} → ${booking.checkOut} (${booking.nights} nights, ${booking.guests} guests)`} />
            <div className="my-3 border-t border-slate-200" />
            <Row k="Subtotal" v={fmt(booking.subtotal)} />
            {booking.discount > 0 && <Row k={`Coupon (${booking.couponCode})`} v={`−${fmt(booking.discount)}`} green />}
            <Row k="Taxes & fees (12%)" v={fmt(booking.taxes)} />
            <Row k="Total paid" v={fmt(booking.total)} bold />
            <div className="my-3 border-t border-slate-200" />
            <Row k="Payment method" v={METHODS.find((m) => m.id === payment.method)?.name || payment.method} />
            <Row k="Transaction ID" v={payment.txnId} mono />
          </div>

          <div className="mt-6 flex justify-center gap-3">
            <a href="#/bookings" className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700">View my bookings</a>
            <button onClick={() => window.print()} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">Print receipt</button>
          </div>
        </div>
      </div>
    );
  }

  /* ---- Checkout form ---- */
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-slate-900">Secure Checkout</h1>
      <p className="mb-8 text-sm text-slate-500">🔒 Payments are encrypted end-to-end. You won't be charged until you confirm.</p>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {/* Guest */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-bold text-slate-900">1 · Guest details</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name"><input className={inputCls} defaultValue={user.name} readOnly /></Field>
              <Field label="Email"><input className={inputCls} defaultValue={user.email} readOnly /></Field>
              <Field label="Phone"><input className={inputCls} defaultValue={user.phone} readOnly /></Field>
              <Field label="Guests"><input className={inputCls} defaultValue={guests} readOnly /></Field>
            </div>
          </section>

          {/* Coupon */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-bold text-slate-900">2 · Coupon code</h2>
            <div className="flex gap-2">
              <input
                className={inputCls + ' uppercase'}
                placeholder="e.g. SUMMER25"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
              />
              <button onClick={applyCoupon} className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700">Apply</button>
            </div>
            {couponMsg && (
              <p className={`mt-2 text-sm font-semibold ${couponMsg.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{couponMsg.text}</p>
            )}
            <p className="mt-2 text-xs text-slate-400">Try WELCOME10 (first booking), SUMMER25 or FESTIVE15 — see <a href="#/offers" className="text-teal-600 underline">all offers</a>.</p>
          </section>

          {/* Payment */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-bold text-slate-900">3 · Payment method</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMethod(m.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left ${method === m.id ? 'border-teal-500 bg-teal-50 ring-1 ring-teal-200' : 'border-slate-200 hover:border-teal-300'}`}
                >
                  <span className="text-2xl">{m.icon}</span>
                  <span>
                    <span className="block text-sm font-bold text-slate-900">{m.name}</span>
                    <span className="block text-xs text-slate-500">{m.note}</span>
                  </span>
                </button>
              ))}
            </div>

            {(method === 'stripe' || method === 'card') && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2"><Field label="Card number"><input className={inputCls} placeholder="4242 4242 4242 4242" /></Field></div>
                <Field label="Expiry"><input className={inputCls} placeholder="MM / YY" /></Field>
                <Field label="CVC"><input className={inputCls} placeholder="•••" /></Field>
              </div>
            )}
            {method === 'upi' && (
              <div className="mt-4"><Field label="UPI ID"><input className={inputCls} placeholder="yourname@okbank" /></Field></div>
            )}
            {method === 'netbanking' && (
              <div className="mt-4">
                <Field label="Select bank">
                  <select className={inputCls}>
                    {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'].map((b) => <option key={b}>{b}</option>)}
                  </select>
                </Field>
              </div>
            )}
            {method === 'razorpay' && (
              <p className="mt-4 rounded-lg bg-blue-50 p-3 text-xs text-blue-700">You'll be redirected to the Razorpay secure checkout to complete payment with UPI, cards or wallets.</p>
            )}
          </section>

          {error && <p className="rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-600">{error}</p>}
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-lg lg:sticky lg:top-20">
          <img src={hotel.images[0]} alt="" className="mb-3 h-36 w-full rounded-xl object-cover" />
          <h3 className="font-bold text-slate-900">{hotel.name}</h3>
          <p className="text-sm text-slate-500">{hotel.city}, {hotel.country}</p>
          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            <b>{checkIn}</b> → <b>{checkOut}</b> · {q.nights} night{q.nights > 1 ? 's' : ''} · {guests} guests
          </div>
          <div className="mt-4 space-y-1.5 text-sm">
            {rooms.map((r) => (
              <div key={r.id} className="flex justify-between text-slate-600">
                <span>{r.type} #{r.roomNumber}</span><span>{fmt(r.price)} / night</span>
              </div>
            ))}
            <div className="my-2 border-t border-slate-100" />
            <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{fmt(q.subtotal)}</span></div>
            {q.discount > 0 && <div className="flex justify-between font-semibold text-emerald-600"><span>Discount</span><span>−{fmt(q.discount)}</span></div>}
            <div className="flex justify-between text-slate-600"><span>Taxes & fees (12%)</span><span>{fmt(q.taxes)}</span></div>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
              <span>Total</span><span>{fmt(q.total)}</span>
            </div>
          </div>
          <button
            onClick={pay}
            disabled={processing}
            className="mt-5 w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow hover:bg-teal-700 disabled:bg-slate-400"
          >
            {processing ? 'Processing payment…' : `Pay ${fmt(q.total)} securely`}
          </button>
          <p className="mt-2 text-center text-xs text-slate-400">By paying you agree to our terms & cancellation policy.</p>
        </aside>
      </div>
    </div>
  );
}

function Row({ k, v, bold, green, mono }: { k: string; v: string; bold?: boolean; green?: boolean; mono?: boolean }) {
  return (
    <div className="flex justify-between py-0.5">
      <span className="text-slate-500">{k}</span>
      <span className={`${bold ? 'font-extrabold text-slate-900' : 'text-slate-700'} ${green ? 'font-semibold text-emerald-600' : ''} ${mono ? 'font-mono text-xs' : ''}`}>{v}</span>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-2xl px-4 py-24 text-center text-slate-600">{children}</div>;
}
