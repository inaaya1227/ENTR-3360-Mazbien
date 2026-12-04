import { DM_Sans, Fraunces } from "next/font/google";
import HelpWidget from "@/components/HelpWidget";
import "./globals.css";

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const serif = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata = {
  title: "Mazbien — AI Training Needs Assessment",
  description:
    "Sign in to tell us about your team and get a draft training recommendation. Your Mazbien consultant checks it after you send it for review.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <div className="pageScroll">{children}</div>
        <HelpWidget />
      </body>
    </html>
  );
}
