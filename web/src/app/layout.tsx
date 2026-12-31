import "./globals.css";
export const metadata = {
  title: "Budgety",
  description: "Manage your monthly budget",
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
