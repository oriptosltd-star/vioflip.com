import { prisma } from "@/lib/admin";
import { CategoryForm } from "../_components/forms";
import { ActionButton } from "../_components/actions";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    take: 100,
  });

  return (
    <div>
      <h2 className="text-2xl font-black italic">Categories</h2>
      <div className="mt-4">
        <CategoryForm />
      </div>

      {categories.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No categories yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Name</th>
              <th className="py-2 pr-2">Slug</th>
              <th className="py-2 pr-2">Icon</th>
              <th className="py-2 pr-2">Listings</th>
              <th className="py-2 pr-2">Active</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-b">
                <td className="py-2 pr-2 font-bold">{c.name}</td>
                <td className="py-2 pr-2">{c.slug}</td>
                <td className="py-2 pr-2">{c.icon}</td>
                <td className="py-2 pr-2">{c.listingCount}</td>
                <td className="py-2 pr-2">{c.isActive ? "Yes" : "No"}</td>
                <td className="py-2">
                  <span className="flex flex-wrap gap-1">
                    <ActionButton
                      label={c.isActive ? "Deactivate" : "Activate"}
                      url={`/api/v1/admin/categories/${c.id}`}
                      method="PATCH"
                      body={{ isActive: !c.isActive }}
                    />
                    <ActionButton
                      label="Delete"
                      url={`/api/v1/admin/categories/${c.id}`}
                      method="DELETE"
                      danger
                      confirmText={`Delete ${c.name}?`}
                      disabled={c.listingCount > 0}
                    />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
