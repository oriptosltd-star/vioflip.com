"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SearchBar({
  defaultValue = "",
  placeholder = "Search accounts…",
}: {
  defaultValue?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  return (
    <form
      className="flex w-full max-w-2xl gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/marketplace?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-ink outline-none focus:border-brand"
        aria-label="Search"
      />
      <button type="submit" className="shrink-0 rounded-lg bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-[#0063d6]">
        Search
      </button>
    </form>
  );
}
