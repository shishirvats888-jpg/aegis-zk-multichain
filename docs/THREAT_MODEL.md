# Threat Model & Engineering Trade-Offs

## 1. Indirect Prompt Injection & Arbitrary Calldata
Autonomous agents parsing external market feeds or HTTP-402 invoices can be tricked into signing arbitrary token approvals. `AegisExecutionHook` enforces strict target allowlists, 4-byte selector whitelists, and per-minute spending velocity caps on-chain before execution.

## 2. Stale L2 Sequencer Price Feeds
During an L2 sequencer restart on Base or Arbitrum, Chainlink feeds can briefly return stale prices. `AegisOracleGuard` enforces a 3,600-second grace window after sequencer restarts and validates min/max price bounds.

## 3. Enclave Attestation & Cost Trade-Off
AWS Nitro Enclave hardware measurements (`PCR0`: `0xf909ad493cda693d0d336d6e111aac3c9c0cb21f75e99d50c0721d61dc4181aa`) and Succinct SP1 v6 BN254 Groth16 proofs (`VKey`: `0x00b871b055cf8cf9fe12fe69a552fded429973814e7d5ce743d9ef0e31a025c2`) are verified on-chain in `AegisSessionRegistry` with a 30-day session window so the EC2 Nitro host does not need to stay running 24/7 between scoping demos.
