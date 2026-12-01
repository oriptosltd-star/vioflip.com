import { prisma } from "@/lib/admin";
import { formatDate } from "../_components/format";
import { ActionButton } from "../_components/actions";

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    include: {
      reviewer: { select: { username: true } },
      seller: { select: { username: true } },
      order: { select: { dealNumber: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-black italic">Reviews</h2>
      {reviews.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No reviews yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Deal</th>
              <th className="py-2 pr-2">Reviewer</th>
              <th className="py-2 pr-2">Seller</th>
              <th className="py-2 pr-2">Rating</th>
              <th className="py-2 pr-2">Comment</th>
              <th className="py-2 pr-2">Date</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((r) => (
              <tr key={r.id} className="border-b">
                <td className="py-2 pr-2 font-bold">#{r.order.dealNumber}</td>
                <td className="py-2 pr-2">{r.reviewer.username}</td>
                <td className="py-2 pr-2">{r.seller.username}</td>
                <td className="py-2 pr-2">{r.rating}/5</td>
                <td className="py-2 pr-2">{r.comment ?? "—"}</td>
                <td className="py-2 pr-2">{formatDate(r.createdAt)}</td>
                <td className="py-2">
                  <ActionButton
                    label="Delete"
                    url={`/api/v1/admin/reviews/${r.id}`}
                    method="DELETE"
                    danger
                    confirmText="Delete this review?"
                  />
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
