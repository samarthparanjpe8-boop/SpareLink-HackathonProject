import { Barlow_Condensed, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { ToastProvider } from "@/components/common/Toast";
import { AppErrorBoundary } from "@/components/layout/AppErrorBoundary";
import { AppProviders } from "@/providers";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});
const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-barlow",
  display: "swap",
});

export const metadata = {
  title: {
    default: "SpareLink — Find the Part. Reduce the Stoppage.",
    template: "%s · SpareLink",
  },
  description:
    "Industry-specific discovery of industrial spare parts and verified suppliers, with procurement tracking and demand intelligence for factories and suppliers.",
  applicationName: "SpareLink",
  icons: { icon: "/favicon.svg" },
};

export const viewport = {
  themeColor: "#f2eee4",
  colorScheme: "light dark",
};

const themeInitScript = `try{if(localStorage.getItem('sparelink_theme')==='dark'){var r=document.documentElement;r.setAttribute('data-theme','dark');r.classList.add('dark');r.style.colorScheme='dark';}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en-IN"
      suppressHydrationWarning
      className={`${plexSans.variable} ${plexMono.variable} ${barlowCondensed.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh font-sans text-ink antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ToastProvider>
          <AppProviders>
            <AppErrorBoundary>{children}</AppErrorBoundary>
          </AppProviders>
        </ToastProvider>
      </body>
    </html>
  );
}
