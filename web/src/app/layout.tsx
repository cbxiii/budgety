import "./globals.css";
export const metadata = {
  title: "Budgety · Demo",
  description: "Practice managing a monthly budget",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
