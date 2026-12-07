// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.20;

/// @title VCH Anchor
/// @notice Publishes Merkle roots of VCH event batches. No owner, no upgrade path,
///         no fees, no stored state. Verifiers read the `Anchored` logs; the earliest
///         log for a given root gives that root's time.
contract VCHAnchor {
    /// @param root     RFC 6962 Merkle root of the batch (leaf = SHA256(0x00 || eventId))
    /// @param anchorer Address that published the root (says nothing about event authorship)
    /// @param count    Number of events in the batch
    /// @param uri      Optional location of the batch manifest (list of leaves)
    event Anchored(bytes32 indexed root, address indexed anchorer, uint64 count, string uri);

    function anchor(bytes32 root, uint64 count, string calldata uri) external {
        emit Anchored(root, msg.sender, count, uri);
    }
}
