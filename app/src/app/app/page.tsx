import { AuctionRoom } from "@/components/AuctionRoom";

export default function AppPage() {
  return (
    <section className="sec r5-cockpit-sec">
      <div className="wrap">
        <AuctionRoom />
        <p className="small mt-3 r5-cockpit-foot">
          Confidential, not anonymous: wallet addresses, timing, bid count, wrap activity and the clearing price are public.
          Testnet prototype with mock assets, not an offering.
        </p>
      </div>
    </section>
  );
}
