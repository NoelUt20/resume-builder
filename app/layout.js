import { fontFaceCss, RESUME_FONT_FILES } from "@/lib/fonts";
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
        <style dangerouslySetInnerHTML={{ __html: fontFaceCss }} />
        {RESUME_FONT_FILES.slice(0, 3).map((f) => (
          <link key={f.src} rel="preload" href={f.src} as="font" type="font/woff" crossOrigin="anonymous" />
        ))}
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
