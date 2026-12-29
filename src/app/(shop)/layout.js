import CartProvider from "../../components/CartProvider";
import { getPublicSite } from "../../lib/server/site";

// Every shop page: top bar, navbar, footer, cart and login, with the live
// cakes and settings (built-in ones plus admin changes).
export default async function ShopLayout({ children }) {
  const site = await getPublicSite();
  return <CartProvider site={site}>{children}</CartProvider>;
}
