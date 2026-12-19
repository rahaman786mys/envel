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
          <nav className="pfooter-links" aria-label="Footer">
            <Link href="/platform">Protocol</Link>
            <Link href="/issuers">For Issuers</Link>
            <Link href="/investors">For Investors</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/proof">Proof</Link>
            <Link href="/docs">Docs</Link>
            <Link href="/judge">Judge Mode</Link>
            <a href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://x.com/envel_xyz" target="_blank" rel="noreferrer">X</a>
          </nav>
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
