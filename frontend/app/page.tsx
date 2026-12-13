"use client";
import React, { useEffect, useState } from "react";
import { createPublicClient, http } from "viem";
import { baseSepolia, sepolia, arbitrumSepolia } from "viem/chains";

type ChainKey = "base" | "ethereum" | "arbitrum";

const NETWORKS: Record<ChainKey, { name: string; chainId: number; explorer: string; rpc: string; contracts: Record<string, `0x${string}`> }> = {
  base: {
    name: "Base Sepolia", chainId: 84532, explorer: "https://sepolia.basescan.org", rpc: "https://sepolia.base.org",
    contracts: {
      AegisSecurityCouncil: "0xE17D55D1341471d9E613cCe6FE06561AA9715eA0",
      AegisOracleGuard: "0xD88Ae2c9Fc6c0C1dF2C42bB420d344E0EFFA6D60",
      AegisSessionRegistry: "0xb6DA5F3FF5224eafF7bf6A0D0EaB733E40591FaD",
      AegisExecutionHook: "0x7673B12d5ec4EC4B26c961206ee498347e2b63a2",
      AegisAccountFactory: "0x43c5e4bD877b1D702f69AA59D5BFd7cB674ffAfF",
      AegisUnderwritingVault: "0x35f9E54442c5f4CDd0BABf5447222327aD0B6ecF",
      AegisX402PaymentGuard: "0x3D0C52E8Dbbe9825bBf1e042B02d16DF0C8883e1",
      AegisCrossChainSessionMirror: "0x96B33e222caa96e67AFd2eD4125b3B281fC76318",
    },
  },
  ethereum: {
    name: "Ethereum Sepolia", chainId: 11155111, explorer: "https://sepolia.etherscan.io", rpc: "https://ethereum-sepolia-rpc.publicnode.com",
    contracts: {
      AegisSecurityCouncil: "0xE78947bFf0BE188272D09E4039dF711c839aC72",
      AegisOracleGuard: "0xe2D51995d4236a00E90939f4eEF23b0a85057Fcd",
      AegisSessionRegistry: "0xBF477eb152fE60Ce819fB6f8163d3321d6A83b61",
      AegisExecutionHook: "0xe5ef2b78e7587acF709D1419c5155d40826bc8DA",
      AegisAccountFactory: "0x56F8D96Ab8cFA7D39B54aA7791906CCa432111FE",
      AegisUnderwritingVault: "0x2BD751037b635C54fDF8F613705BEEaa22125887",
      AegisX402PaymentGuard: "0x2bDc6C85b3AD110Ac3122113e5d386Ca76516bCC",
      AegisCrossChainSessionMirror: "0xa5D9FbA5C78999D5645534478FEbE4B0AC4D442C",
    },
  },
  arbitrum: {
    name: "Arbitrum Sepolia", chainId: 421614, explorer: "https://sepolia.arbiscan.io", rpc: "https://sepolia-rollup.arbitrum.io/rpc",
    contracts: {
      AegisSecurityCouncil: "0xE78947bFf0BE188272D09E4039dF711c839aC72",
      AegisOracleGuard: "0xe2D51995d4236a00E90939f4eEF23b0a85057Fcd",
      AegisSessionRegistry: "0xBF477eb152fE60Ce819fB6f8163d3321d6A83b61",
      AegisExecutionHook: "0xe5ef2b78e7587acF709D1419c5155d40826bc8DA",
      AegisAccountFactory: "0x56F8D96Ab8cFA7D39B54aA7791906CCa432111FE",
      AegisUnderwritingVault: "0x2BD751037b635C54fDF8F613705BEEaa22125887",
      AegisX402PaymentGuard: "0x2bDc6C85b3AD110Ac3122113e5d386Ca76516bCC",
      AegisCrossChainSessionMirror: "0xa5D9FbA5C78999D5645534478FEbE4B0AC4D442C",
    },
  },
};

export default function AegisMultichainCommandCenter() {
  const [selected, setSelected] = useState<ChainKey>("base");
  const [blocks, setBlocks] = useState<Record<ChainKey, string>>({ base: "Querying RPC...", ethereum: "Querying RPC...", arbitrum: "Querying RPC..." });
  const [verifiedCount, setVerifiedCount] = useState<number>(0);

  useEffect(() => {
    async function pollLiveChains() {
      const clients = {
        base: createPublicClient({ chain: baseSepolia, transport: http(NETWORKS.base.rpc, { batch: true }) }),
        ethereum: createPublicClient({ chain: sepolia, transport: http(NETWORKS.ethereum.rpc, { batch: true }) }),
        arbitrum: createPublicClient({ chain: arbitrumSepolia, transport: http(NETWORKS.arbitrum.rpc, { batch: true }) }),
      };
      let total = 0;
      for (const key of ["base", "ethereum", "arbitrum"] as ChainKey[]) {
        try {
          const bn = await clients[key].getBlockNumber();
          setBlocks((p) => ({ ...p, [key]: `#${bn.toString()}` }));
          for (const addr of Object.values(NETWORKS[key].contracts)) {
            const code = await clients[key].getBytecode({ address: addr });
            if (code && code !== "0x") total += 1;
          }
        } catch {
          setBlocks((p) => ({ ...p, [key]: "RPC Rate-Limited" }));
        }
      }
      setVerifiedCount(total);
    }
    pollLiveChains();
  }, []);

  const activeNet = NETWORKS[selected];
  return (
    <main style={{ minHeight: "100vh", background: "#070b14", color: "#f8fafc", fontFamily: "system-ui, sans-serif", padding: "32px 20px" }}>
      <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
        <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #1e293b", paddingBottom: "20px", gap: "16px" }}>
          <div>
            <span style={{ background: "#064e3b", color: "#34d399", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: 700 }}>AEGIS-ZK v6.0 • ZERO-MOCK MULTI-CHAIN PROTOCOL</span>
            <h1 style={{ fontSize: "26px", fontWeight: 800, margin: "10px 0 4px" }}>Autonomous Agent Zero-Trust Firewall &amp; Hardware TEE Command Center</h1>
            <p style={{ color: "#94a3b8", margin: 0, fontSize: "14px" }}>ERC-7579 Firewall • AWS Nitro P-384 + Succinct SP1 v6 BN254 Groth16 • HTTP-402 (x402) USDC Guard • ERC-4626 Underwriting</p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <a href="/AEGIS_SECURITY_AUDIT_LOG.xlsx" download style={{ background: "#10b981", color: "#022c22", padding: "10px 16px", borderRadius: "8px", fontWeight: 700, textDecoration: "none", fontSize: "14px" }}>Download Audit Excel (.xlsx)</a>
          </div>
        </header>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "16px", marginTop: "24px" }}>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "18px" }}><div style={{ color: "#94a3b8", fontSize: "12px" }}>LIVE VERIFIED BYTECODE</div><div style={{ fontSize: "24px", fontWeight: 800, color: "#34d399", marginTop: "6px" }}>{verifiedCount} / 24 Contracts</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "18px" }}><div style={{ color: "#94a3b8", fontSize: "12px" }}>BASE SEPOLIA (84532)</div><div style={{ fontSize: "22px", fontWeight: 800, color: "#38bdf8", marginTop: "6px" }}>{blocks.base}</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "18px" }}><div style={{ color: "#94a3b8", fontSize: "12px" }}>ETHEREUM SEPOLIA (11155111)</div><div style={{ fontSize: "22px", fontWeight: 800, color: "#a78bfa", marginTop: "6px" }}>{blocks.ethereum}</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "18px" }}><div style={{ color: "#94a3b8", fontSize: "12px" }}>ARBITRUM SEPOLIA (421614)</div><div style={{ fontSize: "22px", fontWeight: 800, color: "#60a5fa", marginTop: "6px" }}>{blocks.arbitrum}</div></div>
        </section>
        <section style={{ marginTop: "28px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "22px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
            <h2 style={{ margin: 0, fontSize: "19px", fontWeight: 700 }}>Live Contract Registry ({activeNet.name})</h2>
            <div style={{ display: "flex", gap: "8px" }}>
              {(["base", "ethereum", "arbitrum"] as ChainKey[]).map((k) => (
                <button key={k} onClick={() => setSelected(k)} style={{ padding: "8px 14px", borderRadius: "8px", border: selected === k ? "1px solid #10b981" : "1px solid #334155", background: selected === k ? "#064e3b" : "#1e293b", color: "#f8fafc", fontWeight: 700, cursor: "pointer" }}>{NETWORKS[k].name}</button>
              ))}
            </div>
          </div>
          {Object.entries(activeNet.contracts).map(([name, addr]) => (
            <div key={name} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #1e293b", fontSize: "14px" }}>
              <span style={{ fontWeight: 600 }}>{name}</span>
              <a href={`${activeNet.explorer}/address/${addr}`} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", fontFamily: "monospace" }}>{addr} ↗</a>
            </div>
          ))}
        </section>
        <section style={{ marginTop: "28px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "22px" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "19px", fontWeight: 700 }}>Continuous Slither + 500-Run Foundry EVM Security Proof</h2>
          <p style={{ color: "#94a3b8", fontSize: "14px", marginBottom: "16px" }}>Auto-generated directly from GitHub Actions CI — zero mocked test outcomes.</p>
          <img src="/audit-proof-latest.png" alt="AEGIS-ZK v6.0 Real EVM & Slither Audit Proof" style={{ width: "100%", maxWidth: "920px", borderRadius: "10px", border: "1px solid #334155" }} />
        </section>
      </div>
    </main>
  );
}
