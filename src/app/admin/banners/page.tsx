import { prisma } from "@/lib/admin";
import { BannerForm } from "../_components/forms";
import { ActionButton } from "../_components/actions";

export default async function AdminBannersPage() {
  const banners = await (prisma as any).banner.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  return (
    <div>
      <h2 className="text-2xl font-black italic">Banners</h2>
      <div className="mt-4">
        <BannerForm />
      </div>

      {banners.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No banners yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Title</th>
              <th className="py-2 pr-2">Image</th>
              <th className="py-2 pr-2">Link</th>
              <th className="py-2 pr-2">Order</th>
              <th className="py-2 pr-2">Active</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {banners.map((b: any) => (
              <tr key={b.id} className="border-b">
                <td className="py-2 pr-2 font-bold">{b.title}</td>
                <td className="py-2 pr-2 max-w-48 truncate text-xs">{b.imageUrl ?? "—"}</td>
                <td className="py-2 pr-2 max-w-48 truncate text-xs">{b.linkUrl ?? "—"}</td>
                <td className="py-2 pr-2">{b.sortOrder}</td>
                <td className="py-2 pr-2">{b.active ? "Yes" : "No"}</td>
                <td className="py-2">
                  <span className="flex flex-wrap gap-1">
                    <ActionButton
                      label={b.active ? "Deactivate" : "Activate"}
                      url={`/api/v1/admin/banners/${b.id}`}
                      method="PATCH"
                      body={{ active: !b.active }}
                    />
                    <ActionButton
                      label="Delete"
                      url={`/api/v1/admin/banners/${b.id}`}
                      method="DELETE"
                      danger
                      confirmText={`Delete ${b.title}?`}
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
