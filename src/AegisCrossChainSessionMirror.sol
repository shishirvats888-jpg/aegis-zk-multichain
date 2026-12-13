// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IAegisSessionRegistryView {
    function isActiveSession(address signerKey) external view returns (bool);
    function approvedPCR0(bytes32 pcr0High, bytes16 pcr0Low) external view returns (bool);
}

/// @title AegisCrossChainSessionMirror
/// @notice Verifies and enforces cross-chain AWS Nitro Enclave session attestations across EVM networks
contract AegisCrossChainSessionMirror {
    address public immutable governanceTimelock;
    address public immutable securityCouncil;
    address public immutable localSessionRegistry;

    struct MessageSource {
        address bridgeEndpoint;
        bool trusted;
    }

    struct MirroredSession {
        uint256 originChainId;
        bytes32 pcr0High;
        bytes16 pcr0Low;
        uint64 expiresAt;
        bool revoked;
    }

    mapping(uint256 => MessageSource) public trustedSources;
    mapping(address => MirroredSession) public mirroredSessions;

    error UnauthorizedGovernance();
    error UnauthorizedGuardian();
    error UntrustedCrossChainSource(uint256 chainId, address sender);
    error ZeroAddress();
    error UnknownPCR0();
    error SessionExpired();
    error SessionRevoked();

    event TrustedSourceUpdated(uint256 indexed originChainId, address indexed bridgeEndpoint, bool trusted);
    event SessionMirrored(uint256 indexed originChainId, address indexed enclaveSigner, uint64 expiresAt);
    event MirroredSessionRevoked(address indexed enclaveSigner);

    constructor(address _governanceTimelock, address _securityCouncil, address _localSessionRegistry) {
        if (_governanceTimelock == address(0) || _securityCouncil == address(0) || _localSessionRegistry == address(0)) revert ZeroAddress();
        governanceTimelock = _governanceTimelock;
        securityCouncil = _securityCouncil;
        localSessionRegistry = _localSessionRegistry;
    }

    function setTrustedCrossChainSource(uint256 _originChainId, address _bridgeEndpoint, bool _trusted) external {
        if (msg.sender != governanceTimelock) revert UnauthorizedGovernance();
        if (_bridgeEndpoint == address(0)) revert ZeroAddress();
        trustedSources[_originChainId] = MessageSource(_bridgeEndpoint, _trusted);
        emit TrustedSourceUpdated(_originChainId, _bridgeEndpoint, _trusted);
    }

    function receiveCrossChainSession(
        uint256 _originChainId, address _enclaveSigner, bytes32 _pcr0High, bytes16 _pcr0Low, uint64 _expiresAt
    ) external {
        MessageSource memory src = trustedSources[_originChainId];
        if (!src.trusted || msg.sender != src.bridgeEndpoint) revert UntrustedCrossChainSource(_originChainId, msg.sender);
        if (_enclaveSigner == address(0)) revert ZeroAddress();
        if (!IAegisSessionRegistryView(localSessionRegistry).approvedPCR0(_pcr0High, _pcr0Low)) revert UnknownPCR0();
        if (_expiresAt <= block.timestamp) revert SessionExpired();
        mirroredSessions[_enclaveSigner] = MirroredSession(_originChainId, _pcr0High, _pcr0Low, _expiresAt, false);
        emit SessionMirrored(_originChainId, _enclaveSigner, _expiresAt);
    }

    function emergencyRevokeMirror(address _enclaveSigner) external {
        if (msg.sender != securityCouncil && msg.sender != governanceTimelock) revert UnauthorizedGuardian();
        mirroredSessions[_enclaveSigner].revoked = true;
        emit MirroredSessionRevoked(_enclaveSigner);
    }

    function isValidEnclaveSigner(address _signer) external view returns (bool) {
        if (IAegisSessionRegistryView(localSessionRegistry).isActiveSession(_signer)) return true;
        MirroredSession memory m = mirroredSessions[_signer];
        return !m.revoked && m.expiresAt > block.timestamp;
    }
}
