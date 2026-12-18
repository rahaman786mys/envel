import Link from "next/link";
import { AuctionRoom } from "@/components/AuctionRoom";
import { CipherRain } from "@/components/CipherRain";
import { CountUp } from "@/components/CountUp";
import { Marquee } from "@/components/Marquee";
import { Reveal } from "@/components/Reveal";
import { SealMark } from "@/components/SealMark";
import { TiltArt } from "@/components/TiltArt";
import { asset } from "@/lib/config";

export default function Home() {
  return (
    <main className="page">
      <header className="nav">
        <div className="nav-inner">
          <Link href="/" className="nav-brand">
            <SealMark size={34} />
            <span className="nav-word">ENVEL</span>
            <span className="nav-sub">sealed allocations</span>
          </Link>
          <nav className="nav-links">
            <a href="#auction">Auction</a>
            <a href="#how">Mechanism</a>
            <a href="#matrix">Confidentiality</a>
            <Link href="/proof/">Proof</Link>
            <a className="nav-ext" href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">GitHub</a>
            <a className="nav-ext" href="https://x.com/envel_xyz" target="_blank" rel="noreferrer">X</a>
          </nav>
        </div>
      </header>

      {/* ---------------- hero stage ---------------- */}
      <section className="stage">
        <CipherRain />
        <div className="stage-art" aria-hidden="true">
          <div className="stage-glow" />
          <TiltArt src={asset("/brand/envelope-alpha.png")} alt="" />
          <div className="stage-ring r-a" />
          <div className="stage-ring r-b" />
          <div className="stage-ring r-c" />
        </div>

        <div className="stage-copy">
          <p className="stage-eyebrow"><span className="rule" />Sealed-bid allocation auctions · BNB Chain</p>
          <h1>
            <span className="line"><span>Only one number</span></span>
            <span className="line"><span>ever leaves the</span></span>
            <span className="line"><span><em>envelope.</em></span></span>
          </h1>
          <p className="stage-lead">
            Bids are encrypted in your browser and ranked on-chain by Zama&rsquo;s FHE. The contract never sees a
            number. At close, only the clearing price becomes public, and winners are never named.
          </p>
          <div className="stage-cta">
            <a className="btn btn--gold" href="#auction">Enter the auction</a>
            <Link className="btn btn--line" href="/proof/">Read the proof</Link>
          </div>
          <div className="stage-meta">
            <span><i className="dot" />live on BSC testnet 97</span>
            <span>mock assets</span>
            <span>prototype · no real value</span>
          </div>
        </div>

        <div className="stage-seal" aria-hidden="true">
          <div className="stage-seal-disc">E</div>
          <div className="stage-seal-ring" />
        </div>
      </section>

      <Marquee />

      <section className="figures">
        <div><b><CountUp to={1} /></b><span>number revealed<br /><em>the clearing price</em></span></div>
        <div><b><CountUp to={0} /></b><span>winner names<br /><em>ever published</em></span></div>
        <div><b><CountUp to={2} /></b><span>losing bids sealed<br /><em>forever, last demo</em></span></div>
        <div><b><CountUp to={5} /></b><span>sealed bids settled<br /><em>on chain 97</em></span></div>
      </section>

      {/* ---------------- auction ---------------- */}
      <section id="auction" className="section">
        <div className="section-head">
          <h2><span className="h2-k">01</span>The room</h2>
          <p>An open Judge Auction until Jan 18, 2027, and a settled five-bid demo. Both run on BSC testnet.</p>
        </div>
        <Reveal><AuctionRoom /></Reveal>
      </section>
      <section className="onenumber">
        <Reveal>
        <div className="onenumber-inner">
          <div className="onenumber-copy">
            <h2>Everything is ciphertext.<br />Except one number.</h2>
            <p>
              Five sealed bids went in. The encrypted top three was ranked by FHE. At close, exactly one handle was
              made publicly decryptable, the third-highest bid, and the KMS signed it.
            </p>
            <Link className="receipt-link" href="/proof/">See every transaction</Link>
          </div>
          <div className="onenumber-big" aria-label="7.10 cUSDC">
            <div className="on-k">public clearing price</div>
            <div className="on-v">7.<span>10</span></div>
            <div className="on-u">cUSDC</div>
            <div className="on-rows">
              <div><span>seller proceeds</span><b>21.30</b></div>
              <div><span>winners</span><b>3 · unnamed</b></div>
              <div><span>losing bids</span><b>2 · sealed</b></div>
            </div>
          </div>
        </div>
        </Reveal>
      </section>

      {/* ---------------- how ---------------- */}
      <section id="how" className="section">
        <div className="section-head">
          <h2><span className="h2-k">02</span>Three moves, one sealed book</h2>
          <p>The contract ranks ciphertexts. Nothing is decrypted until the auction is over, and then only one value.</p>
        </div>
        <ol className="how">
          <li>
            <div className="how-head"><span className="how-n">01</span><h3>Seal a bid</h3></div>
            <p>
              Wrap mock USDC into cUSDC and send one encrypted bid. The auction receives a ciphertext handle. FHE keeps
              the top three values and the encrypted indices of their owners.
            </p>
          </li>
          <li>
            <div className="how-head"><span className="how-n">02</span><h3>Reveal one number</h3></div>
            <p>
              After close, anyone can request the reveal. Only <code>b3</code>, the third-highest bid, becomes publicly
              decryptable. The KMS signs it and the contract verifies that proof on-chain before settling.
            </p>
          </li>
          <li>
            <div className="how-head"><span className="how-n">03</span><h3>Claim blind</h3></div>
            <p>
              Every bidder calls the same claim. FHE checks <code>eq(myIndex, l1|l2|l3)</code>. Winners pay the
              clearing price and receive an allocation, losers get a full encrypted refund. Only your wallet can
              decrypt which you are.
            </p>
          </li>
        </ol>
      </section>

      {/* ---------------- receipt ---------------- */}
      <section className="receipt" aria-label="Settlement receipt">
        <div className="receipt-inner">
          <div className="receipt-stamp">
            <SealMark size={92} />
            <span>settled</span>
          </div>
          <div className="receipt-main">
            <div className="receipt-k">Settlement receipt · BSC testnet 97</div>
            <h2>Five sealed bids.<br />One price out.</h2>
            <dl className="receipt-rows">
              <div><dt>Clearing price</dt><dd>7.10 cUSDC</dd></div>
              <div><dt>Seller proceeds</dt><dd>21.30 cUSDC</dd></div>
              <div><dt>Winners</dt><dd>3, never named</dd></div>
              <div><dt>Losing bids</dt><dd>2, sealed forever</dd></div>
            </dl>
            <Link className="receipt-link" href="/proof/">See every transaction</Link>
          </div>
        </div>
      </section>

      {/* ---------------- matrix ---------------- */}
      <section id="matrix" className="section">
        <div className="section-head">
          <h2><span className="h2-k">03</span>Who can decrypt what</h2>
          <p>Exactly one handle is publicly decryptable at close. Everything else is scoped by the on-chain ACL.</p>
        </div>
        <div className="table-card">
          <table>
            <thead>
              <tr><th>Data</th><th>Public</th><th>Bidder</th><th>Contract</th><th>Auditor*</th><th>Seller</th></tr>
            </thead>
            <tbody>
              <tr><td>Parameters, bidder address, timing, count</td><td className="yes">yes</td><td className="yes">yes</td><td className="yes">yes</td><td className="yes">yes</td><td className="yes">yes</td></tr>
              <tr><td>Bid amount</td><td className="lk">handle</td><td className="own">own</td><td className="own">compute</td><td className="yes">all*</td><td className="no">never</td></tr>
              <tr><td>Running top three and leaders</td><td className="lk">handle</td><td className="no">no</td><td className="own">allowThis</td><td className="no">no</td><td className="no">never</td></tr>
              <tr><td>Clearing price b3</td><td className="yes">after settle</td><td className="yes">yes</td><td className="yes">yes</td><td className="yes">yes</td><td className="yes">yes</td></tr>
              <tr><td>Winner identity</td><td className="no">never named</td><td className="own">own only</td><td className="own">in FHE</td><td className="lk">inferable*</td><td className="lk">delivery only</td></tr>
              <tr><td>Refund and allocation</td><td className="lk">encrypted</td><td className="own">own</td><td className="own">in FHE</td><td className="yes">yes*</td><td className="lk">allocation</td></tr>
            </tbody>
          </table>
          <p className="table-note">
            *Auditor is optional, independent, non-bidding and never the seller. If none is configured, nobody has that
            access. Honest leaks: wallet address, timing, bid count, wrap amounts, clearing price. Not anonymity, not a
            mixer.
          </p>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <SealMark size={28} />
            <b>ENVEL</b>
            <span>5 bids in. 1 price out. Winners never named.</span>
          </div>
          <div className="footer-links">
            <Link href="/proof/">Proof</Link>
            <a href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://x.com/envel_xyz" target="_blank" rel="noreferrer">X</a>
          </div>
          <p className="envel-footer-legal footer-legal">
            ENVEL is a research prototype on BSC testnet. No real tokens, funds, or value. Nothing here is an offer,
            solicitation, or investment advice. ENVEL is not a VASP/CASP or registered intermediary. Mock assets only.
          </p>
        </div>
      </footer>
    </main>
  );
}

