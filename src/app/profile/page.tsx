import { getPrisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { KycCard, ProfileForm } from "@/components/ProfileForms";
import TrustBadge from "@/components/TrustBadge";
import { EmptyState } from "@/components/ui";
import { formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OwnProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="pt-6">
        <h1 className="mb-6 text-3xl">Profile</h1>
        <EmptyState title="Sign in to see your profile" actionHref="/auth/signin" actionLabel="Sign in" />
      </div>
    );
  }
  const db = getPrisma();
  let me: Awaited<ReturnType<NonNullable<typeof db>["user"]["findUnique"]>> = null;
  if (db) {
    try {
      me = await db.user.findUnique({ where: { id: user.id } });
    } catch {
      me = null;
    }
  }
  if (!me) {
    return (
      <div className="pt-6">
        <h1 className="mb-6 text-3xl">Profile</h1>
        <EmptyState title="Profile not found" hint="Your account record is missing." />
      </div>
    );
  }
  // diditStatus is on the User model (Module 2 schema, client regenerated).
  const diditStatus = me.diditStatus ?? null;
  const rating = me.ratingAvg ? Number(me.ratingAvg.toString()) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{me.username}</h1>
        <TrustBadge level={me.trustLevel} />
      </div>
      <p className="text-sm text-gray-600">
        {me.email} · {me.completedDeals} deals
        {rating !== null ? ` · ${rating.toFixed(1)}★` : ""} · {formatUSD(me.totalSalesCents)} sold
      </p>
      <ProfileForm username={me.username} avatarUrl={me.avatarUrl} />
      <KycCard
        idVerified={me.idVerified}
        idVerificationStatus={me.idVerificationStatus}
        diditStatus={diditStatus}
      />
    </div>
  );
}
