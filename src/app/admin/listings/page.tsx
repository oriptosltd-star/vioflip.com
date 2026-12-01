import { prisma } from "@/lib/admin";
import { formatUSD, formatDate } from "../_components/format";
import { ActionButton } from "../_components/actions";
import { BulkBar } from "../_components/bulk";
import { Badge, EmptyState } from "@/components/ui";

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
      <h2 className="text-2xl font-semibold">Listings</h2>
      <p className="mt-1 text-sm text-ink/55">
        Review new listings, feature the best ones, or act on many at once
        with bulk actions.
      </p>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <select
          name="status"
          defaultValue={sp.status ?? ""}
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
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
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
        />
        <button className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0063d6]">
          Filter
        </button>
      </form>

      <BulkBar />

      {listings.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No listings found" hint="Try a different status or search." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-[32px] border border-line bg-white shadow-sm">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase text-ink/50">
                <th className="px-4 py-3 pr-2">
                  <span className="sr-only">Select</span>
                </th>
                <th className="px-2 py-3">Title</th>
                <th className="px-2 py-3">Seller</th>
                <th className="px-2 py-3">Category</th>
                <th className="px-2 py-3">Price</th>
                <th className="px-2 py-3">Status</th>
                <th className="px-2 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 pr-2">
                    <input
                      type="checkbox"
                      data-bulk-id
                      value={l.id}
                      aria-label={`Select ${l.title}`}
                      className="h-4 w-4 accent-[#0077FE]"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <span className="font-bold text-ink">{l.title}</span>
                    {l.featured ? (
                      <Badge tone="blue" className="ml-2">Featured</Badge>
                    ) : null}
                  </td>
                  <td className="px-2 py-3">{l.seller.username}</td>
                  <td className="px-2 py-3">{l.category.name}</td>
                  <td className="px-2 py-3 font-bold">{formatUSD(l.priceCents)}</td>
                  <td className="px-2 py-3">
                    <Badge
                      tone={
                        l.status === "live"
                          ? "green"
                          : l.status === "pending_review"
                            ? "blue"
                            : l.status === "rejected"
                              ? "coral"
                              : "gray"
                      }
                    >
                      {l.status}
                    </Badge>
                  </td>
                  <td className="px-2 py-3">{formatDate(l.createdAt)}</td>
                  <td className="px-4 py-3">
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
                        label={l.featured ? "Unfeature" : "Feature"}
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
