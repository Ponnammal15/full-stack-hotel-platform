import type { DB, Hotel, Room, RoomType } from '../types';

const H = [
  'https://images.pexels.com/photos/2771935/pexels-photo-2771935.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/3011575/pexels-photo-3011575.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/9119625/pexels-photo-9119625.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/35036540/pexels-photo-35036540.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/24405882/pexels-photo-24405882.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/14036441/pexels-photo-14036441.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/9119725/pexels-photo-9119725.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/12194454/pexels-photo-12194454.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/37526152/pexels-photo-37526152.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/32458232/pexels-photo-32458232.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
];
const R = [
  'https://images.pexels.com/photos/2736384/pexels-photo-2736384.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/6876834/pexels-photo-6876834.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/2736388/pexels-photo-2736388.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/6394574/pexels-photo-6394574.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/3688261/pexels-photo-3688261.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/11063185/pexels-photo-11063185.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/6434582/pexels-photo-6434582.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
  'https://images.pexels.com/photos/189293/pexels-photo-189293.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200',
];

const hotelDefs: Array<Omit<Hotel, 'rating' | 'reviewCount' | 'createdAt'>> = [
  {
    id: 1, ownerId: 2, name: 'Azure Palms Resort & Spa', featured: true,
    description: 'A beachfront sanctuary with palm-lined pools, a world-class spa and ocean-view dining. Every suite features private balconies overlooking the Arabian Sea.',
    address: '12 Marine Drive', city: 'Goa', state: 'Goa', country: 'India',
    images: [H[1], R[0], R[3], H[4]], amenities: ['Pool', 'Spa', 'WiFi', 'Beach Access', 'Restaurant', 'Bar', 'Gym'],
  },
  {
    id: 2, ownerId: 2, name: 'The Grand Meridian', featured: true,
    description: 'An iconic city-center landmark blending timeless elegance with modern luxury. Steps from the financial district and premier shopping.',
    address: '450 Park Avenue', city: 'New York', state: 'NY', country: 'USA',
    images: [H[2], R[6], R[2], H[6]], amenities: ['WiFi', 'Gym', 'Restaurant', 'Bar', 'Concierge', 'Parking', 'Room Service'],
  },
  {
    id: 3, ownerId: 2, name: 'Serenity Bay Villas', featured: true,
    description: 'Private pool villas nestled in tropical gardens with mountain views. Personalized butler service and open-air yoga pavilions.',
    address: 'Jl. Raya Ubud 88', city: 'Bali', state: 'Bali', country: 'Indonesia',
    images: [H[6], R[3], R[1], H[8]], amenities: ['Pool', 'Spa', 'WiFi', 'Yoga', 'Restaurant', 'Airport Shuttle'],
  },
  {
    id: 4, ownerId: 2, name: 'Maharaja Heritage Palace', featured: true,
    description: 'A restored 18th-century palace with hand-painted frescoes, courtyard dining and royal hospitality in the Pink City.',
    address: 'Amber Fort Road', city: 'Jaipur', state: 'Rajasthan', country: 'India',
    images: [H[3], R[7], R[4], H[5]], amenities: ['Pool', 'Spa', 'WiFi', 'Restaurant', 'Heritage Tours', 'Bar'],
  },
  {
    id: 5, ownerId: 2, name: 'Skyline Marina Towers', featured: false,
    description: 'Ultra-modern high-rise overlooking the marina with infinity pools, a rooftop lounge and direct mall access.',
    address: 'Marina Walk, Tower 3', city: 'Dubai', state: 'Dubai', country: 'UAE',
    images: [H[9], R[6], R[2], H[7]], amenities: ['Pool', 'Gym', 'WiFi', 'Bar', 'Parking', 'Room Service', 'Concierge'],
  },
  {
    id: 6, ownerId: 2, name: 'Riviera Boutique Hotel', featured: false,
    description: 'An intimate Mediterranean escape with whitewashed terraces, sea-view breakfasts and a family-run wine cellar.',
    address: '24 Elounda Coast', city: 'Crete', state: 'Crete', country: 'Greece',
    images: [H[4], R[0], R[5], H[1]], amenities: ['Pool', 'WiFi', 'Beach Access', 'Restaurant', 'Bar'],
  },
  {
    id: 7, ownerId: 2, name: 'Lotus Garden Retreat', featured: false,
    description: 'Tranquil garden resort with lotus ponds, tea pavilions and award-winning Vietnamese cuisine near the old quarter.',
    address: '15 Tran Phu Street', city: 'Hoi An', state: 'Quang Nam', country: 'Vietnam',
    images: [H[5], R[1], R[3], H[8]], amenities: ['Pool', 'Spa', 'WiFi', 'Restaurant', 'Bicycle Rental', 'Airport Shuttle'],
  },
  {
    id: 8, ownerId: 2, name: 'Alpine Vista Lodge', featured: false,
    description: 'Mountain lodge with panoramic peaks, heated pools, ski storage and fireside dining at 1,800 metres.',
    address: 'Sun Moon Lake Rd 7', city: 'Taichung', state: 'Taichung', country: 'Taiwan',
    images: [H[3], R[4], R[7], H[6]], amenities: ['Pool', 'Spa', 'WiFi', 'Gym', 'Restaurant', 'Parking'],
  },
];

function buildRooms(): Room[] {
  const specs: Array<[RoomType, number, number]> = [
    ['Standard', 2, 1], ['Deluxe', 2, 1.6], ['Suite', 4, 2.6], ['Executive', 3, 3.4],
  ];
  const base = [140, 320, 190, 160, 260, 120, 95, 175];
  const rooms: Room[] = [];
  let id = 1;
  hotelDefs.forEach((h, hi) => {
    specs.forEach(([type, cap, mult], si) => {
      const count = si === 0 ? 3 : 2;
      for (let n = 1; n <= count; n++) {
        rooms.push({
          id: id++, hotelId: h.id, roomNumber: `${si + 1}0${n}`, type,
          capacity: cap, price: Math.round(base[hi] * mult), active: true,
        });
      }
    });
  });
  return rooms;
}

const now = new Date();
const iso = (d: Date) => d.toISOString();
const daysAgo = (n: number) => iso(new Date(now.getTime() - n * 864e5));
const daysAhead = (n: number) => new Date(now.getTime() + n * 864e5).toISOString().slice(0, 10);

export function buildSeed(): DB {
  const hotels: Hotel[] = hotelDefs.map((h, i) => ({
    ...h, rating: 0, reviewCount: 0, createdAt: daysAgo(400 - i * 30),
  }));

  const reviewsRaw: Array<[number, number, number, string, string]> = [
    [1, 5, 4, 'Sunset views from the infinity pool were unreal. Staff remembered our names from day one.', 'Aisha Verma'],
    [1, 4, 5, 'Best beach resort we have stayed at in Goa. The spa is worth every penny.', 'Rohan Mehta'],
    [2, 5, 6, 'Impeccable service and an unbeatable Manhattan location. The suite was spotless.', 'Emily Carter'],
    [2, 4, 4, 'Classic New York luxury. Breakfast could have more variety but everything else was perfect.', 'Aisha Verma'],
    [3, 5, 5, 'Our private villa felt like paradise. Morning yoga overlooking the rice terraces was magical.', 'Rohan Mehta'],
    [3, 5, 6, 'The butler service and floating breakfast made our honeymoon unforgettable.', 'Emily Carter'],
    [4, 5, 4, 'Staying in an actual palace! The heritage tour and courtyard dinner were highlights.', 'Aisha Verma'],
    [5, 4, 5, 'Stunning marina views and a fantastic rooftop bar. Check-in was quick and friendly.', 'Rohan Mehta'],
    [6, 5, 6, 'Charming family-run gem. The homemade wine and sea-view breakfast won us over.', 'Emily Carter'],
    [7, 4, 4, 'Peaceful gardens and wonderful food. The free bicycles are perfect for exploring Hoi An.', 'Aisha Verma'],
    [8, 4, 5, 'Waking up to mountain peaks from a heated pool — incredible. Rooms are cozy and warm.', 'Rohan Mehta'],
    [2, 5, 5, 'Concierge got us impossible dinner reservations. True five-star treatment.', 'Rohan Mehta'],
  ];

  const reviews = reviewsRaw.map((r, i) => ({
    id: i + 1, hotelId: r[0], rating: r[1], customerId: r[2], text: r[3],
    customerName: r[4], verified: true, createdAt: daysAgo(90 - i * 6),
  }));

  hotels.forEach((h) => {
    const rs = reviews.filter((r) => r.hotelId === h.id);
    h.reviewCount = rs.length;
    h.rating = rs.length ? Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10 : 0;
  });

  const db: DB = {
    users: [
      { id: 1, name: 'Admin User', email: 'admin@stayhub.com', password: 'admin123', phone: '+1 555-0100', role: 'admin', verified: true, createdAt: daysAgo(500) },
      { id: 2, name: 'Olivia Owner', email: 'owner@stayhub.com', password: 'owner123', phone: '+1 555-0101', role: 'owner', verified: true, createdAt: daysAgo(480) },
      { id: 3, name: 'Sam Staff', email: 'staff@stayhub.com', password: 'staff123', phone: '+1 555-0102', role: 'staff', verified: true, createdAt: daysAgo(300) },
      { id: 4, name: 'Aisha Verma', email: 'aisha@example.com', password: 'password', phone: '+91 98200 12345', role: 'customer', verified: true, createdAt: daysAgo(200) },
      { id: 5, name: 'Rohan Mehta', email: 'rohan@example.com', password: 'password', phone: '+91 98200 67890', role: 'customer', verified: true, createdAt: daysAgo(180) },
      { id: 6, name: 'Emily Carter', email: 'emily@example.com', password: 'password', phone: '+1 555-0199', role: 'customer', verified: true, createdAt: daysAgo(150) },
    ],
    hotels,
    rooms: buildRooms(),
    bookings: [
      { id: 1, ref: 'SH-240101', customerId: 4, hotelId: 1, roomIds: [4], checkIn: daysAgo(40).slice(0, 10), checkOut: daysAgo(36).slice(0, 10), guests: 2, nights: 4, subtotal: 896, discount: 0, couponCode: null, taxes: 107, total: 1003, status: 'checked_out', createdAt: daysAgo(55) },
      { id: 2, ref: 'SH-240102', customerId: 5, hotelId: 3, roomIds: [22], checkIn: daysAgo(20).slice(0, 10), checkOut: daysAgo(16).slice(0, 10), guests: 2, nights: 4, subtotal: 1216, discount: 121, couponCode: 'WELCOME10', taxes: 131, total: 1226, status: 'checked_out', createdAt: daysAgo(30) },
      { id: 3, ref: 'SH-240103', customerId: 6, hotelId: 2, roomIds: [12], checkIn: daysAhead(3), checkOut: daysAhead(6), guests: 2, nights: 3, subtotal: 1536, discount: 0, couponCode: null, taxes: 184, total: 1720, status: 'confirmed', createdAt: daysAgo(5) },
      { id: 4, ref: 'SH-240104', customerId: 4, hotelId: 4, roomIds: [30], checkIn: daysAhead(10), checkOut: daysAhead(14), guests: 2, nights: 4, subtotal: 1024, discount: 154, couponCode: 'FESTIVE15', taxes: 104, total: 974, status: 'pending', createdAt: daysAgo(1) },
    ],
    payments: [
      { id: 1, bookingId: 1, method: 'stripe', amount: 1003, status: 'succeeded', txnId: 'pi_3OaX1002', paidAt: daysAgo(55) },
      { id: 2, bookingId: 2, method: 'razorpay', amount: 1226, status: 'succeeded', txnId: 'pay_NxK99201', paidAt: daysAgo(30) },
      { id: 3, bookingId: 3, method: 'card', amount: 1720, status: 'succeeded', txnId: 'txn_88291002', paidAt: daysAgo(5) },
    ],
    reviews,
    coupons: [
      { id: 1, code: 'WELCOME10', discountPct: 10, expiry: daysAhead(365), status: 'active', description: 'First booking discount for new guests', firstBookingOnly: true },
      { id: 2, code: 'SUMMER25', discountPct: 25, expiry: daysAhead(60), status: 'active', description: 'Seasonal summer getaway offer', firstBookingOnly: false },
      { id: 3, code: 'FESTIVE15', discountPct: 15, expiry: daysAhead(30), status: 'active', description: 'Festive season special', firstBookingOnly: false },
      { id: 4, code: 'WINTER20', discountPct: 20, expiry: daysAgo(10).slice(0, 10), status: 'inactive', description: 'Expired winter offer', firstBookingOnly: false },
    ],
    seq: 1000,
  };
  return db;
}
