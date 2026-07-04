import type { Request, Response } from 'express';
import { query, queryOne } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { availableRooms } from '../services/booking.service';
import { hotelSearchSchema, availabilitySchema } from '../validations/schemas';

/** GET /hotels — search with filters + pagination (uses sp_search_hotels + views). */
export const searchHotels = asyncHandler(async (req: Request, res: Response) => {
  const f = hotelSearchSchema.parse(req.query);
  const items = await query(
    `SELECT * FROM sp_search_hotels($1, $2, $3, $4, $5, $6, $7)`,
    [
      f.q ?? null, f.city ?? null, f.minPrice ?? null, f.maxPrice ?? null,
      f.minRating ?? null, f.limit, (f.page - 1) * f.limit,
    ]
  );
  res.json({ success: true, data: { items, page: f.page, limit: f.limit } });
});

/** GET /hotels/featured */
export const featuredHotels = asyncHandler(async (_req: Request, res: Response) => {
  const items = await query(
    `SELECT v.* FROM v_hotel_summary v JOIN hotels h ON h.id = v.id
     WHERE h.featured ORDER BY v.rating DESC LIMIT 8`
  );
  res.json({ success: true, data: items });
});

/** GET /hotels/destinations */
export const destinations = asyncHandler(async (_req: Request, res: Response) => {
  const items = await query(
    `SELECT city, country, COUNT(*) AS hotels, MIN(rating) FILTER (WHERE rating > 0) AS min_rating
     FROM hotels GROUP BY city, country ORDER BY COUNT(*) DESC LIMIT 12`
  );
  res.json({ success: true, data: items });
});

/** GET /hotels/:id — details incl. images, amenities, rooms, latest reviews. */
export const getHotel = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const hotel = await queryOne(
    `SELECT h.*,
       (SELECT json_agg(url ORDER BY position) FROM hotel_images WHERE hotel_id = h.id)          AS images,
       (SELECT json_agg(a.name) FROM hotel_amenities ha JOIN amenities a ON a.id = ha.amenity_id
         WHERE ha.hotel_id = h.id)                                                               AS amenities,
       (SELECT json_agg(r.* ORDER BY r.price) FROM rooms r
         WHERE r.hotel_id = h.id AND r.availability_status)                                      AS rooms,
       (SELECT json_agg(json_build_object(
           'id', rv.id, 'rating', rv.rating, 'text', rv.review_text,
           'verified', rv.verified, 'author', u.name, 'createdAt', rv.created_at)
           ORDER BY rv.created_at DESC)
         FROM reviews rv JOIN users u ON u.id = rv.customer_id WHERE rv.hotel_id = h.id)         AS reviews
     FROM hotels h WHERE h.id = $1`,
    [id]
  );
  if (!hotel) throw ApiError.notFound('Hotel not found');
  res.json({ success: true, data: hotel });
});

/** GET /hotels/:id/availability?checkIn=&checkOut= */
export const roomAvailability = asyncHandler(async (req: Request, res: Response) => {
  const { checkIn, checkOut } = availabilitySchema.parse(req.query);
  const rooms = await availableRooms(Number(req.params.id), checkIn, checkOut);
  res.json({ success: true, data: rooms });
});
