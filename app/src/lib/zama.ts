"use client";

// Lazily creates a Zama SDK instance in the browser from the connected wagmi wallet.
// Uses the core SDK (not React hooks) to avoid SSR/WASM issues and docs drift.
import { createPublicClient, createWalletClient, custom, fallback, http, type Address } from "viem";
import { BSC_TESTNET, CUSDC_ADDRESS, RPC_URL, RPC_URLS } from "./config";

type ZamaHandle = {
  encryptBid: (amount: bigint) => Promise<{ handle: `0x${string}`; proof: `0x${string}` }>;
  encryptQuantity: (qty: bigint, auction: `0x${string}`) => Promise<{ handle: `0x${string}`; proof: `0x${string}` }>;
  decryptOwn: (handles: `0x${string}`[]) => Promise<Record<string, bigint>>;
  decryptPublic: (handle: `0x${string}`) => Promise<{ clear: bigint; abiEncodedClearValues: `0x${string}`; decryptionProof: `0x${string}` }>;
  terminate: () => void;
};

let cached: { key: string; sdk: ZamaHandle } | null = null;

export async function getZamaSdk(params: {
  account: Address;
  ethereum: any;
  signMessage?: (args: any) => Promise<any>;
}): Promise<ZamaHandle> {
  const key = params.account.toLowerCase();
  if (cached && cached.key === key) return cached.sdk;

  const [{ ZamaSDK }, { web }, { createConfig }, { bscTestnet }] = await Promise.all([
    import("@zama-fhe/sdk"),
    import("@zama-fhe/sdk/web"),
    import("@zama-fhe/sdk/viem"),
    import("@zama-fhe/sdk/chains"),
  ]);

  const publicClient = createPublicClient({ chain: BSC_TESTNET, transport: fallback(RPC_URLS.map((u) => http(u))) });
  const walletClient = createWalletClient({ chain: BSC_TESTNET, transport: custom(params.ethereum), account: params.account });
  const chain = { ...bscTestnet, network: RPC_URL };
  const config = createConfig({
    chains: [chain],
    publicClient,
    walletClient,
    relayers: { [chain.id]: web() },
  });
  const sdk = new ZamaSDK(config);

  const handle: ZamaHandle = {
    async encryptBid(amount) {
      const enc = await sdk.encrypt({
        values: [{ type: "euint64", value: amount }],
        contractAddress: CUSDC_ADDRESS,
        userAddress: params.account,
      });
      return { handle: enc.encryptedValues[0] as `0x${string}`, proof: enc.inputProof as `0x${string}` };
    },
    async encryptQuantity(qty, auction) {
      const enc = await sdk.encrypt({
        values: [{ type: "euint64", value: qty }],
        contractAddress: auction,
        userAddress: params.account,
      });
      return { handle: enc.encryptedValues[0] as `0x${string}`, proof: enc.inputProof as `0x${string}` };
    },
    async decryptOwn(handles) {
      const inputs = handles.map((h) => ({ encryptedValue: h, contractAddress: CUSDC_ADDRESS }));
      const values = await sdk.decryption.decryptValues(inputs as any);
      const out: Record<string, bigint> = {};
      for (const h of handles) {
        const v = (values as any)[h];
        if (v !== undefined) out[h] = BigInt(v);
      }
      return out;
    },
    async decryptPublic(handle) {
      const res = await sdk.decryption.decryptPublicValues([handle]);
      const clear = Object.values(res.clearValues)[0] as bigint;
      return { clear, abiEncodedClearValues: res.abiEncodedClearValues as `0x${string}`, decryptionProof: res.decryptionProof as `0x${string}` };
    },
    terminate() {
      (sdk as any).terminate?.();
      cached = null;
    },
  };
  cached = { key, sdk: handle };
  return handle;
}
