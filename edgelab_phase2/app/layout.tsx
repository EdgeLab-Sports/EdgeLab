import "./globals.css";
import { Topbar } from "@/components/topbar";

export const metadata = {
  title: "EdgeLab",
  description: "AFL edge dashboard (v1)"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Topbar />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
