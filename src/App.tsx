import { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useRoute } from './lib/router';
import { subscribe } from './lib/store';
import { Navbar, Footer } from './components/Layout';
import { Home } from './pages/Home';
import { Hotels, Offers } from './pages/Hotels';
import { HotelDetail } from './pages/HotelDetail';
import { Checkout } from './pages/Checkout';
import { Bookings } from './pages/Bookings';
import { Auth } from './pages/Auth';
import { Admin } from './pages/Admin';

function Routes() {
  const route = useRoute();
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((x) => x + 1)), []);

  const [first, second] = route.parts;

  let page: React.ReactNode;
  switch (first) {
    case undefined:
      page = <Home />; break;
    case 'hotels':
      page = <Hotels key={route.params.toString()} params={route.params} />; break;
    case 'hotel':
      page = <HotelDetail key={second} id={Number(second)} params={route.params} />; break;
    case 'checkout':
      page = <Checkout hotelId={Number(second)} params={route.params} />; break;
    case 'bookings':
      page = <Bookings />; break;
    case 'offers':
      page = <Offers />; break;
    case 'auth':
      page = <Auth key={route.params.toString()} params={route.params} />; break;
    case 'admin':
      page = <Admin />; break;
    default:
      page = (
        <div className="mx-auto max-w-2xl px-4 py-24 text-center text-slate-600">
          <div className="mb-3 text-5xl">🗺️</div>
          <h1 className="text-xl font-bold text-slate-900">Page not found</h1>
          <a href="#/" className="mt-2 inline-block text-teal-600 underline">Back to home</a>
        </div>
      );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <Navbar />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  );
}
