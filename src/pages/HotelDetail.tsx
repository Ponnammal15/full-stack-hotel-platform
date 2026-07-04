import { useMemo, useState } from 'react';
import {
  deleteReview, fmt, getHotel, getRooms, isRoomAvailable, upsertReview,
} from '../lib/store';
import { useAuth } from '../context/AuthContext';
import { navigate } from '../lib/router';
import { Field, Stars, inputCls } from '../components/ui';
import { db } from '../lib/store';

const plus = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export function HotelDetail({ id, params }: { id: number; params: URLSearchParams }) {
  const { user } = useAuth();
  const hotel = getHotel(id);
  const [mainImg, setMainImg] = useState(0);
  const [checkIn, setCheckIn] = useState(params.get('in') || plus(1));
  const [checkOut, setCheckOut] = useState(params.get('out') || plus(3));
  const [guests, setGuests] = useState(+(params.get('guests') || 2));
  const [selected, setSelected] = useState<number[]>([]);
  const [, force] = useState(0);

  const rooms = useMemo(() => getRooms(id), [id]);
  const nights = Math.max(1, Math.round((+new Date(checkOut) - +new Date(checkIn)) / 864e5));

  if (!hotel) {
    return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-slate-500">Hotel not found. <a className="text-teal-600 underline" href="#/hotels">Browse hotels</a></div>;
  }

  const reviews = db().reviews.filter((r) => r.hotelId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const myReview = user ? reviews.find((r) => r.customerId === user.id) : null;

  const toggleRoom = (rid: number) =>
    setSelected((s) => (s.includes(rid) ? s.filter((x) => x !== rid) : [...s, rid]));

  const selectedRooms = rooms.filter((r) => selected.includes(r.id));
  const subtotal = selectedRooms.reduce((s, r) => s + r.price, 0) * nights;
  const capacity = selectedRooms.reduce((s, r) => s + r.capacity, 0);

  const book = () => {
    if (!user) { navigate(`/auth?next=${encodeURIComponent(`/hotel/${id}`)}`); return; }
    const p = new URLSearchParams({
      rooms: selected.join(','), in: checkIn, out: checkOut, guests: String(guests),
    });
    navigate(`/checkout/${id}?${p.toString()}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">{hotel.name}</h1>
          <p className="mt-1 text-sm text-slate-500">📍 {hotel.address}, {hotel.city}, {hotel.state}, {hotel.country}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-teal-600 px-2.5 py-1 text-sm font-bold text-white">{hotel.rating || '—'}</span>
          <div>
            <Stars rating={hotel.rating} />
            <div className="text-xs text-slate-400">{hotel.reviewCount} verified reviews</div>
          </div>
        </div>
      </div>

      {/* Gallery */}
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <img src={hotel.images[mainImg]} alt={hotel.name} className="h-[420px] w-full rounded-2xl object-cover" />
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
          {hotel.images.slice(0, 3).map((img, i) => (
            <button key={i} onClick={() => setMainImg(i)} className={`overflow-hidden rounded-xl border-2 ${mainImg === i ? 'border-teal-500' : 'border-transparent'}`}>
              <img src={img} alt="" className="h-24 w-full object-cover lg:h-[132px]" loading="lazy" />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          {/* About */}
          <section>
            <h2 className="text-xl font-bold text-slate-900">About this property</h2>
            <p className="mt-2 leading-relaxed text-slate-600">{hotel.description}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {hotel.amenities.map((a) => (
                <span key={a} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm text-slate-600">✓ {a}</span>
              ))}
            </div>
          </section>

          {/* Rooms */}
          <section className="mt-10">
            <h2 className="text-xl font-bold text-slate-900">Choose your rooms</h2>
            <p className="mb-4 text-sm text-slate-500">
              Availability for <b>{checkIn}</b> → <b>{checkOut}</b> ({nights} night{nights > 1 ? 's' : ''})
            </p>
            <div className="space-y-3">
              {rooms.map((r) => {
                const avail = isRoomAvailable(r.id, checkIn, checkOut);
                const sel = selected.includes(r.id);
                return (
                  <div key={r.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${sel ? 'border-teal-500 bg-teal-50/60 ring-1 ring-teal-200' : 'border-slate-200 bg-white'} ${!avail ? 'opacity-60' : ''}`}>
                    <div>
                      <div className="font-bold text-slate-900">
                        {r.type} Room · #{r.roomNumber}
                        {!avail && <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-600">Booked for these dates</span>}
                      </div>
                      <div className="mt-0.5 text-sm text-slate-500">Sleeps {r.capacity} · Free cancellation · Breakfast included</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-lg font-extrabold text-slate-900">{fmt(r.price)}</div>
                        <div className="text-xs text-slate-400">per night</div>
                      </div>
                      <button
                        disabled={!avail}
                        onClick={() => toggleRoom(r.id)}
                        className={`rounded-lg px-4 py-2 text-sm font-bold ${sel ? 'bg-teal-600 text-white' : 'border border-teal-600 text-teal-700 hover:bg-teal-50'} disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400`}
                      >
                        {sel ? '✓ Selected' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Reviews */}
          <section className="mt-10">
            <h2 className="text-xl font-bold text-slate-900">Guest Reviews</h2>
            {user && user.role === 'customer' && (
              <ReviewForm
                hotelId={id}
                initial={myReview ? { rating: myReview.rating, text: myReview.text } : undefined}
                onSaved={() => force((x) => x + 1)}
              />
            )}
            <div className="mt-5 space-y-4">
              {reviews.length === 0 && <p className="text-sm text-slate-500">No reviews yet — be the first to review this property.</p>}
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-teal-100 text-sm font-bold text-teal-700">
                        {r.customerName.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {r.customerName}
                          {r.verified && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">✓ Verified stay</span>}
                        </div>
                        <div className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Stars rating={r.rating} />
                      {user && (user.id === r.customerId || user.role === 'admin') && (
                        <button onClick={() => { deleteReview(r.id); force((x) => x + 1); }} className="text-xs font-semibold text-rose-500 hover:underline">Delete</button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{r.text}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Booking sidebar */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-lg lg:sticky lg:top-20">
          <h3 className="mb-4 font-bold text-slate-900">Your stay</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Check-in">
              <input type="date" className={inputCls} value={checkIn} min={new Date().toISOString().slice(0, 10)} onChange={(e) => { setCheckIn(e.target.value); setSelected([]); }} />
            </Field>
            <Field label="Check-out">
              <input type="date" className={inputCls} value={checkOut} min={checkIn} onChange={(e) => { setCheckOut(e.target.value); setSelected([]); }} />
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Guests">
              <input type="number" min={1} max={12} className={inputCls} value={guests} onChange={(e) => setGuests(+e.target.value)} />
            </Field>
          </div>

          <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm">
            {selectedRooms.length === 0 ? (
              <p className="text-slate-500">Select one or more rooms to see your total.</p>
            ) : (
              <>
                {selectedRooms.map((r) => (
                  <div key={r.id} className="flex justify-between text-slate-600">
                    <span>{r.type} #{r.roomNumber} × {nights}n</span>
                    <span>{fmt(r.price * nights)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                  <span>Subtotal</span><span>{fmt(subtotal)}</span>
                </div>
                <p className="text-xs text-slate-400">+ 12% taxes at checkout · sleeps up to {capacity}</p>
                {capacity < guests && <p className="text-xs font-semibold text-amber-600">⚠ Selected rooms sleep {capacity}, but you have {guests} guests.</p>}
              </>
            )}
          </div>

          <button
            disabled={selected.length === 0}
            onClick={book}
            className="mt-4 w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {user ? 'Continue to checkout' : 'Sign in to book'}
          </button>
          <p className="mt-2 text-center text-xs text-slate-400">Free cancellation up to 24h before check-in</p>
        </aside>
      </div>
    </div>
  );
}

function ReviewForm({ hotelId, initial, onSaved }: {
  hotelId: number;
  initial?: { rating: number; text: string };
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const [rating, setRating] = useState(initial?.rating || 5);
  const [text, setText] = useState(initial?.text || '');
  const [done, setDone] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !text.trim()) return;
    upsertReview(user, hotelId, rating, text.trim());
    setDone(true);
    onSaved();
    setTimeout(() => setDone(false), 2500);
  };

  return (
    <form onSubmit={submit} className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-2 flex items-center gap-3">
        <span className="text-sm font-semibold text-slate-700">{initial ? 'Edit your review' : 'Write a review'}:</span>
        <div className="flex gap-0.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" onClick={() => setRating(i)} className={`text-xl ${i <= rating ? 'text-amber-400' : 'text-slate-300'}`}>★</button>
          ))}
        </div>
      </div>
      <textarea
        className={inputCls + ' min-h-[70px]'}
        placeholder="Share your experience with other travellers…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-2 flex items-center gap-3">
        <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700">
          {initial ? 'Update review' : 'Post review'}
        </button>
        {done && <span className="text-sm font-semibold text-emerald-600">✓ Saved!</span>}
      </div>
    </form>
  );
}
