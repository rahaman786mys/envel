// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {euint64, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {EnvelAuction, IERC7984Minimal} from "../src/EnvelAuction.sol";
import {MockConfidentialToken} from "./mocks/MockConfidentialToken.sol";
import {AclProbe} from "./mocks/AclProbe.sol";

contract EnvelAuctionTest is TestFhevm {
    MockConfidentialToken token;
    AclProbe probe;
    EnvelAuction auction;
    Account sellerAcc;
    address seller;
    address auditor;
    Account alice;
    Account bob;
    Account carol;
    Account dave;
    Account eve;

    uint64 constant R = 500;
    uint64 constant CLOSE_DELAY = 3600;
    uint64 constant EMERGENCY_DELAY = 600;

    function setUp() public override {
        super.setUp();
        token = new MockConfidentialToken();
        probe = new AclProbe();
        sellerAcc = makeAccount("seller");
        seller = sellerAcc.addr;
        auditor = makeAccount("auditor").addr;
        alice = makeAccount("alice");
        bob = makeAccount("bob");
        carol = makeAccount("carol");
        dave = makeAccount("dave");
        eve = makeAccount("eve");
        auction = _deploy(0);
        _mintAll();
    }

    function _deploy(uint64 emergencyDelay) internal returns (EnvelAuction) {
        address[] memory allowlist = new address[](0);
        uint8[] memory tiers = new uint8[](0);
        return new EnvelAuction(
            IERC7984Minimal(address(token)),
            seller,
            R,
            uint64(block.timestamp) + CLOSE_DELAY,
            allowlist,
            tiers,
            0,
            1000,
            auditor,
            emergencyDelay == 0 ? EMERGENCY_DELAY : emergencyDelay,
            uint64(block.timestamp),
            0,
            600
        );
    }

    function _mintAll() internal {
        token.mint(alice.addr, 5000);
        token.mint(bob.addr, 5000);
        token.mint(carol.addr, 5000);
        token.mint(dave.addr, 5000);
        token.mint(eve.addr, 5000);
    }

    function _bid(Account memory who, uint64 amount) internal {
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(auction), who.addr);
        vm.prank(who.addr);
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(amount, address(token), who.addr);
        vm.prank(who.addr);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");
    }

    function _settleWithPublicProof(uint64 expectedClear) internal {
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        (,, euint64 b3) = auction.topSlots();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3);
        assertEq(clear, expectedClear, "public clear b3");
        auction.settle(abi.encode(clear), proof);
    }

    function test_fullLifecycle_fiveBids() public {
        _bid(alice, 1240);
        _bid(bob, 980);
        _bid(carol, 710);
        _bid(dave, 640);
        _bid(eve, 520);

        assertEq(auction.bidCount(), 5);
        (euint64 b1, euint64 b2, euint64 b3) = auction.topSlots();
        (euint64 l1, euint64 l2, euint64 l3) = auction.leaderIndices();
        assertEq(plaintextOf(b1), 1240);
        assertEq(plaintextOf(b2), 980);
        assertEq(plaintextOf(b3), 710);
        assertEq(plaintextOf(l1), 1);
        assertEq(plaintextOf(l2), 2);
        assertEq(plaintextOf(l3), 3);
        assertEq(auction.bidderAt(1), alice.addr);

        _settleWithPublicProof(710);
        assertEq(auction.clearingPrice(), 710);
        assertFalse(auction.failed());
        assertEq(plaintextOf(token.balanceHandle(seller)), 2130);
        assertEq(plaintextOf(token.balanceHandle(address(auction))), 4090 - 2130);

        // Alice (winner #1): pays 710, refund 530, alloc 1
        vm.prank(alice.addr);
        auction.claim();
        assertEq(decrypt(auction.refundOf(alice.addr), address(auction), alice.key), 530);
        assertEq(decrypt(auction.allocationOf(alice.addr), address(auction), alice.key), 1);
        assertEq(plaintextOf(token.balanceHandle(alice.addr)), 5000 - 1240 + 530);
        // seller privately sees Alice's allocation (delivery) but not her bid
        assertEq(decrypt(auction.allocationOf(alice.addr), address(auction), sellerAcc.key), 1);

        // Bob (winner #2): refund 270
        vm.prank(bob.addr);
        auction.claim();
        assertEq(decrypt(auction.refundOf(bob.addr), address(auction), bob.key), 270);
        assertEq(decrypt(auction.allocationOf(bob.addr), address(auction), bob.key), 1);

        // Carol (winner #3): zero refund, works
        vm.prank(carol.addr);
        auction.claim();
        assertEq(decrypt(auction.refundOf(carol.addr), address(auction), carol.key), 0);
        assertEq(decrypt(auction.allocationOf(carol.addr), address(auction), carol.key), 1);
        assertEq(plaintextOf(token.balanceHandle(carol.addr)), 5000 - 710);

        // Dave (loser): full refund + alloc 0
        vm.prank(dave.addr);
        auction.claim();
        assertEq(decrypt(auction.refundOf(dave.addr), address(auction), dave.key), 640);
        assertEq(decrypt(auction.allocationOf(dave.addr), address(auction), dave.key), 0);
        assertEq(plaintextOf(token.balanceHandle(dave.addr)), 5000);

        // Eve (loser): full refund
        vm.prank(eve.addr);
        auction.claim();
        assertEq(decrypt(auction.refundOf(eve.addr), address(auction), eve.key), 520);
        assertEq(decrypt(auction.allocationOf(eve.addr), address(auction), eve.key), 0);
        assertEq(plaintextOf(token.balanceHandle(eve.addr)), 5000);

        // Solvency: everything claimed, auction residual = 0
        assertEq(plaintextOf(token.balanceHandle(address(auction))), 0);
        // seller proceeds 3 * 710 = 2130
        assertEq(plaintextOf(token.balanceHandle(seller)), 2130);
    }

    function test_reserveBidsMaskedAndFailedAuctionRefunds() public {
        _bid(alice, 400);
        _bid(bob, 300);
        _bid(carol, 200);
        (,, euint64 b3) = auction.topSlots();
        assertEq(plaintextOf(b3), R - 1, "no bid below R enters top3");

        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3);
        assertEq(clear, R - 1);
        auction.settle(abi.encode(clear), proof);
        assertTrue(auction.failed());
        assertEq(auction.clearingPrice(), 0);

        vm.prank(alice.addr);
        auction.claim();
        assertEq(decrypt(auction.refundOf(alice.addr), address(auction), alice.key), 400);
        assertEq(decrypt(auction.allocationOf(alice.addr), address(auction), alice.key), 0);
        assertEq(plaintextOf(token.balanceHandle(alice.addr)), 5000);
    }

    function test_ties_firstComeWins() public {
        _bid(alice, 1000);
        _bid(bob, 1000);
        _bid(carol, 1000);
        _bid(dave, 1000);
        (euint64 b1, euint64 b2, euint64 b3) = auction.topSlots();
        (euint64 l1, euint64 l2, euint64 l3) = auction.leaderIndices();
        assertEq(plaintextOf(b1), 1000);
        assertEq(plaintextOf(b2), 1000);
        assertEq(plaintextOf(b3), 1000);
        assertEq(plaintextOf(l1), 1);
        assertEq(plaintextOf(l2), 2);
        assertEq(plaintextOf(l3), 3);
        assertEq(auction.bidderAt(4), dave.addr);
    }

    function test_cannotBidTwiceOrAsSeller() public {
        _bid(alice, 1000);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(900, address(token), alice.addr);
        vm.prank(alice.addr);
        vm.expectRevert();
        token.confidentialTransferAndCall(address(auction), enc, proof, "");

        token.mint(seller, 5000);
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(auction), seller);
        vm.prank(seller);
        vm.expectRevert();
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 encS, bytes memory proofS) = encryptUint64(900, address(token), seller);
        vm.prank(seller);
        vm.expectRevert();
        token.confidentialTransferAndCall(address(auction), encS, proofS, "");
    }

    function test_bidRequiresCommittedQuantity() public {
        (externalEuint64 enc, bytes memory proof) = encryptUint64(1000, address(token), alice.addr);
        vm.prank(alice.addr);
        vm.expectRevert(EnvelAuction.QuantityMissing.selector);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");
    }

    function test_walletCapAppliesInsideFhe() public {
        // fresh auction with a small cap
        address[] memory allowlist = new address[](0);
        uint8[] memory tiers = new uint8[](0);
        EnvelAuction capped = new EnvelAuction(
            IERC7984Minimal(address(token)),
            seller,
            R,
            uint64(block.timestamp) + CLOSE_DELAY,
            allowlist,
            tiers,
            0,
            4,
            auditor,
            EMERGENCY_DELAY,
            uint64(block.timestamp),
            0,
            600
        );
        // bidder commits quantity 10 but the cap is 4
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(10, address(capped), alice.addr);
        vm.prank(alice.addr);
        capped.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(1000, address(token), alice.addr);
        vm.prank(alice.addr);
        token.confidentialTransferAndCall(address(capped), enc, proof, "");

        // two more bids so the auction can succeed
        (externalEuint64 encQ2, bytes memory proofQ2) = encryptUint64(10, address(capped), bob.addr);
        vm.prank(bob.addr);
        capped.commitQuantity(encQ2, proofQ2);
        (externalEuint64 enc2, bytes memory proof2) = encryptUint64(900, address(token), bob.addr);
        vm.prank(bob.addr);
        token.confidentialTransferAndCall(address(capped), enc2, proof2, "");

        (externalEuint64 encQ3, bytes memory proofQ3) = encryptUint64(10, address(capped), carol.addr);
        vm.prank(carol.addr);
        capped.commitQuantity(encQ3, proofQ3);
        (externalEuint64 enc3, bytes memory proof3) = encryptUint64(800, address(token), carol.addr);
        vm.prank(carol.addr);
        token.confidentialTransferAndCall(address(capped), enc3, proof3, "");

        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        capped.requestReveal();
        (,, euint64 b3) = capped.topSlots();
        (uint64 clear, bytes memory p) = decryptPublicWithSignatures(b3);
        capped.settle(abi.encode(clear), p);

        vm.prank(alice.addr);
        capped.claim();
        // allocation = min(10, cap=4) = 4, readable by Alice and the seller (delivery), not by Bob
        assertEq(decrypt(capped.allocationOf(alice.addr), address(capped), alice.key), 4);
        assertEq(decrypt(capped.allocationOf(alice.addr), address(capped), sellerAcc.key), 4);
        assertFalse(probe.allowed(capped.allocationOf(alice.addr), bob.addr));
    }

    function test_unfundedBidRecordsActualZeroAndCannotWin() public {
        Account memory broke = makeAccount("broke");
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(auction), broke.addr);
        vm.prank(broke.addr);
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(10_000, address(token), broke.addr);
        vm.prank(broke.addr);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");
        assertEq(auction.bidCount(), 1);
        assertEq(plaintextOf(auction.bidOf(broke.addr)), 0);

        _bid(alice, 1000);
        _bid(bob, 900);
        _bid(carol, 800);
        (euint64 b1, euint64 b2, euint64 b3) = auction.topSlots();
        assertEq(plaintextOf(b1), 1000);
        assertEq(plaintextOf(b2), 900);
        assertEq(plaintextOf(b3), 800);
    }

    function test_emergencyRefundAfterDelay() public {
        _bid(alice, 1000);
        // too early
        vm.prank(alice.addr);
        vm.expectRevert();
        auction.emergencyRefund();
        vm.warp(block.timestamp + CLOSE_DELAY + EMERGENCY_DELAY + 1);
        vm.prank(alice.addr);
        auction.emergencyRefund();
        assertTrue(auction.cancelled());
        assertEq(plaintextOf(token.balanceHandle(alice.addr)), 5000);
        // settle now impossible
        vm.expectRevert();
        auction.requestReveal();
    }
}
