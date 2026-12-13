# AEGIS-ZK v6.0 — Autonomous Agent Zero-Trust Firewall & Hardware TEE Protocol

- **Live Multi-Chain Command Center:** https://frontend-ten-psi-14.vercel.app
- **2.5-Minute Walkthrough & Exploit Demo:** https://youtu.be/TxIC-lKZmBU
- **Continuous Security Audit Workbook:** [`audit-reports/AEGIS_SECURITY_AUDIT_LOG.xlsx`](audit-reports/AEGIS_SECURITY_AUDIT_LOG.xlsx)

![Real EVM & Slither Security Audit Proof](audit-reports/audit-proof-latest.png)

## Live Multi-Chain Deployments (24 Zero-Mock Contracts Across 3 Networks)

### Base Sepolia (Chain ID `84532`)
| Module | Live Address | Explorer |
| :--- | :--- | :--- |
| `AegisX402PaymentGuard` | `0x3D0C52E8Dbbe9825bbf1e042B02d16DF0C8883e1` | [Verify On-Chain](https://sepolia.basescan.org/address/0x3D0C52E8Dbbe9825bbf1e042B02d16DF0C8883e1) |
| `AegisCrossChainSessionMirror` | `0x96B33e222caa96e67AFd2eD4125b3B281fC76318` | [Verify On-Chain](https://sepolia.basescan.org/address/0x96B33e222caa96e67AFd2eD4125b3B281fC76318) |
| `AegisSecurityCouncil` | `0xE17D55D1341471d9E613ccE6fE06561AA9715eA0` | [Verify On-Chain](https://sepolia.basescan.org/address/0xE17D55D1341471d9E613ccE6fE06561AA9715eA0) |
| `AegisOracleGuard` | `0xD08Ae2c9Fc6c0C1Df2C42bB420d344E0EFFA6D60` | [Verify On-Chain](https://sepolia.basescan.org/address/0xD08Ae2c9Fc6c0C1Df2C42bB420d344E0EFFA6D60) |
| `AegisSessionRegistry` | `0xb6DA5F3FF5224eafF7bf6A0D0EaB733E40591FaD` | [Verify On-Chain](https://sepolia.basescan.org/address/0xb6DA5F3FF5224eafF7bf6A0D0EaB733E40591FaD) |
| `AegisExecutionHook` | `0x7673B12d5ec4EC4B26c961206ee498347e2b63a2` | [Verify On-Chain](https://sepolia.basescan.org/address/0x7673B12d5ec4EC4B26c961206ee498347e2b63a2) |
| `AegisAccountFactory` | `0x43C5e4bD877b1D702f69AA59D5Bfd7cB674ffafF` | [Verify On-Chain](https://sepolia.basescan.org/address/0x43C5e4bD877b1D702f69AA59D5Bfd7cB674ffafF) |
| `AegisUnderwritingVault` | `0x35f9E54442c5f4CDd0BABf5447222327aD0B6ecF` | [Verify On-Chain](https://sepolia.basescan.org/address/0x35f9E54442c5f4CDd0BABf5447222327aD0B6ecF) |

### Ethereum Sepolia (Chain ID `11155111`)
| Module | Live Address | Explorer |
| :--- | :--- | :--- |
| `AegisX402PaymentGuard` | `0x2bDc6c85b3AD110Ac3122113e5d386Ca76516bcC` | [Verify On-Chain](https://sepolia.etherscan.io/address/0x2bDc6c85b3AD110Ac3122113e5d386Ca76516bcC) |
| `AegisCrossChainSessionMirror` | `0xa5D9fBa5C78999D5645534478FEbE4B0AC4D442C` | [Verify On-Chain](https://sepolia.etherscan.io/address/0xa5D9fBa5C78999D5645534478FEbE4B0AC4D442C) |
| `AegisSecurityCouncil` | `0xE78947bFfF08E188272D09E4B39Df711c839aC72` | [Verify On-Chain](https://sepolia.etherscan.io/address/0xE78947bFfF08E188272D09E4B39Df711c839aC72) |
| `AegisOracleGuard` | `0xe2D51995d4236a00E90939F4eEF23b0a85057Fcd` | [Verify On-Chain](https://sepolia.etherscan.io/address/0xe2D51995d4236a00E90939F4eEF23b0a85057Fcd) |
| `AegisSessionRegistry` | `0xBf477Eb152fE60Ce819fB6f8163d3321d6A83b61` | [Verify On-Chain](https://sepolia.etherscan.io/address/0xBf477Eb152fE60Ce819fB6f8163d3321d6A83b61) |
| `AegisExecutionHook` | `0xe5eF2b78e7587aCf709D1419c5155d40826bc8DA` | [Verify On-Chain](https://sepolia.etherscan.io/address/0xe5eF2b78e7587aCf709D1419c5155d40826bc8DA) |
| `AegisAccountFactory` | `0x56FBD96Ab8cfA7D39B54aA7791906CCa432111FE` | [Verify On-Chain](https://sepolia.etherscan.io/address/0x56FBD96Ab8cfA7D39B54aA7791906CCa432111FE) |
| `AegisUnderwritingVault` | `0x2BD751037b635C54fDF0F613705BEEaa22125887` | [Verify On-Chain](https://sepolia.etherscan.io/address/0x2BD751037b635C54fDF0F613705BEEaa22125887) |

### Arbitrum Sepolia (Chain ID `421614`)
| Module | Live Address | Explorer |
| :--- | :--- | :--- |
| `AegisX402PaymentGuard` | `0x2bDc6c85b3AD110Ac3122113e5d386Ca76516bcC` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0x2bDc6c85b3AD110Ac3122113e5d386Ca76516bcC) |
| `AegisCrossChainSessionMirror` | `0xa5D9fBa5C78999D5645534478FEbE4B0AC4D442C` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0xa5D9fBa5C78999D5645534478FEbE4B0AC4D442C) |
| `AegisSecurityCouncil` | `0xE78947bFfF08E188272D09E4B39Df711c839aC72` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0xE78947bFfF08E188272D09E4B39Df711c839aC72) |
| `AegisOracleGuard` | `0xe2D51995d4236a00E90939F4eEF23b0a85057Fcd` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0xe2D51995d4236a00E90939F4eEF23b0a85057Fcd) |
| `AegisSessionRegistry` | `0xBf477Eb152fE60Ce819fB6f8163d3321d6A83b61` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0xBf477Eb152fE60Ce819fB6f8163d3321d6A83b61) |
| `AegisExecutionHook` | `0xe5eF2b78e7587aCf709D1419c5155d40826bc8DA` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0xe5eF2b78e7587aCf709D1419c5155d40826bc8DA) |
| `AegisAccountFactory` | `0x56FBD96Ab8cfA7D39B54aA7791906CCa432111FE` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0x56FBD96Ab8cfA7D39B54aA7791906CCa432111FE) |
| `AegisUnderwritingVault` | `0x2BD751037b635C54fDF0F613705BEEaa22125887` | [Verify On-Chain](https://sepolia.arbiscan.io/address/0x2BD751037b635C54fDF0F613705BEEaa22125887) |
