import Link from "next/link";
import { SealMark } from "./SealMark";

export function Footer() {
  return (
    <footer className="pfooter">
      <div className="wrap">
        <div className="pfooter-in">
          <div className="pfooter-brand">
            <SealMark size={26} />
            ENVEL
          </div>
          <div className="pfooter-links">
            <Link href="/platform">Platform</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/proof">Proof</Link>
            <Link href="/docs">Docs</Link>
            <a href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://x.com/envel_xyz" target="_blank" rel="noreferrer">X</a>
          </div>
          <p className="pfooter-legal">
            ENVEL is a research prototype on BSC testnet. No real tokens, funds, or value. Nothing here is an offer,
            solicitation, or investment advice. ENVEL is not a VASP/CASP or registered intermediary. Mock assets only.
            Confidential, not anonymous: wallet addresses, timing, bid count, wrap activity and the clearing price are public.
          </p>
        </div>
      </div>
    </footer>
  );
}
