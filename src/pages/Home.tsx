import { useState } from 'react';
import { db, allCities } from '../lib/store';
import { navigate } from '../lib/router';
import { HotelCard } from '../components/HotelCard';
import { Field, inputCls } from '../components/ui';

const today = () => new Date().toISOString().slice(0, 10);
const plus = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export function Home() {
  const [q, setQ] = useState('');
  const [checkIn, setCheckIn] = useState(plus(1));
  const [checkOut, setCheckOut] = useState(plus(3));
  const [guests, setGuests] = useState(2);

  const hotels = db().hotels;
  const featured = hotels.filter((h) => h.featured);
  const cities = allCities().map((c) => ({
    city: c,
    count: hotels.filter((h) => h.city === c).length,
    img: hotels.find((h) => h.city === c)!.images[0],
  }));

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    p.set('in', checkIn); p.set('out', checkOut); p.set('guests', String(guests));
    navigate(`/hotels?${p.toString()}`);
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0">
          <img src={hotels[0].images[0]} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/70" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 pb-28 pt-24 text-center text-white">
          <p className="mb-3 inline-block rounded-full border border-white/30 bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest backdrop-blur">
            700+ hotels · 40 destinations · Best price guarantee
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Find your perfect stay, anywhere in the world
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-200">
            Handpicked resorts, heritage palaces and boutique villas — with instant confirmation and secure payments.
          </p>
        </div>

        {/* Search card */}
        <div className="relative mx-auto -mt-16 max-w-5xl px-4">
          <form onSubmit={search} className="grid gap-3 rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <Field label="Destination or hotel">
                <input className={inputCls} placeholder="Goa, Bali, New York…" value={q} onChange={(e) => setQ(e.target.value)} />
              </Field>
            </div>
            <Field label="Check-in">
              <input type="date" min={today()} className={inputCls} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
            </Field>
            <Field label="Check-out">
              <input type="date" min={checkIn} className={inputCls} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
            </Field>
            <div className="flex items-end gap-3">
              <Field label="Guests">
                <input type="number" min={1} max={10} className={inputCls} value={guests} onChange={(e) => setGuests(+e.target.value)} />
              </Field>
              <button className="h-[38px] shrink-0 rounded-lg bg-teal-600 px-5 text-sm font-bold text-white shadow hover:bg-teal-700">
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Featured Hotels</h2>
            <p className="text-sm text-slate-500">Curated stays loved by our guests</p>
          </div>
          <a href="#/hotels" className="text-sm font-semibold text-teal-600 hover:text-teal-700">View all →</a>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((h) => <HotelCard key={h.id} hotel={h} />)}
        </div>
      </section>

      {/* Destinations */}
      <section className="mx-auto max-w-7xl px-4 pt-16">
        <h2 className="text-2xl font-extrabold text-slate-900">Popular Destinations</h2>
        <p className="mb-6 text-sm text-slate-500">Where travellers are heading this season</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {cities.map((c) => (
            <a
              key={c.city}
              href={`#/hotels?city=${encodeURIComponent(c.city)}`}
              className="group relative h-40 overflow-hidden rounded-2xl"
            >
              <img src={c.img} alt={c.city} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
              <div className="absolute bottom-3 left-3 text-white">
                <div className="font-bold">{c.city}</div>
                <div className="text-xs text-slate-300">{c.count} propert{c.count > 1 ? 'ies' : 'y'}</div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Value props */}
      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="grid gap-6 rounded-2xl bg-teal-50 p-8 sm:grid-cols-3">
          {[
            ['🔒', 'Secure Payments', 'Stripe, Razorpay, UPI & net banking with full PCI compliance and instant receipts.'],
            ['⚡', 'Instant Confirmation', 'Real-time room availability with immediate booking confirmation and e-vouchers.'],
            ['💬', '24/7 Support', 'Dedicated support desk for changes, cancellations and refunds — anytime, anywhere.'],
          ].map(([icon, title, text]) => (
            <div key={title}>
              <div className="mb-2 text-3xl">{icon}</div>
              <h3 className="font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
