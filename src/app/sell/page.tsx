import { getPrisma } from "@/lib/db";
import SellForm from "@/components/SellForm";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SellPage() {
  const db = getPrisma();
  let categories: { id: string; slug: string; name: string }[] = [];
  if (db) {
    try {
      categories = await db.category.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, slug: true, name: true },
      });
    } catch {
      categories = [];
    }
  }
  if (categories.length === 0) {
    return (
      <div className="pt-6">
        <h1 className="mb-6 text-3xl">Sell an account</h1>
        <EmptyState title="Categories not ready yet" hint="Categories appear once the catalogue is seeded." />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-6">
      <h1 className="text-3xl">Sell an account</h1>
      <p className="text-sm text-gray-500">Free to list. Fee only when a deal completes.</p>
      <SellForm categories={categories} />
    </div>
  );
}
