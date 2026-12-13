// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20Transfer {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title AegisX402PaymentGuard
/// @notice Deterministic on-chain guardrail for autonomous AI agent HTTP 402 (x402) USDC micropayments
contract AegisX402PaymentGuard {
    address public immutable governanceTimelock;
    address public immutable usdc;

    struct AgentX402Policy {
        uint256 maxPerInvoiceUsdc;
        uint256 maxPerMinuteUsdc;
        uint256 currentWindowStart;
        uint256 currentWindowSpent;
        bool active;
    }

    mapping(address => AgentX402Policy) public policies;
    mapping(address => mapping(address => bool)) public approvedPayees;
    mapping(bytes32 => bool) public settledInvoiceHashes;

    error UnauthorizedGovernance();
    error ZeroAddress();
    error PolicyInactive();
    error UnapprovedX402Payee(address payee);
    error InvoiceAlreadySettled(bytes32 invoiceHash);
    error PerInvoiceCapExceeded(uint256 amount, uint256 cap);
    error PerMinuteVelocityExceeded(uint256 projected, uint256 cap);
    error TransferFailed();

    event PolicyConfigured(address indexed smartAccount, uint256 maxPerInvoice, uint256 maxPerMinute);
    event PayeeStatusUpdated(address indexed smartAccount, address indexed payee, bool allowed);
    event X402PaymentSettled(address indexed smartAccount, address indexed payee, bytes32 indexed invoiceHash, uint256 amountUsdc);

    constructor(address _usdc, address _governanceTimelock) {
        if (_usdc == address(0) || _governanceTimelock == address(0)) revert ZeroAddress();
        usdc = _usdc;
        governanceTimelock = _governanceTimelock;
    }

    function configureAgentPolicy(uint256 _maxPerInvoiceUsdc, uint256 _maxPerMinuteUsdc, address[] calldata _initialPayees) external {
        AgentX402Policy storage p = policies[msg.sender];
        p.maxPerInvoiceUsdc = _maxPerInvoiceUsdc;
        p.maxPerMinuteUsdc = _maxPerMinuteUsdc;
        p.active = true;
        for (uint256 i = 0; i < _initialPayees.length; i++) {
            if (_initialPayees[i] == address(0)) revert ZeroAddress();
            approvedPayees[msg.sender][_initialPayees[i]] = true;
            emit PayeeStatusUpdated(msg.sender, _initialPayees[i], true);
        }
        emit PolicyConfigured(msg.sender, _maxPerInvoiceUsdc, _maxPerMinuteUsdc);
    }

    function setPayeeApproval(address _payee, bool _allowed) external {
        if (_payee == address(0)) revert ZeroAddress();
        approvedPayees[msg.sender][_payee] = _allowed;
        emit PayeeStatusUpdated(msg.sender, _payee, _allowed);
    }

    function settleX402Invoice(address _smartAccount, address _payee, uint256 _amountUsdc, bytes32 _http402ChallengeHash) external {
        AgentX402Policy storage p = policies[_smartAccount];
        if (!p.active) revert PolicyInactive();
        if (!approvedPayees[_smartAccount][_payee]) revert UnapprovedX402Payee(_payee);
        bytes32 replayKey = keccak256(abi.encodePacked(block.chainid, _smartAccount, _http402ChallengeHash));
        if (settledInvoiceHashes[replayKey]) revert InvoiceAlreadySettled(replayKey);
        if (_amountUsdc > p.maxPerInvoiceUsdc) revert PerInvoiceCapExceeded(_amountUsdc, p.maxPerInvoiceUsdc);
        if (block.timestamp >= p.currentWindowStart + 60) {
            p.currentWindowStart = block.timestamp;
            p.currentWindowSpent = 0;
        }
        uint256 projected = p.currentWindowSpent + _amountUsdc;
        if (projected > p.maxPerMinuteUsdc) revert PerMinuteVelocityExceeded(projected, p.maxPerMinuteUsdc);
        settledInvoiceHashes[replayKey] = true;
        p.currentWindowSpent = projected;
        bool ok = IERC20Transfer(usdc).transferFrom(_smartAccount, _payee, _amountUsdc);
        if (!ok) revert TransferFailed();
        emit X402PaymentSettled(_smartAccount, _payee, replayKey, _amountUsdc);
    }
}
