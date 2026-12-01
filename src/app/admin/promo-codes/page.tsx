import { prisma } from "@/lib/admin";
import { formatDate } from "../_components/format";
import { PromoForm } from "../_components/forms";
import { ActionButton } from "../_components/actions";

export default async function AdminPromoCodesPage() {
  const promos = await (prisma as any).promoCode.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h2 className="text-2xl font-black italic">Promo codes</h2>
      <div className="mt-4">
        <PromoForm />
      </div>

      {promos.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No promo codes yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Code</th>
              <th className="py-2 pr-2">Off</th>
              <th className="py-2 pr-2">Used</th>
              <th className="py-2 pr-2">Active</th>
              <th className="py-2 pr-2">Expires</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {promos.map((p: any) => (
              <tr key={p.id} className="border-b">
                <td className="py-2 pr-2 font-bold">{p.code}</td>
                <td className="py-2 pr-2">{p.percentOff}%</td>
                <td className="py-2 pr-2">{p.usedCount}</td>
                <td className="py-2 pr-2">{p.active ? "Yes" : "No"}</td>
                <td className="py-2 pr-2">{formatDate(p.expiresAt)}</td>
                <td className="py-2">
                  <span className="flex flex-wrap gap-1">
                    <ActionButton
                      label={p.active ? "Deactivate" : "Activate"}
                      url={`/api/v1/admin/promo-codes/${p.id}`}
                      method="PATCH"
                      body={{ active: !p.active }}
                    />
                    <ActionButton
                      label="Delete"
                      url={`/api/v1/admin/promo-codes/${p.id}`}
                      method="DELETE"
                      danger
                      confirmText={`Delete ${p.code}?`}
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
