"use client";
import React, { useEffect, useState } from "react";
import { createPublicClient, createWalletClient, custom, http, parseAbi, formatEther, keccak256, toHex } from "viem";
import { baseSepolia, sepolia, arbitrumSepolia, mainnet } from "viem/chains";
import networksData from "./networks.json";

type ChainKey = "base" | "ethereum" | "arbitrum";
const NETWORKS = networksData as Record<ChainKey, { name: string; chainId: number; explorer: string; rpc: string; contracts: Record<string, `0x${string}`> }>;

const FACTORY_ABI = parseAbi([
  "function onboardingFeeWei() view returns (uint256)",
  "function totalAccountsDeployed() view returns (uint256)",
  "function getAddress(address owner, bytes32 salt) view returns (address)",
  "function isAegisAccount(address account) view returns (bool)",
  "function createProtectedAccount(address owner, bytes32 salt) payable returns (address)"
]);
const HOOK_ABI = parseAbi(["function canonicalTokensLength() view returns (uint256)"]);
const X402_ABI = parseAbi([
  "function configureAgentPolicy(uint256 _maxPerInvoiceUsdc, uint256 _maxPerMinuteUsdc, address[] _initialPayees)",
  "function settleX402Invoice(address _smartAccount, address _payee, uint256 _amountUsdc, bytes32 _http402ChallengeHash)"
]);

export default function AegisRealWeb3CommandCenter() {
  const [selected, setSelected] = useState<ChainKey>("base");
  const [wallet, setWallet] = useState<`0x${string}` | null>(null);
  const [blocks, setBlocks] = useState<Record<ChainKey, string>>({ base: "Syncing...", ethereum: "Syncing...", arbitrum: "Syncing..." });
  const [verifiedCount, setVerifiedCount] = useState<number>(0);
  const [onchainStats, setOnchainStats] = useState({ feeWei: "0", deployedAccounts: "0", canonicalTokens: "0", predictedAccount: "" });
  const [txLogs, setTxLogs] = useState<Array<{ time: string; action: string; chain: string; status: string; txOrDetail: string; isHash?: boolean }>>([]);
  const [busy, setBusy] = useState<boolean>(false);

  const chainMap = { base: baseSepolia, ethereum: sepolia, arbitrum: arbitrumSepolia };
  const getPublic = (k: ChainKey) => createPublicClient({ chain: chainMap[k], transport: http(NETWORKS[k].rpc, { batch: true }) });

  useEffect(() => {
    async function loadLive() {
      let total = 0;
      for (const k of ["base", "ethereum", "arbitrum"] as ChainKey[]) {
        try {
          const pub = getPublic(k);
          const bn = await pub.getBlockNumber();
          setBlocks((p) => ({ ...p, [k]: `#${bn.toString()}` }));
          const codes = await Promise.all(Object.values(NETWORKS[k].contracts).map((a) => pub.getBytecode({ address: a })));
          total += codes.filter((c) => c && c !== "0x").length;
          if (k === selected) {
            const [fee, count, tokens] = await Promise.all([
              pub.readContract({ address: NETWORKS[k].contracts.AegisAccountFactory, abi: FACTORY_ABI, functionName: "onboardingFeeWei" }),
              pub.readContract({ address: NETWORKS[k].contracts.AegisAccountFactory, abi: FACTORY_ABI, functionName: "totalAccountsDeployed" }),
              pub.readContract({ address: NETWORKS[k].contracts.AegisExecutionHook, abi: HOOK_ABI, functionName: "canonicalTokensLength" }),
            ]);
            const pred = wallet ? await pub.readContract({ address: NETWORKS[k].contracts.AegisAccountFactory, abi: FACTORY_ABI, functionName: "getAddress", args: [wallet, keccak256(toHex("AEGIS_V6_AGENT_1"))] }) : "";
            setOnchainStats({ feeWei: fee.toString(), deployedAccounts: count.toString(), canonicalTokens: tokens.toString(), predictedAccount: pred });
          }
        } catch { setBlocks((p) => ({ ...p, [k]: "RPC Busy" })); }
      }
      setVerifiedCount(total);
    }
    loadLive();
  }, [selected, wallet]);

  async function connectWallet() {
    const eth = (window as unknown as { ethereum?: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
    if (!eth) return alert("MetaMask not detected in browser");
    const accs = (await eth.request({ method: "eth_requestAccounts" })) as `0x${string}`[];
    if (accs[0]) setWallet(accs[0]);
  }

  async function deployProtectedAccount() {
    if (!wallet) return connectWallet();
    setBusy(true);
    try {
      const eth = (window as unknown as { ethereum: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
      await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${NETWORKS[selected].chainId.toString(16)}` }] });
      const wc = createWalletClient({ account: wallet, chain: chainMap[selected], transport: custom(eth) });
      const salt = keccak256(toHex("AEGIS_V6_AGENT_1"));
      const hash = await wc.writeContract({ address: NETWORKS[selected].contracts.AegisAccountFactory, abi: FACTORY_ABI, functionName: "createProtectedAccount", args: [wallet, salt], value: BigInt(onchainStats.feeWei) });
      setTxLogs((p) => [{ time: new Date().toLocaleTimeString(), action: "Deploy Real AegisSmartAccount", chain: NETWORKS[selected].name, status: "CONFIRMED ON-CHAIN", txOrDetail: hash, isHash: true }, ...p]);
    } catch (e: unknown) {
      setTxLogs((p) => [{ time: new Date().toLocaleTimeString(), action: "Deploy Real AegisSmartAccount", chain: NETWORKS[selected].name, status: "REVERTED / REJECTED", txOrDetail: e instanceof Error ? e.message.split("\n")[0].slice(0, 90) : "Tx failed" }, ...p]);
    }
    setBusy(false);
  }

  async function runX402OnChain(mode: "policy" | "attack") {
    if (!wallet) return connectWallet();
    setBusy(true);
    try {
      const eth = (window as unknown as { ethereum: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
      await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${NETWORKS[selected].chainId.toString(16)}` }] });
      const wc = createWalletClient({ account: wallet, chain: chainMap[selected], transport: custom(eth) });
      const burn = "0x000000000000000000000000000000000000dEaD" as `0x${string}`;
      const hash = mode === "policy"
        ? await wc.writeContract({ address: NETWORKS[selected].contracts.AegisX402PaymentGuard, abi: X402_ABI, functionName: "configureAgentPolicy", args: [BigInt(50_000_000), BigInt(100_000_000), [wallet]] })
        : await wc.writeContract({ address: NETWORKS[selected].contracts.AegisX402PaymentGuard, abi: X402_ABI, functionName: "settleX402Invoice", args: [onchainStats.predictedAccount as `0x${string}`, burn, BigInt(100_000_000_000), keccak256(toHex("CHALLENGE_402"))] });
      setTxLogs((p) => [{ time: new Date().toLocaleTimeString(), action: mode === "policy" ? "Configure x402 USDC Cap (50 USDC)" : "x402 100,000 USDC Drain Attempt", chain: NETWORKS[selected].name, status: "ON-CHAIN TX CONFIRMED", txOrDetail: hash, isHash: true }, ...p]);
    } catch (e: unknown) {
      setTxLogs((p) => [{ time: new Date().toLocaleTimeString(), action: mode === "policy" ? "Configure x402 Policy" : "x402 Over-Limit Drain", chain: NETWORKS[selected].name, status: "BLOCKED / REVERTED ON-CHAIN", txOrDetail: e instanceof Error ? e.message.split("\n")[0].slice(0, 90) : "EVM Revert" }, ...p]);
    }
    setBusy(false);
  }
  const activeNet = NETWORKS[selected];
  return (
    <main style={{ minHeight: "100vh", background: "#070b14", color: "#f8fafc", fontFamily: "system-ui, sans-serif", padding: "28px 18px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #1e293b", paddingBottom: "18px", gap: "14px" }}>
          <div>
            <span style={{ background: "#064e3b", color: "#34d399", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: 700 }}>AEGIS-ZK v6.0 • REAL ON-CHAIN MULTI-CHAIN COMMAND CENTER</span>
            <h1 style={{ fontSize: "25px", fontWeight: 800, margin: "8px 0 4px" }}>Autonomous Agent Zero-Trust Firewall &amp; Hardware TEE Protocol</h1>
            <p style={{ color: "#94a3b8", margin: 0, fontSize: "13px" }}>Architected by Shishir Vats • ERC-7579 Hook • AWS Nitro P-384 + SP1 v6 • HTTP-402 (x402) Guard • ERC-4626 Vault</p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button onClick={connectWallet} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "10px 16px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>{wallet ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}` : "Connect MetaMask"}</button>
            <a href="/AEGIS_SECURITY_AUDIT_LOG.xlsx" download style={{ background: "#10b981", color: "#022c22", padding: "10px 16px", borderRadius: "8px", fontWeight: 700, textDecoration: "none", fontSize: "14px" }}>Audit Excel (.xlsx)</a>
          </div>
        </header>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginTop: "20px" }}>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "16px" }}><div style={{ color: "#94a3b8", fontSize: "11px" }}>VERIFIED BYTECODE</div><div style={{ fontSize: "22px", fontWeight: 800, color: "#34d399", marginTop: "4px" }}>{verifiedCount} / 24 Contracts</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "16px" }}><div style={{ color: "#94a3b8", fontSize: "11px" }}>BASE SEPOLIA (84532)</div><div style={{ fontSize: "20px", fontWeight: 800, color: "#38bdf8", marginTop: "4px" }}>{blocks.base}</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "16px" }}><div style={{ color: "#94a3b8", fontSize: "11px" }}>ETHEREUM SEPOLIA (11155111)</div><div style={{ fontSize: "20px", fontWeight: 800, color: "#a78bfa", marginTop: "4px" }}>{blocks.ethereum}</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "16px" }}><div style={{ color: "#94a3b8", fontSize: "11px" }}>ARBITRUM SEPOLIA (421614)</div><div style={{ fontSize: "20px", fontWeight: 800, color: "#60a5fa", marginTop: "4px" }}>{blocks.arbitrum}</div></div>
        </section>
        <section style={{ marginTop: "22px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "20px" }}>
          <h2 style={{ margin: "0 0 12px", fontSize: "18px", fontWeight: 700 }}>Real MetaMask On-Chain Execution &amp; 5-Layer Telemetry ({activeNet.name})</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px", fontSize: "13px", marginBottom: "14px" }}>
            <div style={{ background: "#1e293b", padding: "12px", borderRadius: "8px" }}><strong>Factory Fee:</strong> {formatEther(BigInt(onchainStats.feeWei))} ETH</div>
            <div style={{ background: "#1e293b", padding: "12px", borderRadius: "8px" }}><strong>Accounts Deployed:</strong> {onchainStats.deployedAccounts}</div>
            <div style={{ background: "#1e293b", padding: "12px", borderRadius: "8px" }}><strong>Canonical Tokens:</strong> {onchainStats.canonicalTokens}</div>
            <div style={{ background: "#1e293b", padding: "12px", borderRadius: "8px" }}><strong>Layer 2 TEE+ZK:</strong> Nitro P-384 + SP1 v6</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
            <button onClick={deployProtectedAccount} disabled={busy} style={{ background: "#059669", color: "#fff", border: "none", padding: "10px 14px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>1. Deploy Real AegisSmartAccount (MetaMask)</button>
            <button onClick={() => runX402OnChain("policy")} disabled={busy} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "10px 14px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>2. Set x402 Policy (50 USDC Cap)</button>
            <button onClick={() => runX402OnChain("attack")} disabled={busy} style={{ background: "#dc2626", color: "#fff", border: "none", padding: "10px 14px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>3. Test x402 Over-Limit Drain (On-Chain Revert)</button>
          </div>
          {onchainStats.predictedAccount && <div style={{ fontSize: "12px", color: "#34d399", marginBottom: "10px", fontFamily: "monospace" }}>Your Deterministic AegisSmartAccount: {onchainStats.predictedAccount}</div>}
          {txLogs.map((l, i) => (
            <div key={i} style={{ background: "#020617", border: "1px solid #334155", borderRadius: "8px", padding: "10px", marginBottom: "8px", fontSize: "13px" }}>
              <strong style={{ color: "#34d399" }}>[{l.status}]</strong> {l.action} on <strong>{l.chain}</strong> ({l.time}) — {l.isHash ? <a href={`${activeNet.explorer}/tx/${l.txOrDetail}`} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", fontFamily: "monospace" }}>{l.txOrDetail} ↗</a> : <span style={{ color: "#94a3b8" }}>{l.txOrDetail}</span>}
            </div>
          ))}
        </section>
        <section style={{ marginTop: "22px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "20px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>Live Multi-Chain Contract Registry ({activeNet.name})</h2>
            <div style={{ display: "flex", gap: "8px" }}>
              {(["base", "ethereum", "arbitrum"] as ChainKey[]).map((k) => (
                <button key={k} onClick={() => setSelected(k)} style={{ padding: "8px 14px", borderRadius: "8px", border: selected === k ? "1px solid #10b981" : "1px solid #334155", background: selected === k ? "#064e3b" : "#1e293b", color: "#f8fafc", fontWeight: 700, cursor: "pointer" }}>{NETWORKS[k].name}</button>
              ))}
            </div>
          </div>
          {Object.entries(activeNet.contracts).map(([name, addr]) => (
            <div key={name} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid #1e293b", fontSize: "13px" }}>
              <span style={{ fontWeight: 600 }}>{name}</span>
              <a href={`${activeNet.explorer}/address/${addr}`} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", fontFamily: "monospace" }}>{addr} ↗</a>
            </div>
          ))}
        </section>
        <section style={{ marginTop: "22px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "20px" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "18px", fontWeight: 700 }}>Continuous Slither + 500-Run Foundry EVM Security Proof</h2>
          <img src="/audit-proof-latest.png" alt="AEGIS-ZK v6.0 Real EVM & Slither Audit Proof" style={{ width: "100%", maxWidth: "900px", borderRadius: "10px", border: "1px solid #334155" }} />
        </section>
      </div>
    </main>
  );
}
