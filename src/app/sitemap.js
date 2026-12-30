import { publicSiteUrl } from "../lib/server/mail";

// /sitemap.xml: the shop's public pages, for search engines
export default function sitemap() {
  const base = publicSiteUrl();
  return [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/cakes", priority: 0.9, changeFrequency: "weekly" },
    { path: "/stores", priority: 0.6, changeFrequency: "monthly" },
    { path: "/about", priority: 0.5, changeFrequency: "monthly" },
    { path: "/policies", priority: 0.3, changeFrequency: "yearly" },
  ].map(({ path, ...rest }) => ({ url: `${base}${path}`, ...rest }));
}
