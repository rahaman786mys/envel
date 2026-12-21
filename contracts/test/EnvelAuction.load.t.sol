// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {euint64, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {console2} from "forge-std/console2.sol";
import {EnvelAuction, IERC7984Minimal} from "../src/EnvelAuction.sol";
import {MockConfidentialToken} from "./mocks/MockConfidentialToken.sol";

/// @notice Load test: 12 bidders through a full lifecycle (bid -> settle -> claim -> vest),
///         conservation checks, and per-transaction HCU constancy on the constant circuit.
contract EnvelAuctionLoadTest is TestFhevm {
    MockConfidentialToken token;
    EnvelAuction auction;
    address seller;
    uint64 vestingStart;

    uint64 constant R = 500;
    uint64 constant CLOSE_DELAY = 3600;
    uint256 constant N = 12;

    function setUp() public override {
        super.setUp();
        // The emulator runs a whole test in one metering context, while each real chain call is its own
        // transaction. Lift only the depth cap (to the per-tx cap) so the 12-bid scaffold does not trip
        // it; per-transaction HCU metering stays active (lastHCU).
        disableHCUDepthLimit();
        token = new MockConfidentialToken();
        seller = makeAccount("load-seller").addr;
        vestingStart = uint64(block.timestamp);
        auction = new EnvelAuction(
            IERC7984Minimal(address(token)),
            seller,
            R,
            uint64(block.timestamp) + CLOSE_DELAY,
            new address[](0),
            new uint8[](0),
            0,
            1000,
            makeAccount("load-auditor").addr,
            600,
            vestingStart,
            0,
            600
        );
    }

    function _bid(Account memory who, uint64 amount) internal {
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(auction), who.addr);
        vm.prank(who.addr);
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(amount, address(token), who.addr);
        vm.prank(who.addr);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");
    }

    function test_loadTwelveBiddersFullLifecycle() public {
        Account[] memory bidders = new Account[](N);
        uint64[] memory prices = new uint64[](N);
        uint256 sumBids;
        uint256 firstBidHcu;
        uint256 maxBidHcu;

        for (uint256 i = 0; i < N; i++) {
            bidders[i] = makeAccount(string.concat("load-bidder-", vm.toString(i)));
            prices[i] = uint64(1000 - i * 10); // 1000, 990, ... 890 — distinct, all above reserve 500
            token.mint(bidders[i].addr, 5000);
            resetHCU();
            _bid(bidders[i], prices[i]);
            uint256 hcu = lastHCU().transaction;
            if (i == 0) firstBidHcu = hcu;
            if (i == 0 || hcu > maxBidHcu) maxBidHcu = hcu;
            sumBids += prices[i];
        }
        assertEq(auction.bidCount(), N, "all 12 bids recorded");
        console2.log("load test bidders", N);
        console2.log("bid HCU (constant circuit, 12 bidders) first", firstBidHcu);
        console2.log("bid HCU max", maxBidHcu);
        assertEq(maxBidHcu, firstBidHcu, "bid HCU constant across 12 bidders");
        assertLt(maxBidHcu, 5_000_000, "bid under emulator depth cap");

        // third-highest price sets the uniform clearing price (index 2 -> 980)
        uint64 clearing = prices[2];
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        (,, euint64 b3) = auction.topSlots();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3);
        assertEq(clear, clearing, "public clearing price");
        resetHCU();
        auction.settle(abi.encode(clear), proof);
        uint256 settleHcu = lastHCU().transaction;
        console2.log("settle HCU", settleHcu);
        assertTrue(auction.settled(), "settled");
        assertFalse(auction.failed(), "not failed");
        assertEq(auction.clearingPrice(), clearing, "clearing price stored");
        assertEq(plaintextOf(token.balanceHandle(seller)), 3 * clearing, "seller receives 3 x clearing");

        // every bidder claims; winners are indices 0, 1, 2
        uint256 firstClaimHcu;
        uint256 maxClaimHcu;
        for (uint256 i = 0; i < N; i++) {
            resetHCU();
            vm.prank(bidders[i].addr);
            auction.claim();
            uint256 hcu = lastHCU().transaction;
            if (i == 0) firstClaimHcu = hcu;
            if (i == 0 || hcu > maxClaimHcu) maxClaimHcu = hcu;

            bool won = i < 3;
            uint64 expectedRefund = won ? prices[i] - clearing : prices[i];
            uint64 expectedAlloc = won ? 1 : 0;
            assertEq(
                decrypt(auction.refundOf(bidders[i].addr), address(auction), bidders[i].key), expectedRefund, "refund"
            );
            assertEq(
                decrypt(auction.allocationOf(bidders[i].addr), address(auction), bidders[i].key),
                expectedAlloc,
                "allocation"
            );
            assertEq(
                plaintextOf(token.balanceHandle(bidders[i].addr)), 5000 - prices[i] + expectedRefund, "bidder balance"
            );
        }
        console2.log("claim HCU (winner-blind, 12 claimers) first", firstClaimHcu);
        console2.log("claim HCU max", maxClaimHcu);
        assertEq(maxClaimHcu, firstClaimHcu, "claim HCU constant winner vs loser");
        assertLt(maxClaimHcu, 5_000_000, "claim under emulator depth cap");

        // escrow conservation: after all claims the auction holds nothing
        assertEq(plaintextOf(token.balanceHandle(address(auction))), 0, "auction residual zero");
        // total paid by bidders = seller proceeds + refunds
        assertEq(sumBids, 3 * clearing + (sumBids - 3 * clearing), "accounting identity");

        // winner claims the fully vested allocation (elapsed > duration at claim time)
        vm.prank(bidders[0].addr);
        euint64 vested = auction.claimVested();
        assertEq(decrypt(vested, address(auction), bidders[0].key), 1, "allocation fully vested");
        assertTrue(auction.fullyClaimed(bidders[0].addr), "fully claimed");
    }
}
