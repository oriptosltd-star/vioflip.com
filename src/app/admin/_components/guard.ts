// Server-side admin guard for admin pages. Non-admins are redirected home.
import { redirect } from "next/navigation";
import { requireAdmin, type AdminUser } from "@/lib/admin";

export async function requireAdminPage(): Promise<AdminUser> {
  try {
    const admin = await requireAdmin();
    if (admin.role !== "admin" && admin.role !== "support") redirect("/");
    return admin;
  } catch {
    redirect("/");
  }
}
