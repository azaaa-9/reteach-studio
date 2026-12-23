import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"ReTeach Studio — Ногоон хөгжлийн портфолио",description:"Суралцахуй, бүтээл, хичээлийн мөчүүдийг нэг дор."};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="mn"><body>{children}</body></html>}
