import type { Hotel } from '../types';
import { fmt, hotelMinPrice } from '../lib/store';
import { Stars } from './ui';

export function HotelCard({ hotel }: { hotel: Hotel }) {
  return (
    <a
      href={`#/hotel/${hotel.id}`}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative h-52 overflow-hidden">
        <img
          src={hotel.images[0]}
          alt={hotel.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        {hotel.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-teal-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
            Featured
          </span>
        )}
        <span className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-sm font-bold text-slate-900 shadow">
          {fmt(hotelMinPrice(hotel.id))}<span className="text-xs font-medium text-slate-500">/night</span>
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-slate-900 group-hover:text-teal-700">{hotel.name}</h3>
          {hotel.rating > 0 && (
            <span className="shrink-0 rounded-md bg-teal-600 px-1.5 py-0.5 text-xs font-bold text-white">{hotel.rating}</span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-slate-500">📍 {hotel.city}, {hotel.country}</p>
        <div className="mt-1.5 flex items-center gap-2">
          <Stars rating={hotel.rating} />
          <span className="text-xs text-slate-400">({hotel.reviewCount} reviews)</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {hotel.amenities.slice(0, 4).map((a) => (
            <span key={a} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{a}</span>
          ))}
          {hotel.amenities.length > 4 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">+{hotel.amenities.length - 4}</span>
          )}
        </div>
      </div>
    </a>
  );
}
