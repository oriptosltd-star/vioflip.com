import Link from "next/link";
import type { Category } from "@prisma/client";
import { categoryIcon } from "@/lib/format";

export default function CategoryGrid({ categories }: { categories: Category[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/marketplace?category=${encodeURIComponent(c.slug)}`}
          className="flex items-center gap-3 rounded-[32px] border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_12px_32px_rgba(27,37,48,0.10)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={categoryIcon(c.slug)} alt="" className="h-10 w-10 shrink-0" />
          <span>
            <span className="block text-sm font-bold text-ink">{c.name}</span>
            <span className="block text-xs text-gray-500">{c.listingCount} listings</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
