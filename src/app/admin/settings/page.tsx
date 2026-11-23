import { getAllSettings } from "@/lib/admin";
import { SettingsForm, type SettingsShape } from "../_components/forms";

export default async function AdminSettingsPage() {
  const settings = await getAllSettings();
  const initial: SettingsShape = {
    maintenance_mode: settings.maintenance_mode,
    delivery_days: settings.delivery_days,
    buyer_check_days: settings.buyer_check_days,
    youtube_hold_days: settings.youtube_hold_days,
    cover_days: settings.cover_days,
    dispute_sla: settings.dispute_sla,
    fee_new_seller_pct: settings.fee_new_seller_pct,
    fee_new_buyer_pct: settings.fee_new_buyer_pct,
    fee_verified_seller_pct: settings.fee_verified_seller_pct,
    fee_verified_buyer_pct: settings.fee_verified_buyer_pct,
    fee_trusted_seller_pct: settings.fee_trusted_seller_pct,
    fee_trusted_buyer_pct: settings.fee_trusted_buyer_pct,
    fee_elite_seller_pct: settings.fee_elite_seller_pct,
    fee_elite_buyer_pct: settings.fee_elite_buyer_pct,
  };

  return (
    <div>
      <h2 className="text-2xl font-black italic">Settings</h2>
      <div className="mt-4 max-w-2xl">
        <SettingsForm initial={initial} />
      </div>
    </div>
  );
}
