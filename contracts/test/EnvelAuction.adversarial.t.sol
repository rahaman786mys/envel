// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {euint64, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {console2} from "forge-std/console2.sol";
import {EnvelAuction, IERC7984Minimal} from "../src/EnvelAuction.sol";
import {MockConfidentialToken} from "./mocks/MockConfidentialToken.sol";
import {AclProbe} from "./mocks/AclProbe.sol";

contract EnvelAuctionAdversarialTest is TestFhevm {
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
        auction = _deploy(0, new address[](0));
        _mint(alice.addr, 5000);
        _mint(bob.addr, 5000);
        _mint(carol.addr, 5000);
        _mint(dave.addr, 5000);
    }

    function _deploy(uint64 emergencyDelay, address[] memory allowlist) internal returns (EnvelAuction) {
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

    function _mint(address to, uint64 amount) internal {
        token.mint(to, amount);
    }

    function _bid(Account memory who, uint64 amount) internal {
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(auction), who.addr);
        vm.prank(who.addr);
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(amount, address(token), who.addr);
        vm.prank(who.addr);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");
    }

    function _closeRevealAndSettle() internal returns (uint64 clear) {
        _bid(alice, 1240);
        _bid(bob, 980);
        _bid(carol, 710);
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        (,, euint64 b3) = auction.topSlots();
        bytes memory proof;
        (clear, proof) = decryptPublicWithSignatures(b3);
        auction.settle(abi.encode(clear), proof);
    }

    // ------------------------------------------------------------------
    // State machine / settle / claim guards
    // ------------------------------------------------------------------
    function test_settleBeforeRevealReverts() public {
        vm.expectRevert(EnvelAuction.NotRevealed.selector);
        auction.settle(abi.encode(uint64(710)), hex"00");
    }

    function test_requestRevealBeforeCloseReverts() public {
        vm.expectRevert(EnvelAuction.NotClosed.selector);
        auction.requestReveal();
    }

    function test_settleBadProofReverts() public {
        _bid(alice, 1240);
        _bid(bob, 980);
        _bid(carol, 710);
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        vm.expectRevert();
        auction.settle(abi.encode(uint64(710)), hex"deadbeef");
        assertFalse(auction.settled());
    }

    function test_settleReplayReverts() public {
        _closeRevealAndSettle();
        assertTrue(auction.settled());
        (,, euint64 b3) = auction.topSlots();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3);
        vm.expectRevert(EnvelAuction.AlreadySettled.selector);
        auction.settle(abi.encode(clear), proof);
    }

    function test_settleTamperedClearValueReverts() public {
        _bid(alice, 1240);
        _bid(bob, 980);
        _bid(carol, 710);
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        (,, euint64 b3) = auction.topSlots();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3);
        vm.expectRevert();
        auction.settle(abi.encode(clear + 1), proof);
        assertFalse(auction.settled());
    }

    function test_requestRevealTwiceReverts() public {
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        vm.expectRevert(EnvelAuction.AlreadyRevealed.selector);
        auction.requestReveal();
    }

    function test_claimBeforeSettleReverts() public {
        _bid(alice, 1240);
        vm.prank(alice.addr);
        vm.expectRevert(EnvelAuction.NotSettled.selector);
        auction.claim();
    }

    function test_doubleClaimReverts() public {
        _closeRevealAndSettle();
        vm.prank(alice.addr);
        auction.claim();
        vm.prank(alice.addr);
        vm.expectRevert(EnvelAuction.AlreadyClaimed.selector);
        auction.claim();
    }

    function test_nonBidderCannotClaim() public {
        _closeRevealAndSettle();
        vm.prank(dave.addr);
        vm.expectRevert(EnvelAuction.NothingToClaim.selector);
        auction.claim();
    }

    // ------------------------------------------------------------------
    // Allowlist
    // ------------------------------------------------------------------
    function test_allowlistRestrictsBids() public {
        address[] memory allow = new address[](1);
        allow[0] = alice.addr;
        EnvelAuction restrictedAuction = _deploy(0, allow);

        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(restrictedAuction), alice.addr);
        vm.prank(alice.addr);
        restrictedAuction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(1000, address(token), alice.addr);
        vm.prank(alice.addr);
        token.confidentialTransferAndCall(address(restrictedAuction), enc, proof, "");
        assertEq(restrictedAuction.bidCount(), 1);

        (externalEuint64 encQB, bytes memory proofQB) = encryptUint64(1, address(restrictedAuction), bob.addr);
        vm.prank(bob.addr);
        vm.expectRevert();
        restrictedAuction.commitQuantity(encQB, proofQB);
        assertEq(restrictedAuction.bidCount(), 1);
    }

    function test_constructorRejectsAuditorAsSellerOrBidder() public {
        address[] memory allow = new address[](1);
        allow[0] = alice.addr;
        uint8[] memory tiers = new uint8[](0);
        vm.expectRevert(EnvelAuction.BadParams.selector);
        new EnvelAuction(
            IERC7984Minimal(address(token)),
            seller,
            R,
            uint64(block.timestamp) + CLOSE_DELAY,
            allow,
            tiers,
            0,
            1000,
            seller,
            EMERGENCY_DELAY,
            uint64(block.timestamp),
            0,
            600
        );
        vm.expectRevert(EnvelAuction.BadParams.selector);
        new EnvelAuction(
            IERC7984Minimal(address(token)),
            seller,
            R,
            uint64(block.timestamp) + CLOSE_DELAY,
            allow,
            tiers,
            0,
            1000,
            alice.addr,
            EMERGENCY_DELAY,
            uint64(block.timestamp),
            0,
            600
        );
    }

    // ------------------------------------------------------------------
    // ACL: bidder / seller / auditor / outsider boundaries
    // ------------------------------------------------------------------
    function test_aclSellerSeesAllocationNotBid() public {
        _closeRevealAndSettle();
        vm.prank(alice.addr);
        auction.claim();

        // seller is allowed on allocation (delivery) ...
        assertEq(decrypt(auction.allocationOf(alice.addr), address(auction), sellerAcc.key), 1);
        assertTrue(probe.allowed(auction.allocationOf(alice.addr), seller));

        // ... but NOT on Alice's bid amount
        assertFalse(probe.allowed(auction.bidOf(alice.addr), seller));
        assertFalse(probe.allowed(auction.refundOf(alice.addr), seller));
    }

    function test_aclBidderCannotDecryptOthersBidOrRefund() public {
        _closeRevealAndSettle();
        vm.prank(alice.addr);
        auction.claim();

        // Bob cannot decrypt Alice's bid / refund / allocation (no ACL grant)
        assertFalse(probe.allowed(auction.bidOf(alice.addr), bob.addr));
        assertFalse(probe.allowed(auction.refundOf(alice.addr), bob.addr));
        assertFalse(probe.allowed(auction.allocationOf(alice.addr), bob.addr));

        // Alice is allowed on her own handles only
        assertTrue(probe.allowed(auction.refundOf(alice.addr), alice.addr));
        assertTrue(probe.allowed(auction.allocationOf(alice.addr), alice.addr));
        assertFalse(probe.allowed(auction.bidOf(bob.addr), alice.addr));
    }

    function test_aclAuditorCanDecryptBidsRefundAllocation() public {
        Account memory auditorAcc = makeAccount("auditor");
        assertEq(auditorAcc.addr, auditor);
        _closeRevealAndSettle();
        vm.prank(alice.addr);
        auction.claim();

        assertEq(decrypt(auction.bidOf(alice.addr), address(auction), auditorAcc.key), 1240);
        assertEq(decrypt(auction.refundOf(alice.addr), address(auction), auditorAcc.key), 530);
        assertEq(decrypt(auction.allocationOf(alice.addr), address(auction), auditorAcc.key), 1);
    }

    function test_aclBidderCanDecryptOwnBidBeforeClose() public {
        _bid(alice, 1240);
        assertEq(decrypt(auction.bidOf(alice.addr), address(auction), alice.key), 1240);
        assertTrue(probe.allowed(auction.bidOf(alice.addr), alice.addr));
        assertFalse(probe.allowed(auction.bidOf(alice.addr), bob.addr));
        assertFalse(probe.allowed(auction.bidOf(alice.addr), seller));
    }

    // ------------------------------------------------------------------
    // Public reveal is only b3; leaders/slots stay non-public
    // ------------------------------------------------------------------
    function test_onlyB3BecomesPubliclyDecryptable() public {
        _bid(alice, 1240);
        _bid(bob, 980);
        _bid(carol, 710);
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();

        (euint64 b1, euint64 b2, euint64 b3) = auction.topSlots();
        uint64 clearB3 = decryptPublic(b3);
        assertEq(clearB3, 710);

        // Public flags via ACL probe: ONLY b3 is publicly decryptable
        assertTrue(probe.publiclyDecryptable(b3));
        assertFalse(probe.publiclyDecryptable(b1));
        assertFalse(probe.publiclyDecryptable(b2));

        (euint64 l1, euint64 l2, euint64 l3) = auction.leaderIndices();
        assertFalse(probe.publiclyDecryptable(l1));
        assertFalse(probe.publiclyDecryptable(l2));
        assertFalse(probe.publiclyDecryptable(l3));

        // Slots are allowThis-only: no bidder, seller, or auditor ACL on top-3 / leaders
        assertTrue(probe.allowed(b1, address(auction)));
        assertFalse(probe.allowed(b1, alice.addr));
        assertFalse(probe.allowed(b1, seller));
        assertFalse(probe.allowed(b1, auditor));
        assertFalse(probe.allowed(l1, alice.addr));
        assertFalse(probe.allowed(l1, seller));
        assertFalse(probe.allowed(l1, auditor));
    }

    // ------------------------------------------------------------------
    // HCU metering snapshot (test environment; verify on BSC testnet day 1)
    // ------------------------------------------------------------------
    function test_hcuSnapshotBidAndClaim() public {
        resetHCU();
        _bid(alice, 1240);
        uint256 bidTx = lastHCU().transaction;
        uint256 bidMax = lastHCU().maxHandle;
        console2.log("bid tx HCU (emulated):", bidTx);
        console2.log("bid maxHandle HCU:", bidMax);
        assertGt(bidTx, 0);
        assertLt(bidTx, 5_000_000);

        _bid(bob, 980);
        _bid(carol, 710);
        vm.warp(block.timestamp + CLOSE_DELAY + 1);
        auction.requestReveal();
        (,, euint64 b3) = auction.topSlots();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3);
        auction.settle(abi.encode(clear), proof);

        resetHCU();
        vm.prank(alice.addr);
        auction.claim();
        uint256 claimTx = lastHCU().transaction;
        uint256 claimMax = lastHCU().maxHandle;
        console2.log("claim tx HCU (emulated):", claimTx);
        console2.log("claim maxHandle HCU:", claimMax);
        assertGt(bidTx, 1_000_000);
        assertLt(bidTx, 5_000_000);
        assertLt(claimTx, 5_000_000);
    }
}
