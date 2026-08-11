import type { Metadata } from "next";
import { Gaegu, Gowun_Dodum } from "next/font/google";
import "./globals.css";
import { auth } from "@/auth";
import { AccountMenu } from "@/components/AccountMenu";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { MobileBottomNav } from "@/components/MobileBottomNav";

const gaegu = Gaegu({
  variable: "--font-gaegu",
  subsets: ["latin"],
  weight: ["400"],
});

const gowunDodum = Gowun_Dodum({
  variable: "--font-gowun-dodum",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "AI 법률 친구",
  description: "억울한 상황에 처한 청소년을 위한 무료 AI 법률 정보·대처 가이드 서비스",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await auth();

  return (
    <html
      lang="ko"
      className={`${gaegu.variable} ${gowunDodum.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-ink">
        <DesktopSidebar />
        <MobileBottomNav session={session} />
        <div className="md:pl-64">
          <div className="hidden justify-end px-6 py-4 md:flex">
            <AccountMenu session={session} />
          </div>
          <main className="min-h-screen pb-20 md:pb-0">{children}</main>
        </div>
      </body>
    </html>
  );
}
