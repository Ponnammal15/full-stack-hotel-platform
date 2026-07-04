import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { navigate } from '../lib/router';

export function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const isStaff = user && user.role !== 'customer';

  const link = 'rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-teal-50 hover:text-teal-700';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <a href="#/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-lg text-white">S</span>
          Stay<span className="text-teal-600">Hub</span>
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          <a href="#/" className={link}>Home</a>
          <a href="#/hotels" className={link}>Hotels</a>
          <a href="#/offers" className={link}>Offers</a>
          {user && <a href="#/bookings" className={link}>My Bookings</a>}
          {isStaff && <a href="#/admin" className={link}>Dashboard</a>}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <span className="text-sm text-slate-600">
                Hi, <b className="text-slate-900">{user.name.split(' ')[0]}</b>
                <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-500">{user.role}</span>
              </span>
              <button
                onClick={() => { logout(); navigate('/'); }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <a href="#/auth" className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">Sign in</a>
              <a href="#/auth?mode=register" className="rounded-lg bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-700">
                Sign up
              </a>
            </>
          )}
        </div>

        <button className="rounded-lg p-2 text-slate-600 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden" onClick={() => setOpen(false)}>
          <div className="flex flex-col gap-1">
            <a href="#/" className={link}>Home</a>
            <a href="#/hotels" className={link}>Hotels</a>
            <a href="#/offers" className={link}>Offers</a>
            {user && <a href="#/bookings" className={link}>My Bookings</a>}
            {isStaff && <a href="#/admin" className={link}>Dashboard</a>}
            {user ? (
              <button onClick={() => { logout(); navigate('/'); }} className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-left text-sm font-medium">Sign out</button>
            ) : (
              <a href="#/auth" className="mt-1 rounded-lg bg-teal-600 px-3 py-2 text-center text-sm font-semibold text-white">Sign in</a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="mb-3 text-xl font-extrabold text-white">Stay<span className="text-teal-400">Hub</span></div>
          <p className="text-sm leading-relaxed text-slate-400">
            Book handpicked hotels, resorts and villas worldwide with secure payments, instant confirmation and 24/7 support.
          </p>
        </div>
        <div>
          <div className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Explore</div>
          <ul className="space-y-2 text-sm">
            <li><a href="#/hotels" className="hover:text-teal-400">All Hotels</a></li>
            <li><a href="#/hotels?city=Goa" className="hover:text-teal-400">Goa Beaches</a></li>
            <li><a href="#/hotels?city=Bali" className="hover:text-teal-400">Bali Villas</a></li>
            <li><a href="#/offers" className="hover:text-teal-400">Deals & Offers</a></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Support</div>
          <ul className="space-y-2 text-sm">
            <li>Help Center</li>
            <li>Cancellation Policy</li>
            <li>Safety & Security</li>
            <li>Contact: support@stayhub.com</li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Payments</div>
          <div className="flex flex-wrap gap-2 text-xs">
            {['Stripe', 'Razorpay', 'UPI', 'Visa', 'Mastercard', 'NetBanking'].map((p) => (
              <span key={p} className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 font-medium">{p}</span>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">PCI-DSS compliant · 256-bit SSL encryption</p>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} StayHub Inc. All rights reserved.
      </div>
    </footer>
  );
}
