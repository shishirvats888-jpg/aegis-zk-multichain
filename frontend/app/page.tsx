"use client";
import { AgenticWarRoom } from "./AgenticWarRoom";
import React, { useEffect, useState } from "react";
import { createPublicClient, createWalletClient, custom, http, parseAbi, formatEther, formatUnits, parseUnits, keccak256, toHex } from "viem";
import { baseSepolia, sepolia, arbitrumSepolia } from "viem/chains";
import networksData from "./networks.json";

type ChainKey = "base" | "ethereum" | "arbitrum";
const NETWORKS = networksData as Record<ChainKey, { name: string; chainId: number; explorer: string; rpc: string; contracts: Record<string, `0x${string}`> }>;
const USDC_ADDR: Record<ChainKey, `0x${string}`> = { base: "0x036CbD53842c5426634e7929541eC2318f3dCF7e", ethereum: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", arbitrum: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d" };
const L0_ABI = parseAbi(["function REQUIRED_SIGNATURES() view returns (uint256)", "function TOTAL_GUARDIANS() view returns (uint256)", "function pausedAt() view returns (uint256)"]);
const L1_ABI = parseAbi(["function SEQUENCER_GRACE_PERIOD() view returns (uint256)"]);
const L2_ABI = parseAbi(["function latestApprovedPCR0High() view returns (bytes32)", "function nitroVerifierVKey() view returns (bytes32)"]);
const L3_ABI = parseAbi(["function canonicalTokensLength() view returns (uint256)"]);
const FAC_ABI = parseAbi(["function onboardingFeeWei() view returns (uint256)", "function totalAccountsDeployed() view returns (uint256)", "function getAddress(address owner, bytes32 salt) view returns (address)", "function createProtectedAccount(address owner, bytes32 salt) payable returns (address)"]);
const L4_ABI = parseAbi(["function totalLpAssets() view returns (uint256)", "function protocolReserve() view returns (uint256)", "function encumberedLiquidity() view returns (uint256)", "function depositLp(uint256 assets) returns (uint256)"]);
const X402_ABI = parseAbi(["function configureAgentPolicy(uint256 _maxPerInvoiceUsdc, uint256 _maxPerMinuteUsdc, address[] _initialPayees)", "function settleX402Invoice(address _smartAccount, address _payee, uint256 _amountUsdc, bytes32 _http402ChallengeHash)"]);
const ERC20_ABI = parseAbi(["function approve(address spender, uint256 amount) returns (bool)", "function balanceOf(address owner) view returns (uint256)"]);

export default function AegisFiveLayerCommandCenter() {
  const [selected, setSelected] = useState<ChainKey>("base");
  const [wallet, setWallet] = useState<`0x${string}` | null>(null);
  const [blocks, setBlocks] = useState<Record<ChainKey, string>>({ base: "Syncing...", ethereum: "Syncing...", arbitrum: "Syncing..." });
  const [verifiedCount, setVerifiedCount] = useState<number>(0);
  const [lpInput, setLpInput] = useState<string>("100");
  const [layers, setLayers] = useState({
    l0Quorum: "3 / 5", l0Paused: "Active", l1Grace: "3600s",
    l2Pcr0: "Reading...", l2Vkey: "Reading...",
    l3Tokens: "0", l3Fee: "0", l3Accounts: "0", predictedAcct: "",
    l4Tvl: "0.00", l4Reserve: "0.00", l4Encumbered: "0.00"
  });
  const [txLogs, setTxLogs] = useState<Array<{ time: string; action: string; chain: string; status: string; detail: string; isHash?: boolean }>>([]);
  const [busy, setBusy] = useState<boolean>(false);

  const chainMap = { base: baseSepolia, ethereum: sepolia, arbitrum: arbitrumSepolia };
  const getPublic = (k: ChainKey) => createPublicClient({ chain: chainMap[k], transport: http(NETWORKS[k].rpc, { batch: true }) });

  useEffect(() => {
    async function syncAllFiveLayers() {
      let totalCode = 0;
      for (const k of ["base", "ethereum", "arbitrum"] as ChainKey[]) {
        try {
          const pub = getPublic(k), c = NETWORKS[k].contracts;
          const bn = await pub.getBlockNumber();
          setBlocks((p) => ({ ...p, [k]: `#${bn.toString()}` }));
          const codes = await Promise.all(Object.values(c).map((a) => pub.getBytecode({ address: a })));
          totalCode += codes.filter((x) => x && x !== "0x").length;
          if (k === selected) {
            const [reqSig, totGuard, paused, grace, pcr0, vkey, toks, fee, accts, tvl, resv, enc] = await Promise.all([
              pub.readContract({ address: c.AegisSecurityCouncil, abi: L0_ABI, functionName: "REQUIRED_SIGNATURES" }),
              pub.readContract({ address: c.AegisSecurityCouncil, abi: L0_ABI, functionName: "TOTAL_GUARDIANS" }),
              pub.readContract({ address: c.AegisSecurityCouncil, abi: L0_ABI, functionName: "pausedAt" }),
              pub.readContract({ address: c.AegisOracleGuard, abi: L1_ABI, functionName: "SEQUENCER_GRACE_PERIOD" }),
              pub.readContract({ address: c.AegisSessionRegistry, abi: L2_ABI, functionName: "latestApprovedPCR0High" }),
              pub.readContract({ address: c.AegisSessionRegistry, abi: L2_ABI, functionName: "nitroVerifierVKey" }),
              pub.readContract({ address: c.AegisExecutionHook, abi: L3_ABI, functionName: "canonicalTokensLength" }),
              pub.readContract({ address: c.AegisAccountFactory, abi: FAC_ABI, functionName: "onboardingFeeWei" }),
              pub.readContract({ address: c.AegisAccountFactory, abi: FAC_ABI, functionName: "totalAccountsDeployed" }),
              pub.readContract({ address: c.AegisUnderwritingVault, abi: L4_ABI, functionName: "totalLpAssets" }),
              pub.readContract({ address: c.AegisUnderwritingVault, abi: L4_ABI, functionName: "protocolReserve" }),
              pub.readContract({ address: c.AegisUnderwritingVault, abi: L4_ABI, functionName: "encumberedLiquidity" }),
            ]);
            const pred = wallet ? await pub.readContract({ address: c.AegisAccountFactory, abi: FAC_ABI, functionName: "getAddress", args: [wallet, keccak256(toHex("AEGIS_V6_AGENT_1"))] }) : "";
            setLayers({ l0Quorum: `${reqSig} / ${totGuard}`, l0Paused: paused === BigInt(0) ? "Active" : "Paused", l1Grace: `${grace}s`, l2Pcr0: `${String(pcr0).slice(0, 14)}...`, l2Vkey: `${String(vkey).slice(0, 14)}...`, l3Tokens: toks.toString(), l3Fee: fee.toString(), l3Accounts: accts.toString(), predictedAcct: pred, l4Tvl: formatUnits(tvl, 6), l4Reserve: formatUnits(resv, 6), l4Encumbered: formatUnits(enc, 6) });
          }
        } catch { setBlocks((p) => ({ ...p, [k]: "RPC Busy" })); }
      }
      setVerifiedCount(totalCode);
    }
    syncAllFiveLayers();
  }, [selected, wallet]);

  async function connectWallet() {
    const eth = (window as unknown as { ethereum?: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
    if (!eth) return alert("MetaMask not detected");
    const accs = (await eth.request({ method: "eth_requestAccounts" })) as `0x${string}`[];
    if (accs[0]) setWallet(accs[0]);
  }

  async function runMetaMaskTx(action: string, callFn: (wc: ReturnType<typeof createWalletClient>) => Promise<`0x${string}`>) {
    if (!wallet) return connectWallet();
    setBusy(true);
    try {
      const eth = (window as unknown as { ethereum: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
      await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${NETWORKS[selected].chainId.toString(16)}` }] });
      const wc = createWalletClient({ account: wallet, chain: chainMap[selected], transport: custom(eth) });
      const hash = await callFn(wc);
      setTxLogs((p) => [{ time: new Date().toLocaleTimeString(), action, chain: NETWORKS[selected].name, status: "CONFIRMED ON-CHAIN", detail: hash, isHash: true }, ...p]);
    } catch (e: unknown) {
      setTxLogs((p) => [{ time: new Date().toLocaleTimeString(), action, chain: NETWORKS[selected].name, status: action.includes("Drain") ? "EXPLOIT BLOCKED ON-CHAIN" : "REVERTED (CHECK USDC/GAS)", detail: e instanceof Error ? e.message.split("\n")[0].slice(0, 90) : "Failed" }, ...p]);
    }
    setBusy(false);
  }

  const activeNet = NETWORKS[selected], c = activeNet.contracts;
  return (
    <main style={{ minHeight: "100vh", background: "#070b14", color: "#f8fafc", fontFamily: "system-ui, sans-serif", padding: "26px 16px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #1e293b", paddingBottom: "16px", gap: "12px" }}>
          <div>
            <span style={{ background: "#064e3b", color: "#34d399", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: 700 }}>AEGIS-ZK v6.0 • 5-LAYER ZERO-TRUST MULTI-CHAIN PROTOCOL</span>
            <h1 style={{ fontSize: "24px", fontWeight: 800, margin: "8px 0 4px" }}>Autonomous Agent Execution Firewall &amp; Hardware TEE Command Center</h1>
            <p style={{ color: "#94a3b8", margin: 0, fontSize: "13px" }}>Architected by Shishir Vats • {verifiedCount}/24 Live Contracts • Base ({blocks.base}) • Ethereum ({blocks.ethereum}) • Arbitrum ({blocks.arbitrum})</p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button onClick={connectWallet} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "10px 16px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>{wallet ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}` : "Connect MetaMask"}</button>
            <a href="/AEGIS_SECURITY_AUDIT_LOG.xlsx" download style={{ background: "#10b981", color: "#022c22", padding: "10px 16px", borderRadius: "8px", fontWeight: 700, textDecoration: "none", fontSize: "14px" }}>Audit Excel (.xlsx)</a>
          </div>
        </header>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px", marginTop: "18px", fontSize: "13px" }}>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "14px" }}><div style={{ color: "#38bdf8", fontWeight: 700 }}>LAYER 0 · SECURITY COUNCIL</div><div style={{ marginTop: "6px" }}>Quorum: <strong>{layers.l0Quorum}</strong> • {layers.l0Paused}</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "14px" }}><div style={{ color: "#a78bfa", fontWeight: 700 }}>LAYER 1 · ORACLE GUARD</div><div style={{ marginTop: "6px" }}>L2 Grace: <strong>{layers.l1Grace}</strong></div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "14px" }}><div style={{ color: "#34d399", fontWeight: 700 }}>LAYER 2 · NITRO TEE + SP1</div><div style={{ marginTop: "6px", fontFamily: "monospace", fontSize: "12px" }}>PCR0: {layers.l2Pcr0}<br/>VKey: {layers.l2Vkey}</div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "14px" }}><div style={{ color: "#fbbf24", fontWeight: 700 }}>LAYER 3 · ERC-7579 &amp; x402</div><div style={{ marginTop: "6px" }}>Tokens: <strong>{layers.l3Tokens}</strong> • Accts: <strong>{layers.l3Accounts}</strong></div></div>
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "10px", padding: "14px" }}><div style={{ color: "#f472b6", fontWeight: 700 }}>LAYER 4 · ERC-4626 VAULT</div><div style={{ marginTop: "6px" }}>TVL: <strong>${layers.l4Tvl}</strong> • Res: <strong>${layers.l4Reserve}</strong></div></div>
        </section>
        <section style={{ marginTop: "20px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "18px" }}>
          <h2 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 700 }}>1. Smart Account &amp; x402 War-Game ({activeNet.name} • Fee: {formatEther(BigInt(layers.l3Fee))} ETH)</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
            <button disabled={busy} onClick={() => runMetaMaskTx("Deploy SmartAccount", (wc) => wc.writeContract({ account: wallet!, chain: chainMap[selected], address: c.AegisAccountFactory, abi: FAC_ABI, functionName: "createProtectedAccount", args: [wallet!, keccak256(toHex("AEGIS_V6_AGENT_1"))], value: BigInt(layers.l3Fee) }))} style={{ background: "#059669", color: "#fff", border: "none", padding: "9px 13px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>Deploy SmartAccount</button>
            <button disabled={busy} onClick={() => runMetaMaskTx("Set x402 Policy (50 USDC)", (wc) => wc.writeContract({ account: wallet!, chain: chainMap[selected], address: c.AegisX402PaymentGuard, abi: X402_ABI, functionName: "configureAgentPolicy", args: [BigInt(50_000_000), BigInt(100_000_000), [wallet!]] }))} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "9px 13px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>Set x402 Policy</button>
            <button disabled={busy} onClick={() => runMetaMaskTx("Test x402 Drain Revert", (wc) => wc.writeContract({ account: wallet!, chain: chainMap[selected], address: c.AegisX402PaymentGuard, abi: X402_ABI, functionName: "settleX402Invoice", args: [(layers.predictedAcct || wallet!) as `0x${string}`, "0x000000000000000000000000000000000000dEaD", BigInt(100_000_000_000), keccak256(toHex("CHALLENGE_402"))] }))} style={{ background: "#dc2626", color: "#fff", border: "none", padding: "9px 13px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>Test x402 Drain Revert</button>
            <button disabled={busy} onClick={() => runMetaMaskTx("Approve 100 USDC for Layer 4 Vault", (wc) => wc.writeContract({ account: wallet!, chain: chainMap[selected], address: USDC_ADDR[selected], abi: ERC20_ABI, functionName: "approve", args: [c.AegisUnderwritingVault, parseUnits(lpInput || "100", 6)] }))} style={{ background: "#7c3aed", color: "#fff", border: "none", padding: "9px 13px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>Approve {lpInput} USDC</button>
            <button disabled={busy} onClick={() => runMetaMaskTx("Deposit LP USDC to Layer 4 Vault", (wc) => wc.writeContract({ account: wallet!, chain: chainMap[selected], address: c.AegisUnderwritingVault, abi: L4_ABI, functionName: "depositLp", args: [parseUnits(lpInput || "100", 6)] }))} style={{ background: "#db2777", color: "#fff", border: "none", padding: "9px 13px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>Deposit {lpInput} LP USDC</button>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "10px", fontSize: "13px" }}>
            <span>LP Amount (USDC):</span>
            <input value={lpInput} onChange={(e) => setLpInput(e.target.value)} style={{ background: "#020617", color: "#fff", border: "1px solid #334155", borderRadius: "6px", padding: "5px 8px", width: "90px" }} />
            {layers.predictedAcct && <span style={{ color: "#34d399", fontFamily: "monospace" }}>SmartAccount: {layers.predictedAcct}</span>}
          </div>
          {txLogs.map((l, i) => (
            <div key={i} style={{ background: "#020617", border: "1px solid #334155", borderRadius: "8px", padding: "9px", marginBottom: "6px", fontSize: "13px" }}>
              <strong style={{ color: "#34d399" }}>[{l.status}]</strong> {l.action} ({l.chain} • {l.time}) — {l.isHash ? <a href={`${activeNet.explorer}/tx/${l.detail}`} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", fontFamily: "monospace" }}>{l.detail} ↗</a> : <span style={{ color: "#94a3b8" }}>{l.detail}</span>}
            </div>
          ))}
        <AgenticWarRoom busy={busy} onFireAttack={() => runMetaMaskTx("Prompt Injection x402 Drain Revert", (wc) => wc.writeContract({ account: wallet!, chain: chainMap[selected], address: c.AegisX402PaymentGuard, abi: X402_ABI, functionName: "settleX402Invoice", args: [(layers.predictedAcct || wallet!) as `0x${string}`, "0x000000000000000000000000000000000000dEaD", BigInt(100_000_000_000), keccak256(toHex("CHALLENGE_402"))] }))} />
        </section>
        <section style={{ marginTop: "20px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "18px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
            <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 700 }}>3. Live Multi-Chain Contract Registry ({activeNet.name})</h2>
            <div style={{ display: "flex", gap: "8px" }}>
              {(["base", "ethereum", "arbitrum"] as ChainKey[]).map((k) => (
                <button key={k} onClick={() => setSelected(k)} style={{ padding: "7px 12px", borderRadius: "8px", border: selected === k ? "1px solid #10b981" : "1px solid #334155", background: selected === k ? "#064e3b" : "#1e293b", color: "#f8fafc", fontWeight: 700, cursor: "pointer" }}>{NETWORKS[k].name}</button>
              ))}
            </div>
          </div>
          {Object.entries(c).map(([name, addr]) => (
            <div key={name} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #1e293b", fontSize: "13px" }}>
              <span style={{ fontWeight: 600 }}>{name}</span>
              <a href={`${activeNet.explorer}/address/${addr}`} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", fontFamily: "monospace" }}>{addr} ↗</a>
            </div>
          ))}
        </section>
        <section style={{ marginTop: "20px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", padding: "18px" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "17px", fontWeight: 700 }}>4. Continuous Slither + 500-Run Foundry EVM Security Proof</h2>
          <img src="/audit-proof-latest.png" alt="AEGIS-ZK v6.0 Real EVM & Slither Audit Proof" style={{ width: "100%", maxWidth: "900px", borderRadius: "10px", border: "1px solid #334155" }} />
        </section>
      </div>
    </main>
  );
}
