import type { Request, Response } from 'express';
import { query, queryOne } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

/* ---------------- Dashboard ---------------- */

/** GET /dashboard/stats — single round-trip via sp_dashboard_stats(). */
export const dashboardStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await queryOne('SELECT * FROM sp_dashboard_stats()');
  const monthly = await query('SELECT * FROM sp_monthly_revenue(6)');
  res.json({ success: true, data: { ...stats, monthly } });
});

/** GET /dashboard/occupancy — per-hotel occupancy today (view-backed). */
export const occupancy = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await query('SELECT * FROM v_occupancy_today ORDER BY occupancy_pct DESC NULLS LAST') });
});

/* ---------------- Users ---------------- */

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const items = await query(
    `SELECT id, name, email, phone, role, email_verified, created_at
     FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [limit, (page - 1) * limit]
  );
  res.json({ success: true, data: { items, page, limit } });
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user!.sub) throw ApiError.conflict('You cannot change your own role');
  const user = await queryOne(
    `UPDATE users SET role = $1 WHERE id = $2
     RETURNING id, name, email, role`,
    [req.body.role, targetId]
  );
  if (!user) throw ApiError.notFound('User not found');
  res.json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user!.sub) throw ApiError.conflict('You cannot delete your own account');
  await query('DELETE FROM users WHERE id = $1', [targetId]);
  res.json({ success: true, message: 'User deleted' });
});

/* ---------------- Staff ---------------- */

export const listStaff = asyncHandler(async (_req: Request, res: Response) => {
  const items = await query(
    `SELECT s.*, u.name, u.email, h.hotel_name
     FROM staff s JOIN users u ON u.id = s.user_id JOIN hotels h ON h.id = s.hotel_id
     ORDER BY s.id`
  );
  res.json({ success: true, data: items });
});

export const assignStaff = asyncHandler(async (req: Request, res: Response) => {
  const { userId, hotelId, designation, permissions } = req.body;
  await query(`UPDATE users SET role = 'staff' WHERE id = $1 AND role = 'customer'`, [userId]);
  const staff = await queryOne(
    `INSERT INTO staff (user_id, hotel_id, designation, permissions)
     VALUES ($1, $2, $3, COALESCE($4::jsonb, '{"bookings":true,"checkin":true,"support":true}'))
     ON CONFLICT (user_id) DO UPDATE
       SET hotel_id = EXCLUDED.hotel_id, designation = EXCLUDED.designation
     RETURNING *`,
    [userId, hotelId, designation ?? null, permissions ? JSON.stringify(permissions) : null]
  );
  res.status(201).json({ success: true, data: staff });
});

/* ---------------- Reports (CSV export ready) ---------------- */

const REPORTS: Record<string, string> = {
  revenue: `
    SELECT p.transaction_id, b.reference, p.payment_method, p.amount, p.payment_status, p.paid_at
    FROM payments p JOIN bookings b ON b.id = p.booking_id ORDER BY p.paid_at DESC NULLS LAST`,
  bookings: `
    SELECT b.reference, u.name AS guest, h.hotel_name, b.check_in_date, b.check_out_date,
           b.total_amount, b.discount, b.booking_status
    FROM bookings b JOIN users u ON u.id = b.customer_id JOIN hotels h ON h.id = b.hotel_id
    ORDER BY b.created_at DESC`,
  customers: `
    SELECT u.name, u.email, u.phone, COUNT(b.id) AS bookings,
           COALESCE(SUM(b.total_amount) FILTER (WHERE b.booking_status <> 'cancelled'), 0) AS lifetime_value
    FROM users u LEFT JOIN bookings b ON b.customer_id = u.id
    WHERE u.role = 'customer' GROUP BY u.id ORDER BY lifetime_value DESC`,
  hotels: `SELECT * FROM v_hotel_summary ORDER BY lifetime_revenue DESC`,
  occupancy: `SELECT * FROM v_occupancy_today ORDER BY occupancy_pct DESC NULLS LAST`,
};

/** GET /reports/:type?format=json|csv */
export const report = asyncHandler(async (req: Request, res: Response) => {
  const sql = REPORTS[req.params.type];
  if (!sql) throw ApiError.notFound(`Unknown report. Available: ${Object.keys(REPORTS).join(', ')}`);
  const rows = await query(sql);

  if (req.query.format === 'csv') {
    const headers = rows.length ? Object.keys(rows[0]) : [];
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String((r as Record<string, unknown>)[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.type}-report.csv"`);
    res.send(csv);
    return;
  }
  res.json({ success: true, data: rows });
});
