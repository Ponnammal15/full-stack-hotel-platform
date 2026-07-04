import { useState } from 'react';
import {
  cancelBooking, dashboardStats, db, deleteCoupon, deleteReview, deleteUser,
  exportCSV, fmt, getHotel, getUser, hotelMinPrice, resetDB, saveCoupon,
  setBookingStatus, updateUserRole,
} from '../lib/store';
import type { BookingStatus, Coupon, Role } from '../types';
import { useAuth } from '../context/AuthContext';
import { Field, Modal, StatusBadge, inputCls } from '../components/ui';

type Tab = 'overview' | 'bookings' | 'hotels' | 'users' | 'coupons' | 'reviews' | 'payments' | 'reports';

const TABS: Array<{ id: Tab; label: string; roles: Role[] }> = [
  { id: 'overview', label: '📊 Overview', roles: ['admin', 'owner', 'staff'] },
  { id: 'bookings', label: '🛎 Bookings', roles: ['admin', 'owner', 'staff'] },
  { id: 'hotels', label: '🏨 Hotels & Rooms', roles: ['admin', 'owner'] },
  { id: 'users', label: '👥 Users', roles: ['admin'] },
  { id: 'coupons', label: '🎟 Coupons', roles: ['admin'] },
  { id: 'reviews', label: '⭐ Reviews', roles: ['admin'] },
  { id: 'payments', label: '💳 Payments', roles: ['admin', 'owner'] },
  { id: 'reports', label: '📄 Reports', roles: ['admin', 'owner'] },
];

export function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [, force] = useState(0);
  const refresh = () => force((x) => x + 1);

  if (!user || user.role === 'customer') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="mb-3 text-4xl">🚫</div>
        <h1 className="text-xl font-bold text-slate-900">Access denied</h1>
        <p className="mt-1 text-sm text-slate-500">This area requires staff, owner or admin privileges. <a href="#/auth" className="text-teal-600 underline">Sign in</a> with an authorized account.</p>
      </div>
    );
  }

  const tabs = TABS.filter((t) => t.roles.includes(user.role));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Signed in as <b>{user.name}</b> · role: <span className="font-semibold uppercase text-teal-600">{user.role}</span></p>
        </div>
        {user.role === 'admin' && (
          <button
            onClick={() => { if (confirm('Reset the demo database to its seed state?')) { resetDB(); refresh(); } }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            ↺ Reset demo data
          </button>
        )}
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${tab === t.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <Overview />}
      {tab === 'bookings' && <BookingsTab refresh={refresh} role={user.role} />}
      {tab === 'hotels' && <HotelsTab />}
      {tab === 'users' && <UsersTab refresh={refresh} selfId={user.id} />}
      {tab === 'coupons' && <CouponsTab refresh={refresh} />}
      {tab === 'reviews' && <ReviewsTab refresh={refresh} />}
      {tab === 'payments' && <PaymentsTab />}
      {tab === 'reports' && <ReportsTab />}
    </div>
  );
}

/* ---------- Overview ---------- */

function Overview() {
  const s = dashboardStats();
  const maxRev = Math.max(...s.months.map((m) => m.revenue), 1);
  const cards = [
    ['Total Hotels', s.hotels, '🏨'], ['Total Rooms', s.rooms, '🛏'],
    ['Customers', s.customers, '👥'], ['Total Bookings', s.bookings, '🛎'],
    ['Revenue', fmt(s.revenue), '💰'], ['Occupancy Today', s.occupancy + '%', '📈'],
  ] as const;

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map(([label, value, icon]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-2xl">{icon}</div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900">{value}</div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold text-slate-900">Revenue — last 6 months</h3>
          <div className="flex h-48 items-end gap-3">
            {s.months.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] font-semibold text-slate-500">{m.revenue ? fmt(m.revenue) : ''}</span>
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-teal-600 to-cyan-400"
                  style={{ height: `${Math.max(4, (m.revenue / maxRev) * 100)}%` }}
                />
                <span className="text-xs font-semibold text-slate-400">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold text-slate-900">Bookings — last 6 months</h3>
          <div className="flex h-48 items-end gap-3">
            {s.months.map((m) => {
              const maxB = Math.max(...s.months.map((x) => x.bookings), 1);
              return (
                <div key={m.label} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[11px] font-semibold text-slate-500">{m.bookings || ''}</span>
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-violet-400" style={{ height: `${Math.max(4, (m.bookings / maxB) * 100)}%` }} />
                  <span className="text-xs font-semibold text-slate-400">{m.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Bookings ---------- */

const NEXT_ACTIONS: Record<string, Array<[BookingStatus, string]>> = {
  pending: [['confirmed', 'Confirm']],
  confirmed: [['checked_in', 'Check in']],
  checked_in: [['checked_out', 'Check out']],
};

function BookingsTab({ refresh, role }: { refresh: () => void; role: Role }) {
  const [filter, setFilter] = useState('');
  const bookings = db().bookings.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter((b) => !filter || b.status === filter);

  return (
    <Card title={`All bookings (${bookings.length})`} action={
      <select className={inputCls + ' !w-auto'} value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">All statuses</option>
        {['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    }>
      <Table head={['Ref', 'Guest', 'Hotel', 'Stay', 'Total', 'Status', 'Actions']}>
        {bookings.map((b) => {
          const guest = getUser(b.customerId);
          const hotel = getHotel(b.hotelId);
          return (
            <tr key={b.id} className="border-t border-slate-100">
              <td className="px-3 py-2.5 font-mono text-xs">{b.ref}</td>
              <td className="px-3 py-2.5">{guest?.name || '—'}</td>
              <td className="px-3 py-2.5">{hotel?.name}</td>
              <td className="px-3 py-2.5 text-xs">{b.checkIn} → {b.checkOut}</td>
              <td className="px-3 py-2.5 font-semibold">{fmt(b.total)}</td>
              <td className="px-3 py-2.5"><StatusBadge status={b.status} /></td>
              <td className="px-3 py-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {(NEXT_ACTIONS[b.status] || []).map(([st, label]) => (
                    <button key={st} onClick={() => { setBookingStatus(b.id, st); refresh(); }}
                      className="rounded-md bg-teal-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-teal-700">
                      {label}
                    </button>
                  ))}
                  {['pending', 'confirmed'].includes(b.status) && role !== 'staff' && (
                    <button onClick={() => { cancelBooking(b.id); refresh(); }}
                      className="rounded-md border border-rose-300 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50">
                      Cancel
                    </button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </Table>
    </Card>
  );
}

/* ---------- Hotels ---------- */

function HotelsTab() {
  const d = db();
  return (
    <Card title={`Properties (${d.hotels.length})`}>
      <Table head={['Hotel', 'Location', 'Rooms', 'From', 'Rating', 'Featured']}>
        {d.hotels.map((h) => (
          <tr key={h.id} className="border-t border-slate-100">
            <td className="px-3 py-2.5">
              <a href={`#/hotel/${h.id}`} className="font-semibold text-teal-700 hover:underline">{h.name}</a>
            </td>
            <td className="px-3 py-2.5">{h.city}, {h.country}</td>
            <td className="px-3 py-2.5">{d.rooms.filter((r) => r.hotelId === h.id && r.active).length}</td>
            <td className="px-3 py-2.5">{fmt(hotelMinPrice(h.id))}</td>
            <td className="px-3 py-2.5">★ {h.rating} ({h.reviewCount})</td>
            <td className="px-3 py-2.5">{h.featured ? '✅' : '—'}</td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}

/* ---------- Users ---------- */

function UsersTab({ refresh, selfId }: { refresh: () => void; selfId: number }) {
  return (
    <Card title={`Users (${db().users.length})`}>
      <Table head={['Name', 'Email', 'Phone', 'Role', 'Joined', 'Actions']}>
        {db().users.map((u) => (
          <tr key={u.id} className="border-t border-slate-100">
            <td className="px-3 py-2.5 font-semibold">{u.name}</td>
            <td className="px-3 py-2.5">{u.email}</td>
            <td className="px-3 py-2.5 text-xs">{u.phone}</td>
            <td className="px-3 py-2.5">
              <select
                className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold"
                value={u.role}
                disabled={u.id === selfId}
                onChange={(e) => { updateUserRole(u.id, e.target.value as Role); refresh(); }}
              >
                {['customer', 'owner', 'staff', 'admin'].map((r) => <option key={r}>{r}</option>)}
              </select>
            </td>
            <td className="px-3 py-2.5 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
            <td className="px-3 py-2.5">
              {u.id !== selfId && (
                <button onClick={() => { if (confirm(`Delete ${u.name}?`)) { deleteUser(u.id); refresh(); } }}
                  className="text-xs font-semibold text-rose-500 hover:underline">Delete</button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}

/* ---------- Coupons ---------- */

function CouponsTab({ refresh }: { refresh: () => void }) {
  const [editing, setEditing] = useState<Partial<Coupon> | null>(null);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const f = new FormData(e.target as HTMLFormElement);
    saveCoupon({
      id: editing?.id,
      code: String(f.get('code')).toUpperCase().trim(),
      discountPct: Number(f.get('pct')),
      expiry: String(f.get('expiry')),
      status: (f.get('status') as 'active' | 'inactive') || 'active',
      description: String(f.get('desc')),
      firstBookingOnly: f.get('first') === 'on',
    });
    setEditing(null);
    refresh();
  };

  return (
    <Card title={`Coupons (${db().coupons.length})`} action={
      <button onClick={() => setEditing({})} className="rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-teal-700">+ New coupon</button>
    }>
      <Table head={['Code', 'Discount', 'Expiry', 'Status', 'First booking only', 'Actions']}>
        {db().coupons.map((c) => (
          <tr key={c.id} className="border-t border-slate-100">
            <td className="px-3 py-2.5 font-mono font-bold">{c.code}</td>
            <td className="px-3 py-2.5">{c.discountPct}%</td>
            <td className="px-3 py-2.5 text-xs">{c.expiry.slice(0, 10)}</td>
            <td className="px-3 py-2.5">
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${c.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>{c.status}</span>
            </td>
            <td className="px-3 py-2.5">{c.firstBookingOnly ? '✅' : '—'}</td>
            <td className="px-3 py-2.5">
              <div className="flex gap-2">
                <button onClick={() => setEditing(c)} className="text-xs font-semibold text-teal-600 hover:underline">Edit</button>
                <button onClick={() => { deleteCoupon(c.id); refresh(); }} className="text-xs font-semibold text-rose-500 hover:underline">Delete</button>
              </div>
            </td>
          </tr>
        ))}
      </Table>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit coupon' : 'New coupon'}>
        <form onSubmit={save} className="space-y-3">
          <Field label="Code"><input name="code" required className={inputCls} defaultValue={editing?.code || ''} placeholder="SUMMER25" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Discount %"><input name="pct" type="number" min={1} max={90} required className={inputCls} defaultValue={editing?.discountPct || 10} /></Field>
            <Field label="Expiry"><input name="expiry" type="date" required className={inputCls} defaultValue={(editing?.expiry || '').slice(0, 10)} /></Field>
          </div>
          <Field label="Description"><input name="desc" className={inputCls} defaultValue={editing?.description || ''} /></Field>
          <div className="flex items-center gap-4">
            <Field label="Status">
              <select name="status" className={inputCls} defaultValue={editing?.status || 'active'}>
                <option value="active">active</option><option value="inactive">inactive</option>
              </select>
            </Field>
            <label className="mt-5 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" name="first" defaultChecked={editing?.firstBookingOnly} /> First booking only
            </label>
          </div>
          <button className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700">Save coupon</button>
        </form>
      </Modal>
    </Card>
  );
}

/* ---------- Reviews / Payments / Reports ---------- */

function ReviewsTab({ refresh }: { refresh: () => void }) {
  return (
    <Card title={`Reviews (${db().reviews.length})`}>
      <Table head={['Guest', 'Hotel', 'Rating', 'Review', 'Verified', 'Actions']}>
        {db().reviews.map((r) => (
          <tr key={r.id} className="border-t border-slate-100">
            <td className="px-3 py-2.5 font-semibold">{r.customerName}</td>
            <td className="px-3 py-2.5">{getHotel(r.hotelId)?.name}</td>
            <td className="px-3 py-2.5">★ {r.rating}</td>
            <td className="max-w-xs px-3 py-2.5 text-xs text-slate-500">{r.text.slice(0, 90)}…</td>
            <td className="px-3 py-2.5">{r.verified ? '✅' : '—'}</td>
            <td className="px-3 py-2.5">
              <button onClick={() => { deleteReview(r.id); refresh(); }} className="text-xs font-semibold text-rose-500 hover:underline">Delete</button>
            </td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}

function PaymentsTab() {
  return (
    <Card title={`Payments (${db().payments.length})`}>
      <Table head={['Transaction', 'Booking', 'Method', 'Amount', 'Status', 'Date']}>
        {db().payments.slice().reverse().map((p) => {
          const b = db().bookings.find((x) => x.id === p.bookingId);
          return (
            <tr key={p.id} className="border-t border-slate-100">
              <td className="px-3 py-2.5 font-mono text-xs">{p.txnId}</td>
              <td className="px-3 py-2.5 font-mono text-xs">{b?.ref}</td>
              <td className="px-3 py-2.5 uppercase">{p.method}</td>
              <td className="px-3 py-2.5 font-semibold">{fmt(p.amount)}</td>
              <td className="px-3 py-2.5">
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.status === 'succeeded' ? 'bg-emerald-100 text-emerald-700' : p.status === 'refunded' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>{p.status}</span>
              </td>
              <td className="px-3 py-2.5 text-xs">{new Date(p.paidAt).toLocaleDateString()}</td>
            </tr>
          );
        })}
      </Table>
    </Card>
  );
}

function ReportsTab() {
  const d = db();
  const reports = [
    {
      name: 'Revenue Report', desc: 'All successful & refunded payments with methods and totals.',
      run: () => exportCSV(d.payments.map((p) => ({
        txn_id: p.txnId, booking_ref: d.bookings.find((b) => b.id === p.bookingId)?.ref,
        method: p.method, amount: p.amount, status: p.status, paid_at: p.paidAt,
      })), 'revenue-report.csv'),
    },
    {
      name: 'Booking Report', desc: 'Full booking ledger with guests, stays and statuses.',
      run: () => exportCSV(d.bookings.map((b) => ({
        ref: b.ref, guest: getUser(b.customerId)?.name, hotel: getHotel(b.hotelId)?.name,
        check_in: b.checkIn, check_out: b.checkOut, nights: b.nights,
        total: b.total, discount: b.discount, status: b.status,
      })), 'booking-report.csv'),
    },
    {
      name: 'Customer Report', desc: 'Registered customers with booking counts and lifetime value.',
      run: () => exportCSV(d.users.filter((u) => u.role === 'customer').map((u) => {
        const bs = d.bookings.filter((b) => b.customerId === u.id && b.status !== 'cancelled');
        return { name: u.name, email: u.email, phone: u.phone, bookings: bs.length, lifetime_value: bs.reduce((s, b) => s + b.total, 0) };
      }), 'customer-report.csv'),
    },
    {
      name: 'Hotel Performance Report', desc: 'Per-property revenue, occupancy signals and ratings.',
      run: () => exportCSV(d.hotels.map((h) => {
        const bs = d.bookings.filter((b) => b.hotelId === h.id && b.status !== 'cancelled');
        return { hotel: h.name, city: h.city, bookings: bs.length, revenue: bs.reduce((s, b) => s + b.total, 0), rating: h.rating, reviews: h.reviewCount };
      }), 'hotel-performance.csv'),
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {reports.map((r) => (
        <div key={r.name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-900">{r.name}</h3>
          <p className="mt-1 text-sm text-slate-500">{r.desc}</p>
          <button onClick={r.run} className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700">
            ⬇ Export CSV
          </button>
        </div>
      ))}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500 sm:col-span-2">
        💡 In the full backend, reports are also available as PDF and Excel via the <code className="rounded bg-slate-200 px-1">/api/v1/reports</code> endpoints,
        generated server-side with streaming for large datasets.
      </div>
    </div>
  );
}

/* ---------- shared ---------- */

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 className="font-bold text-slate-900">{title}</h2>
        {action}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <table className="w-full min-w-[720px] text-left text-sm text-slate-700">
      <thead>
        <tr className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
          {head.map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}
