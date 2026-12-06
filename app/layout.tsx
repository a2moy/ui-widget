import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Systemia (Peregrin, test licence): local use only, do not deploy publicly.
const sans = localFont({
  src: [
    { path: "./fonts/SystemiaTest-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/SystemiaTest-Medium.otf", weight: "500", style: "normal" },
  ],
  variable: "--font-sans",
  display: "block",
});

const mono = localFont({
  src: [
    { path: "./fonts/SystemiaSemiMonoTest-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/SystemiaSemiMonoTest-Medium.otf", weight: "500", style: "normal" },
  ],
  variable: "--font-mono",
  display: "block",
});

// Variable font (wght 100–900) for the "Font du jour" tile.
const variable = localFont({
  src: "./fonts/SystemiaVFTest-Sans.ttf",
  weight: "100 900",
  variable: "--font-vf",
  display: "block",
});

export const metadata: Metadata = {
  title: "Widget panel",
  description: "Twelve interactive widgets, one designer's day.",
};

// Runs before paint so the stored / system theme never flashes.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} ${variable.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
