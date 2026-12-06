import { themeInitScript } from "@/lib/theme";
import "./globals.css";

export const metadata = {
  title: "Resume Builder",
  description: "Fill in your details and export a clean, classic one-page resume as a PDF.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
