import type { Metadata } from "next";
import { AdminGate } from "@/components/admin-gate";

export const metadata: Metadata = {
  title: "Practice workspace",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminGate>{children}</AdminGate>;
}
