import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AccountProvider } from "@/components/account-provider";
import { PreviewBanner } from "@/components/preview-banner";
import { RegisterServiceWorker } from "@/components/register-sw";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: "My Word Journal",
  description:
    "A free, private journal for what God has said to you: words, prophecies, dreams and prayers. Backed up as you type, and brought back to you on the day it matters.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "My Word Journal", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1512" },
  ],
};

// Applies the saved theme before first paint, so dark mode never flashes white.
const themeScript = `try{var t=localStorage.getItem('mwj-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <PreviewBanner />
        <AccountProvider>
          <ToastProvider>{children}</ToastProvider>
        </AccountProvider>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
