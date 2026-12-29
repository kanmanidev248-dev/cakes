import "./admin.css";

export const metadata = {
  title: "Admin – Call For Cake",
  robots: { index: false, follow: false },
};

// The admin page has no shop top bar, navbar or footer.
export default function AdminLayout({ children }) {
  return <main className="admin-shell">{children}</main>;
}
