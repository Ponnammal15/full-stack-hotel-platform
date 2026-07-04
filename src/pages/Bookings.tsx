import { useState } from 'react';
import {
  bookingsForUser, cancelBooking, fmt, getHotel, paymentForBooking,
} from '../lib/store';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui';

export function Bookings() {
  const { user } = useAuth();
  const [, force] = useState(0);

  if (!user) {
    return <div className="mx-auto max-w-2xl px-4 py-24 text-center text-slate-600">Please <a className="text-teal-600 underline" href="#/auth">sign in</a> to see your bookings.</div>;
  }

  const bookings = bookingsForUser(user.id);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-slate-900">My Bookings</h1>
      <p className="mb-8 text-sm text-slate-500">Track, manage and download receipts for all your stays.</p>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <div className="mb-2 text-4xl">🧳</div>
          <h3 className="font-bold text-slate-900">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-500">When you book a stay, it will appear here.</p>
          <a href="#/hotels" className="mt-4 inline-block rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700">Explore hotels</a>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((b) => {
            const hotel = getHotel(b.hotelId);
            const payment = paymentForBooking(b.id);
            const cancellable = ['pending', 'confirmed'].includes(b.status);
            return (
              <div key={b.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 p-5 sm:flex-row">
                  {hotel && <img src={hotel.images[0]} alt="" className="h-32 w-full rounded-xl object-cover sm:w-48" loading="lazy" />}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900">
                        <a href={`#/hotel/${b.hotelId}`} className="hover:text-teal-700">{hotel?.name || 'Hotel'}</a>
                      </h3>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-sm text-slate-500">{hotel?.city}, {hotel?.country} · Ref <span className="font-mono">{b.ref}</span></p>
                    <div className="mt-2 grid gap-x-6 gap-y-1 text-sm text-slate-600 sm:grid-cols-2">
                      <span>📅 {b.checkIn} → {b.checkOut} ({b.nights}n)</span>
                      <span>👥 {b.guests} guests · {b.roomIds.length} room{b.roomIds.length > 1 ? 's' : ''}</span>
                      <span>💰 Total: <b className="text-slate-900">{fmt(b.total)}</b>{b.discount > 0 && <span className="ml-1 text-emerald-600">(saved {fmt(b.discount)})</span>}</span>
                      {payment && (
                        <span>
                          🧾 {payment.method.toUpperCase()} · <span className="font-mono text-xs">{payment.txnId}</span>
                          {payment.status === 'refunded' && <span className="ml-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">Refunded</span>}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* status tracker */}
                <div className="flex items-center gap-1 border-t border-slate-100 bg-slate-50 px-5 py-3">
                  {(['pending', 'confirmed', 'checked_in', 'checked_out'] as const).map((s, i, arr) => {
                    const order = ['pending', 'confirmed', 'checked_in', 'checked_out'];
                    const idx = order.indexOf(b.status);
                    const done = b.status !== 'cancelled' && order.indexOf(s) <= idx;
                    return (
                      <div key={s} className="flex flex-1 items-center gap-1">
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold ${done ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                          {done ? '✓' : i + 1}
                        </span>
                        <span className={`hidden text-[11px] font-semibold sm:block ${done ? 'text-teal-700' : 'text-slate-400'}`}>
                          {s.replace('_', ' ')}
                        </span>
                        {i < arr.length - 1 && <span className={`mx-1 h-0.5 flex-1 rounded ${done ? 'bg-teal-400' : 'bg-slate-200'}`} />}
                      </div>
                    );
                  })}
                  {b.status === 'cancelled' && <span className="text-xs font-bold text-rose-500">Booking cancelled — refund processed</span>}
                </div>

                {cancellable && (
                  <div className="border-t border-slate-100 px-5 py-3 text-right">
                    <button
                      onClick={() => {
                        if (confirm('Cancel this booking? A full refund will be issued to your original payment method.')) {
                          cancelBooking(b.id);
                          force((x) => x + 1);
                        }
                      }}
                      className="rounded-lg border border-rose-300 px-4 py-1.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Cancel booking
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
