import { publicSiteUrl } from "../lib/server/mail";

// /robots.txt: search engines may read the shop, not the admin page, the
// checkout, customer accounts or the API
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/checkout", "/my-account"] },
    sitemap: `${publicSiteUrl()}/sitemap.xml`,
  };
}
