import "./globals.css";
import localFont from "next/font/local";
const display = localFont({
  src: "./fonts/bricolage-grotesque.woff2",
  weight: "200 800",
  variable: "--display",
});
const body = localFont({
  src: "./fonts/source-sans-3.woff2",
  weight: "200 900",
  variable: "--body",
});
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
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable}`}
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `
          try {
            const theme = localStorage.getItem("budgety.appearance");
            if (theme === "dark" || theme === "light") {
              document.documentElement.dataset.theme = theme;
            }
          } catch {
            // CSS follows the device when storage is unavailable.
          }
        `,
          }}
        />
        {children}
      </body>
    </html>
  );
}
