# AEGIS-ZK Multi-Chain Protocol

Zero-trust multi-chain execution firewall for autonomous AI agents across **Base Sepolia**, **Ethereum Sepolia**, and **Arbitrum Sepolia**.

Combines a 3-of-5 guardian circuit breaker (`SecurityCouncil`), Chainlink & L2 sequencer bounds (`OracleGuard`), AWS Nitro TEE + Succinct SP1 v6 Groth16 verification (`SessionRegistry`), ERC-7579 execution hooks (`ExecutionHook` & `X402PaymentGuard`), and an ERC-4626 slashable USDC underwriting reserve (`UnderwritingVault`).

## Live Dashboard & Documentation
- **Command Center:** https://vercel.app
- **Verifiable Agent Passports (T3N DID):** https://vercel.app
- **Threat Model & Trade-Offs:** [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md)
- **Changelog:** [CHANGELOG.md](CHANGELOG.md)
