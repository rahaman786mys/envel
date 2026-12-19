// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint64, externalEuint64, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @notice Minimal ERC-7984 interface used by EnvelAuction (cUSDCMock on BSC testnet 97 / local mock).
interface IERC7984Minimal {
    /// @notice Move encrypted `encryptedAmount` from msg.sender to `to`, then call `onConfidentialTransferReceived` on `to`.
    function confidentialTransferAndCall(
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof,
        bytes calldata data
    ) external returns (euint64);

    /// @notice Transfer an already-encrypted amount held by the caller (contract-held escrow ↗ recipient).
    function confidentialTransfer(address to, euint64 amount) external returns (euint64);
}

/// @title ENVEL — sealed-bid allocation auction (3 blocks, stop-out uniform price, winner-blind claim)
/// @notice Testnet prototype. Mock cUSDC only. Not audited; not mainnet-ready.
/// @dev One immutable auction per deployment. No owner, admin, pause, proxy, cancel or withdraw.
///      Only `b3` (3rd-highest bid = clearing price) is ever publicly decryptable.
///      Leaders are stored as encrypted bid indices (`l1..l3`), never as plaintext addresses.
contract EnvelAuction is ZamaMultiChainConfig {
    // ---------------------------------------------------------------------
    // Errors / events
    // ---------------------------------------------------------------------
    error NotToken();
    error AuctionClosed();
    error AlreadyBid();
    error NotAllowed();
    error BadSender();
    error BadParams();
    error NotClosed();
    error AlreadyRevealed();
    error NotRevealed();
    error AlreadySettled();
    error Cancelled();
    error NotSettled();
    error NothingToClaim();
    error AlreadyClaimed();
    error TooEarly();
    error Reentrancy();
    error QuantityMissing();
    error NotEligible();

    event BidSubmitted(address indexed bidder, uint64 indexed index);
    event QuantityCommitted(address indexed bidder);
    event VestedClaimed(address indexed bidder);
    event RevealRequested(bytes32 indexed b3Handle);
    event Settled(uint64 clearingPrice, bool failed);
    event Claimed(address indexed bidder);
    event EmergencyCancelled();
    event EmergencyRefunded(address indexed bidder);

    // cUSDCMock (BSC testnet) expects the receiver callback to return an euint64 handle
    // that the receiver is allowed on; see EnvelAuction.onConfidentialTransferReceived.

    uint64 public constant LOTS = 3;

    // ---------------------------------------------------------------------
    // Immutable configuration
    // ---------------------------------------------------------------------
    IERC7984Minimal public immutable cUSDC;
    address public immutable seller;
    address public immutable auditor;
    uint64 public immutable reservePrice;
    uint64 public immutable closeTime;
    uint64 public immutable emergencyDelay;
    uint64 public immutable walletCap;
    uint8 public immutable requiredTier;
    uint64 public immutable vestingStart;
    uint64 public immutable cliffDuration;
    uint64 public immutable vestingDuration;
    bool public immutable restricted;

    // ---------------------------------------------------------------------
    // Encrypted state
    // ---------------------------------------------------------------------
    euint64 private _b1;
    euint64 private _b2;
    euint64 private _b3;
    euint64 private _l1;
    euint64 private _l2;
    euint64 private _l3;

    mapping(address => euint64) private _bidOf;
    mapping(address => euint64) private _refundOf;
    mapping(address => euint64) private _allocationOf;
    mapping(address => euint64) private _qtyOf;
    // vesting ledger (all encrypted per bidder)
    mapping(address => euint64) private _claimedOf;
    mapping(address => euint64) private _claimableOf;
    mapping(address => bool) public fullyClaimed;

    // ---------------------------------------------------------------------
    // Public state
    // ---------------------------------------------------------------------
    mapping(address => bool) public allowed;
    mapping(address => uint8) public tierOf;
    mapping(address => bool) public quantityCommitted;
    mapping(address => bool) public hasBid;
    mapping(address => uint64) public indexOf;
    mapping(uint64 => address) public bidderAt;
    mapping(address => bool) public claimed;
    mapping(address => bool) public emergencyClaimed;

    uint64 public bidCount;
    bool public revealRequested;
    bool public settled;
    bool public failed;
    bool public cancelled;
    uint64 public clearingPrice;
    bytes32 public b3Handle;

    bytes32[] private _revealHandles;
    bool private _entered;

    modifier nonReentrant() {
        if (_entered) revert Reentrancy();
        _entered = true;
        _;
        _entered = false;
    }

    constructor(
        IERC7984Minimal cUSDC_,
        address seller_,
        uint64 reservePrice_,
        uint64 closeTime_,
        address[] memory allowlist_,
        uint8[] memory tiers_,
        uint8 requiredTier_,
        uint64 walletCap_,
        address auditor_,
        uint64 emergencyDelay_,
        uint64 vestingStart_,
        uint64 cliffDuration_,
        uint64 vestingDuration_
    ) {
        if (address(cUSDC_) == address(0) || seller_ == address(0)) revert BadParams();
        if (reservePrice_ == 0 || reservePrice_ > type(uint64).max - 1) revert BadParams();
        if (closeTime_ <= block.timestamp) revert BadParams();
        if (emergencyDelay_ == 0) revert BadParams();
        if (walletCap_ == 0) revert BadParams();
        if (vestingDuration_ == 0 || cliffDuration_ > vestingDuration_) revert BadParams();
        if (tiers_.length != 0 && tiers_.length != allowlist_.length) revert BadParams();
        if (auditor_ == seller_) revert BadParams();
        if (auditor_ != address(0)) {
            for (uint256 i = 0; i < allowlist_.length; i++) {
                if (allowlist_[i] == auditor_) revert BadParams();
                if (allowlist_[i] == address(0)) revert BadParams();
            }
        }

        cUSDC = cUSDC_;
        seller = seller_;
        auditor = auditor_;
        reservePrice = reservePrice_;
        closeTime = closeTime_;
        emergencyDelay = emergencyDelay_;
        walletCap = walletCap_;
        requiredTier = requiredTier_;
        vestingStart = vestingStart_;
        cliffDuration = cliffDuration_;
        vestingDuration = vestingDuration_;

        restricted = allowlist_.length > 0;
        for (uint256 i = 0; i < allowlist_.length; i++) {
            allowed[allowlist_[i]] = true;
            tierOf[allowlist_[i]] = tiers_.length == 0 ? 0 : tiers_[i];
        }

        // Slots start at R - 1 so bids <= R - 1 never enter the top three (no encrypted ge() gate needed).
        euint64 floor = FHE.asEuint64(reservePrice_ - 1);
        euint64 zero = FHE.asEuint64(0);
        _b1 = floor;
        _b2 = floor;
        _b3 = floor;
        _l1 = zero;
        _l2 = zero;
        _l3 = zero;
        _allowSlots();
    }

    // ---------------------------------------------------------------------
    // Bid path — primary: ERC-7984 confidentialTransferAndCall
    // ---------------------------------------------------------------------
    /// @notice Commit your encrypted requested quantity (one-time encrypted input).
    /// @dev Must be called before bidding. The quantity is only readable by the bidder (+ auditor if set).
    ///      Allocation at claim is `won ? min(quantity, walletCap) : 0`, computed in FHE.
    function commitQuantity(externalEuint64 encryptedQuantity, bytes calldata inputProof) external {
        if (block.timestamp >= closeTime || revealRequested || settled || cancelled) revert AuctionClosed();
        if (hasBid[msg.sender]) revert AlreadyBid();
        if (msg.sender == seller) revert BadSender();
        if (restricted && !allowed[msg.sender]) revert NotAllowed();
        if (restricted && requiredTier > 0 && tierOf[msg.sender] < requiredTier) revert NotEligible();

        euint64 q = FHE.fromExternal(encryptedQuantity, inputProof);
        _qtyOf[msg.sender] = q;
        quantityCommitted[msg.sender] = true;
        FHE.allowThis(q);
        FHE.allow(q, msg.sender);
        if (auditor != address(0)) FHE.allow(q, auditor);
        emit QuantityCommitted(msg.sender);
    }

    /// @notice ERC-7984 receiver callback. The token calls this after moving the actual received amount.
    /// @dev `amount` is the ACTUAL transferred handle (the token clamps to available balance).
    ///      Only cUSDC can call. Uses encrypted bid index = ++bidCount.
    ///      The deployed cUSDCMock expects this callback to return an `euint64` handle the receiver is
    ///      allowed on (verified empirically on BSC testnet 97); we accept the full amount.
    function onConfidentialTransferReceived(address, address from, euint64 amount, bytes calldata)
        external
        returns (ebool)
    {
        if (msg.sender != address(cUSDC)) revert NotToken();
        if (block.timestamp >= closeTime || revealRequested || settled || cancelled) revert AuctionClosed();
        if (from == address(0) || from == seller) revert BadSender();
        if (hasBid[from]) revert AlreadyBid();
        if (restricted && !allowed[from]) revert NotAllowed();
        if (restricted && requiredTier > 0 && tierOf[from] < requiredTier) revert NotEligible();
        if (!quantityCommitted[from]) revert QuantityMissing();

        hasBid[from] = true;
        uint64 idx = ++bidCount;
        indexOf[from] = idx;
        bidderAt[idx] = from;

        _bidOf[from] = amount;
        FHE.allowThis(amount);
        FHE.allow(amount, from);
        if (auditor != address(0)) FHE.allow(amount, auditor);

        _insert(amount, FHE.asEuint64(idx));

        emit BidSubmitted(from, idx);
        ebool accept = FHE.asEbool(true);
        FHE.allowThis(accept);
        FHE.allow(accept, address(cUSDC)); // the token evaluates select(accept, 0, received) for refunds
        return accept;
    }

    /// @dev Branchless top-3 insertion. 3 gt + 5 value selects + 5 index selects (~1.04M HCU).
    ///      Strict gt ↗ equal bids keep the earlier slot (FIFO).
    function _insert(euint64 v, euint64 idx) internal {
        ebool c1 = FHE.gt(v, _b1);
        euint64 nb1 = FHE.select(c1, v, _b1);
        euint64 nv1 = FHE.select(c1, _b1, v);
        euint64 nl1 = FHE.select(c1, idx, _l1);
        euint64 ni1 = FHE.select(c1, _l1, idx);

        ebool c2 = FHE.gt(nv1, _b2);
        euint64 nb2 = FHE.select(c2, nv1, _b2);
        euint64 nv2 = FHE.select(c2, _b2, nv1);
        euint64 nl2 = FHE.select(c2, ni1, _l2);
        euint64 ni2 = FHE.select(c2, _l2, ni1);

        ebool c3 = FHE.gt(nv2, _b3);
        euint64 nb3 = FHE.select(c3, nv2, _b3);
        euint64 nl3 = FHE.select(c3, ni2, _l3);

        _b1 = nb1;
        _b2 = nb2;
        _b3 = nb3;
        _l1 = nl1;
        _l2 = nl2;
        _l3 = nl3;
        _allowSlots();
    }

    function _allowSlots() internal {
        FHE.allowThis(_b1);
        FHE.allowThis(_b2);
        FHE.allowThis(_b3);
        FHE.allowThis(_l1);
        FHE.allowThis(_l2);
        FHE.allowThis(_l3);
    }

    // ---------------------------------------------------------------------
    // Close / reveal / settle
    // ---------------------------------------------------------------------
    /// @notice Permissionless after close. Marks ONLY b3 publicly decryptable and stores its handle.
    function requestReveal() external {
        if (block.timestamp < closeTime) revert NotClosed();
        if (revealRequested) revert AlreadyRevealed();
        if (settled) revert AlreadySettled();
        if (cancelled) revert Cancelled();

        revealRequested = true;
        FHE.makePubliclyDecryptable(_b3);
        b3Handle = FHE.toBytes32(_b3);
        _revealHandles = [b3Handle];
        emit RevealRequested(b3Handle);
    }

    /// @notice Anyone submits the SDK's raw `abiEncodedClearValues` + KMS `decryptionProof`.
    /// @dev Reverts on invalid proof (FHE.checkSignatures reverts internally). Uses stored handle only.
    function settle(bytes calldata abiEncodedClearValues, bytes calldata decryptionProof) external nonReentrant {
        if (!revealRequested) revert NotRevealed();
        if (settled) revert AlreadySettled();
        if (cancelled) revert Cancelled();

        FHE.checkSignatures(_revealHandles, abiEncodedClearValues, decryptionProof);

        uint64 p = abi.decode(abiEncodedClearValues, (uint64));
        settled = true;

        if (p < reservePrice) {
            failed = true;
            emit Settled(0, true);
            return;
        }

        clearingPrice = p;

        // Seller receives 3 * p as three encrypted transfers of p (avoids euint64 overflow of 3*p).
        for (uint256 i = 0; i < 3; i++) {
            euint64 part = FHE.asEuint64(p);
            FHE.allowTransient(part, address(cUSDC));
            cUSDC.confidentialTransfer(seller, part);
        }

        emit Settled(p, false);
    }

    // ---------------------------------------------------------------------
    // Claim — winner-blind
    // ---------------------------------------------------------------------
    /// @notice Every bidder calls the same claim(). FHE decides winner status from encrypted leader indices.
    /// @dev Winners pay `clearingPrice` (deducted from escrow) and get allocation=1; losers/failed get full refund.
    ///      Seller gets private ACL on allocation only (for delivery) — never on bid amounts.
    function claim() external nonReentrant {
        if (!settled) revert NotSettled();
        if (!hasBid[msg.sender]) revert NothingToClaim();
        if (claimed[msg.sender]) revert AlreadyClaimed();
        claimed[msg.sender] = true;

        euint64 bid = _bidOf[msg.sender];
        euint64 zero = FHE.asEuint64(0);
        euint64 one = FHE.asEuint64(1);
        euint64 refund;
        euint64 alloc;

        if (failed) {
            refund = bid;
            alloc = zero;
        } else {
            euint64 idx = FHE.asEuint64(indexOf[msg.sender]);
            ebool won = FHE.or(FHE.or(FHE.eq(idx, _l1), FHE.eq(idx, _l2)), FHE.eq(idx, _l3));
            euint64 price = FHE.asEuint64(clearingPrice);
            euint64 pay = FHE.select(won, price, zero);
            refund = FHE.sub(bid, pay);
            // allocation = won ? min(requested quantity, wallet cap) : 0
            euint64 capped = FHE.min(_qtyOf[msg.sender], FHE.asEuint64(walletCap));
            alloc = FHE.select(won, capped, zero);
        }

        _refundOf[msg.sender] = refund;
        _allocationOf[msg.sender] = alloc;
        FHE.allowThis(refund);
        FHE.allow(refund, msg.sender);
        FHE.allowThis(alloc);
        FHE.allow(alloc, msg.sender);
        FHE.allow(alloc, seller); // seller privately learns winners after claim for delivery (never bid amounts)
        if (auditor != address(0)) {
            FHE.allow(refund, auditor);
            FHE.allow(alloc, auditor);
        }

        FHE.allowTransient(refund, address(cUSDC));
        cUSDC.confidentialTransfer(msg.sender, refund);

        emit Claimed(msg.sender);
    }

    // ---------------------------------------------------------------------
    // Emergency refund (no KMS needed after delay)
    // ---------------------------------------------------------------------
    /// @notice After closeTime + emergencyDelay while unsettled, cancel settlement and let bidders pull full bids.
    function emergencyRefund() external nonReentrant {
        if (settled) revert AlreadySettled();
        if (!cancelled) {
            if (block.timestamp < uint256(closeTime) + uint256(emergencyDelay)) revert TooEarly();
            cancelled = true;
            emit EmergencyCancelled();
        }
        if (!hasBid[msg.sender]) revert NothingToClaim();
        if (emergencyClaimed[msg.sender]) revert AlreadyClaimed();
        emergencyClaimed[msg.sender] = true;

        euint64 bid = _bidOf[msg.sender];
        FHE.allowTransient(bid, address(cUSDC));
        cUSDC.confidentialTransfer(msg.sender, bid);
        emit EmergencyRefunded(msg.sender);
    }

    // ---------------------------------------------------------------------
    // Confidential vesting (extends the encrypted allocation)
    // ---------------------------------------------------------------------
    /// @notice Privately claim the vested part of your encrypted allocation.
    /// @dev Linear vesting after a cliff. `vested = allocation * elapsed / duration` computed in FHE;
    ///      claimable = max(vested - claimed, 0); claimed += claimable. Only the bidder can decrypt the result.
    ///      Requires a successful settlement and an auction claim first (failed auctions never vest).
    ///      Bound: allocation * vestingDuration must fit in uint64 (documented; demo units are small).
    function claimVested() external nonReentrant returns (euint64) {
        if (!settled || failed) revert NotSettled();
        if (!claimed[msg.sender]) revert NothingToClaim();
        if (fullyClaimed[msg.sender]) revert AlreadyClaimed();

        uint256 nowTs = block.timestamp;
        uint64 elapsed = nowTs > vestingStart ? uint64(nowTs - vestingStart) : 0;
        euint64 allocation = _allocationOf[msg.sender];
        euint64 zero = FHE.asEuint64(0);
        euint64 vested;

        if (elapsed < cliffDuration) {
            vested = zero;
        } else if (elapsed >= vestingDuration) {
            vested = allocation;
        } else {
            euint64 scaled = FHE.mul(allocation, FHE.asEuint64(elapsed));
            vested = FHE.div(scaled, vestingDuration);
        }

        euint64 claimedBefore = _claimedOf[msg.sender];
        ebool hasMore = FHE.ge(vested, claimedBefore);
        euint64 claimable = FHE.select(hasMore, FHE.sub(vested, claimedBefore), zero);

        _claimableOf[msg.sender] = claimable;
        _claimedOf[msg.sender] = FHE.add(claimedBefore, claimable);
        FHE.allowThis(_claimableOf[msg.sender]);
        FHE.allow(_claimableOf[msg.sender], msg.sender);
        FHE.allowThis(_claimedOf[msg.sender]);
        FHE.allow(_claimedOf[msg.sender], msg.sender);

        if (elapsed >= vestingDuration) fullyClaimed[msg.sender] = true;

        emit VestedClaimed(msg.sender);
        return claimable;
    }

    // ---------------------------------------------------------------------
    // Views (handles only — decryption via Zama SDK user-decrypt with ACL)
    // ---------------------------------------------------------------------
    function bidOf(address bidder) external view returns (euint64) {
        return _bidOf[bidder];
    }

    function refundOf(address bidder) external view returns (euint64) {
        return _refundOf[bidder];
    }

    function allocationOf(address bidder) external view returns (euint64) {
        return _allocationOf[bidder];
    }

    function quantityOf(address bidder) external view returns (euint64) {
        return _qtyOf[bidder];
    }

    function claimableOf(address bidder) external view returns (euint64) {
        return _claimableOf[bidder];
    }

    function claimedOf(address bidder) external view returns (euint64) {
        return _claimedOf[bidder];
    }

    function topSlots() external view returns (euint64, euint64, euint64) {
        return (_b1, _b2, _b3);
    }

    function leaderIndices() external view returns (euint64, euint64, euint64) {
        return (_l1, _l2, _l3);
    }

    function revealHandles() external view returns (bytes32[] memory) {
        return _revealHandles;
    }

    function phase() external view returns (uint8) {
        if (cancelled) return 5;
        if (settled && failed) return 4;
        if (settled) return 3;
        if (revealRequested) return 2;
        if (block.timestamp >= closeTime) return 1;
        return 0;
    }
}

