import { useMemo, useState } from 'react';
import { allAmenities, allCities, db, searchHotels } from '../lib/store';
import type { SearchFilters } from '../types';
import { HotelCard } from '../components/HotelCard';
import { Field, inputCls } from '../components/ui';

export function Hotels({ params }: { params: URLSearchParams }) {
  const [q, setQ] = useState(params.get('q') || '');
  const [city, setCity] = useState(params.get('city') || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [roomType, setRoomType] = useState('');
  const [sort, setSort] = useState<SearchFilters['sort']>('popular');
  const [page, setPage] = useState(1);

  const filters: SearchFilters = useMemo(() => ({
    q: q || undefined,
    city: city || undefined,
    minPrice: minPrice ? +minPrice : undefined,
    maxPrice: maxPrice ? +maxPrice : undefined,
    minRating: minRating || undefined,
    amenities: amenities.length ? amenities : undefined,
    roomType: roomType || undefined,
    sort, page,
  }), [q, city, minPrice, maxPrice, minRating, amenities, roomType, sort, page]);

  const result = searchHotels(filters);
  const toggleAmenity = (a: string) => {
    setPage(1);
    setAmenities((prev) => prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]);
  };

  const clearAll = () => {
    setQ(''); setCity(''); setMinPrice(''); setMaxPrice('');
    setMinRating(0); setAmenities([]); setRoomType(''); setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Explore Hotels</h1>
      <p className="mb-6 text-sm text-slate-500">{result.total} propert{result.total === 1 ? 'y' : 'ies'} found</p>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Filters */}
        <aside className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Filters</h2>
            <button onClick={clearAll} className="text-xs font-semibold text-teal-600 hover:underline">Clear all</button>
          </div>

          <Field label="Search">
            <input className={inputCls} placeholder="Hotel or destination" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </Field>

          <Field label="City">
            <select className={inputCls} value={city} onChange={(e) => { setCity(e.target.value); setPage(1); }}>
              <option value="">All cities</option>
              {allCities().map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label="Min price">
              <input type="number" className={inputCls} placeholder="$0" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1); }} />
            </Field>
            <Field label="Max price">
              <input type="number" className={inputCls} placeholder="$500" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }} />
            </Field>
          </div>

          <Field label="Minimum rating">
            <div className="flex gap-1.5">
              {[0, 3, 4, 4.5].map((r) => (
                <button
                  key={r}
                  onClick={() => { setMinRating(r); setPage(1); }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${minRating === r ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 text-slate-600 hover:border-teal-400'}`}
                >
                  {r === 0 ? 'Any' : `${r}+ ★`}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Room type">
            <select className={inputCls} value={roomType} onChange={(e) => { setRoomType(e.target.value); setPage(1); }}>
              <option value="">Any type</option>
              {['Standard', 'Deluxe', 'Suite', 'Executive'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>

          <Field label="Amenities">
            <div className="flex flex-wrap gap-1.5">
              {allAmenities().map((a) => (
                <button
                  key={a}
                  onClick={() => toggleAmenity(a)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium ${amenities.includes(a) ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-300 text-slate-600 hover:border-teal-400'}`}
                >
                  {a}
                </button>
              ))}
            </div>
          </Field>
        </aside>

        {/* Results */}
        <div>
          <div className="mb-4 flex items-center justify-end gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sort by</span>
            <select className={inputCls + ' !w-auto'} value={sort} onChange={(e) => setSort(e.target.value as SearchFilters['sort'])}>
              <option value="popular">Most popular</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="rating">Highest rated</option>
            </select>
          </div>

          {result.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
              <div className="mb-2 text-4xl">🏨</div>
              <h3 className="font-bold text-slate-900">No hotels match your filters</h3>
              <p className="mt-1 text-sm text-slate-500">Try widening your price range or removing some filters.</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((h) => <HotelCard key={h.id} hotel={h} />)}
            </div>
          )}

          {result.pages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: result.pages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`h-9 w-9 rounded-lg text-sm font-semibold ${p === page ? 'bg-teal-600 text-white' : 'border border-slate-300 text-slate-600 hover:border-teal-400'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Offers() {
  const active = db().coupons.filter((c) => c.status === 'active' && new Date(c.expiry) >= new Date());
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-slate-900">Deals & Offers</h1>
      <p className="mb-8 text-sm text-slate-500">Apply these coupon codes at checkout to save on your next stay.</p>
      <div className="grid gap-5 sm:grid-cols-2">
        {active.map((c) => (
          <div key={c.id} className="relative overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-6">
            <div className="absolute -right-6 -top-6 grid h-24 w-24 rotate-12 place-items-center rounded-2xl bg-teal-600/10 text-3xl">🎁</div>
            <div className="text-3xl font-extrabold text-teal-700">{c.discountPct}% OFF</div>
            <p className="mt-1 text-sm text-slate-600">{c.description}</p>
            <div className="mt-4 flex items-center gap-3">
              <code className="rounded-lg border-2 border-dashed border-teal-400 bg-white px-3 py-1.5 font-mono text-sm font-bold text-teal-700">{c.code}</code>
              {c.firstBookingOnly && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">First booking only</span>}
            </div>
            <p className="mt-3 text-xs text-slate-500">Valid until {new Date(c.expiry).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
