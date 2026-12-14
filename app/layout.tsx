import "./globals.css";
export const metadata = {
  title: "NIT Alumni Network",
  description: "Meet alumni across 31 NITs for career guidance and referrals.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
