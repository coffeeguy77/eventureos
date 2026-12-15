import { redirect } from "next/navigation";
import { canManage, requireOrg } from "@/lib/context";

export default async function GiftCardsLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireOrg();
  if (!canManage(role)) redirect("/dashboard");
  return <>{children}</>;
}
