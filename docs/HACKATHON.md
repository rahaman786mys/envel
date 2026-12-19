# BNB Privacy Hackathon — details (as researched Dec 18-19 2026)

Source: HackQuest hackathon page, Zama "Season 6" post, Zama docs, Luma workshop page, BNB Chain privacy whitepaper coverage. Verify live pages before submitting; numbers can change.

## Event
| Field | Detail |
|---|---|
| Name | BNB Privacy Hackathon |
| Host | BNB Chain |
| Platform | HackQuest (online) |
| Page | https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon |
| Runs | Dec 15 2026 12:00 UTC → **Jan 15 2027 23:59 UTC** (= Jan 16 05:29 IST) |
| Judging ends | Jan 22 2027 |
| Participation | Online, individuals/teams, 400+ participants reported |
| Context | BNB Chain published its Privacy Whitepaper on Dec 14 2026; Zama was a review partner and is named in BNB Chain's privacy stack (FHE). Zama mainnet on BNB Chain planned Q1 2027. |

## Tracks (9)
Zama · Nym · NEAR Intents · AnomaPay · Flap · Four.meme · Privacy Pools · Hinkal · Shielded Labs × NoirWallet

## Zama track (our entry)
| Field | Detail |
|---|---|
| Track name | Zama — Confidential Onchain Finance |
| Program | Zama Developer Program, Season 6 ("Build confidential finance on BNB Chain") |
| Prize pool | 10,000 cUSDT (confidential USDT) |
| Prizes | 1st 3,500 · 2nd 2,500 · 3rd 2,000 · 4th & 5th 1,000 each (up to 5 winners; distribution may be adjusted) |
| Extra | A prior-season bonus pool exists for teams that submitted in an earlier Zama season (not applicable unless the same GitHub account had a prior submission) |
| Tech | Zama Protocol / FHEVM on BNB Smart Chain testnet (chain 97), ERC-7984 confidential tokens, Zama SDK |

### Zama judging criteria
1. **Use case** — would it break if public? real problem, real users.
2. **Confidentiality design** — what stays encrypted, who can decrypt, honest threat model.
3. **Functionality** — works end-to-end on BSC testnet.
4. **UX** — encrypted state feels simple.
5. **Mainnet readiness** — clean, tested, documented code.

### Zama submission requirements
- A functioning app on the Zama Protocol deployed to BSC testnet.
- Smart contract and frontend codebase.
- Working demo on a website, plus clear documentation.
- 3-minute video.
- X thread or article introducing the product.

### HackQuest required links (all 4)
1. Codebase URL (public repo)
2. App website URL
3. URL of the X post introducing the product
4. Video pitch URL

Plus: project profile on HackQuest (name, intro, sector, tech tags, images), prize-track selection (**Zama**), deployment details (ecosystem BNB Smart Chain, Testnet, contract address + link).

### Dates around the Zama track
- Workshop: **Tue Dec 22 2026, 11:00 CET / 10:00 UTC / 15:30 IST** (RSVP https://luma.com/zama-bnb-workshop).
- Zama contact: developer@zama.org.
- Zama team support is limited ~Dec 24-Jan 3.
- Hackathon submission closes Jan 15 2027 23:59 UTC; judging ends Jan 22.

## BSC testnet resources used by ENVEL
| Item | Address |
|---|---|
| cUSDCMock (ERC-7984 wrapper) | 0xbD875FBC6048461f703691793049Da082CeF9e78 |
| USDCMock (ERC-20, public mint) | 0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc |
| Confidential token registry | 0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43 |
| ACL | 0x9Adac873Ae2f737AF011f0778305Cff0B220ac36 |
| FHEVMExecutor | 0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08 |
| KMSVerifier | 0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB |
| ProtocolConfig | 0xC320dd3d4e15D8E4c20dff42fE09Aa936A88b3ED |
| Relayer | https://relayer.testnet.zama.org |
| Faucet (tBNB) | BNB Chain Support bot @bnbchain_official_bot on Telegram (0.1 tBNB/day) |

## ENVEL entry status
| Requirement | Status |
|---|---|
| Public codebase | ✅ https://github.com/rahaman786mys/envel |
| App website | ✅ https://rahaman786mys.github.io/envel/ |
| X post | ⬜ drafted (docs/X-THREAD.md), not posted |
| Video pitch | 🟡 57s draft only; final 2:55 needed |
| Working app on BSC testnet | ✅ deployed + settled auction |
| Docs | ✅ architecture, confidentiality, mechanism, testing, design, runbook |
| HackQuest profile | ✅ created; links/final submission pending |
| Final Submit | ⬜ pending (Jan 12 target) |

## Honesty notes
- Testnet prototype only; mock assets; no real value; not an offering.
- ENVEL is not affiliated with Zama or BNB Chain beyond entering the hackathon.
- Prizes are cUSDT and may be subject to KYC/sanctions checks and tax (India: VDA rules may apply).
