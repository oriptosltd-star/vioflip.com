import { prisma } from "@/lib/admin";
import { formatUSD, formatDate } from "../_components/format";
import { ActionButton } from "../_components/actions";

const STATUSES = [
  "draft",
  "pending_review",
  "live",
  "reserved",
  "sold",
  "paused",
  "rejected",
];

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const where: Record<string, unknown> = {};
  if (sp.status) where.status = sp.status;
  if (sp.q) where.title = { contains: sp.q, mode: "insensitive" };

  const listings = await prisma.listing.findMany({
    where: where as never,
    include: {
      seller: { select: { username: true } },
      category: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-black italic">Listings</h2>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <select
          name="status"
          defaultValue={sp.status ?? ""}
          className="rounded-md border border-[#1B2530]/20 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search title"
          className="rounded-md border border-[#1B2530]/20 px-3 py-2 text-sm"
        />
        <button className="rounded-md bg-[#0077FE] px-4 py-2 text-sm font-bold text-white">
          Filter
        </button>
      </form>

      {listings.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No listings found.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Title</th>
              <th className="py-2 pr-2">Seller</th>
              <th className="py-2 pr-2">Category</th>
              <th className="py-2 pr-2">Price</th>
              <th className="py-2 pr-2">Status</th>
              <th className="py-2 pr-2">Created</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id} className="border-b">
                <td className="py-2 pr-2 font-bold">{l.title}</td>
                <td className="py-2 pr-2">{l.seller.username}</td>
                <td className="py-2 pr-2">{l.category.name}</td>
                <td className="py-2 pr-2">{formatUSD(l.priceCents)}</td>
                <td className="py-2 pr-2">{l.status}</td>
                <td className="py-2 pr-2">{formatDate(l.createdAt)}</td>
                <td className="py-2">
                  <span className="flex flex-wrap gap-1">
                    {l.status === "pending_review" && (
                      <>
                        <ActionButton
                          label="Approve"
                          url={`/api/v1/admin/listings/${l.id}/review`}
                          body={{ decision: "approve" }}
                        />
                        <ActionButton
                          label="Reject"
                          url={`/api/v1/admin/listings/${l.id}/review`}
                          body={{ decision: "reject" }}
                          danger
                        />
                      </>
                    )}
                    <ActionButton
                      label="Feature"
                      url={`/api/v1/admin/listings/${l.id}/feature`}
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
