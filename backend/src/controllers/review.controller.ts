import type { Request, Response } from 'express';
import { query, queryOne } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

/** POST /reviews — upsert (one review per customer per hotel; triggers verify + recompute rating). */
export const upsertReview = asyncHandler(async (req: Request, res: Response) => {
  const { hotelId, rating, reviewText } = req.body;
  const review = await queryOne(
    `INSERT INTO reviews (customer_id, hotel_id, rating, review_text)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (customer_id, hotel_id)
     DO UPDATE SET rating = EXCLUDED.rating, review_text = EXCLUDED.review_text
     RETURNING *`,
    [req.user!.sub, hotelId, rating, reviewText]
  );
  res.status(201).json({ success: true, data: review });
});

/** GET /reviews/hotel/:hotelId */
export const hotelReviews = asyncHandler(async (req: Request, res: Response) => {
  const items = await query(
    `SELECT r.*, u.name AS author
     FROM reviews r JOIN users u ON u.id = r.customer_id
     WHERE r.hotel_id = $1 ORDER BY r.created_at DESC`,
    [Number(req.params.hotelId)]
  );
  res.json({ success: true, data: items });
});

/** DELETE /reviews/:id — author or admin. */
export const deleteReview = asyncHandler(async (req: Request, res: Response) => {
  const review = await queryOne<{ customer_id: number }>(
    'SELECT customer_id FROM reviews WHERE id = $1',
    [Number(req.params.id)]
  );
  if (!review) throw ApiError.notFound('Review not found');
  if (req.user!.role !== 'admin' && review.customer_id !== req.user!.sub) {
    throw ApiError.forbidden();
  }
  await query('DELETE FROM reviews WHERE id = $1', [Number(req.params.id)]);
  res.json({ success: true, message: 'Review deleted' });
});
