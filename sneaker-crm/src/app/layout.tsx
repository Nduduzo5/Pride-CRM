import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sneaker CRM",
  description: "Sneaker cleaning CRM / mini-ERP",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
          <header style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 18 }}>
            <a href="/" style={{ fontWeight: 700, textDecoration: "none" }}>Sneaker CRM</a>
            <nav style={{ display: "flex", gap: 10 }}>
              <a href="/">Dashboard</a>
              <a href="/customers">Customers</a>
              <a href="/intake">New Intake</a>
              <a href="/jobs">Jobs</a>
              <a href="/services">Services</a>
            </nav>
          </header>
          {children}
          <footer style={{ marginTop: 24, opacity: 0.6, fontSize: 12 }}>
            MVP build — Customers • Intake • Jobs • Payments
          </footer>
        </div>
      </body>
    </html>
  );
}