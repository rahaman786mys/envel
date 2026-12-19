// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {euint64, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {EnvelAuction, IERC7984Minimal} from "../src/EnvelAuction.sol";
import {MockConfidentialToken} from "./mocks/MockConfidentialToken.sol";
import {AclProbe} from "./mocks/AclProbe.sol";

/// @notice Confidential vesting: encrypted allocation → encrypted vested/claimable → repeated claims.
contract EnvelVestingTest is TestFhevm {
    MockConfidentialToken token;
    AclProbe probe;
    EnvelAuction auction;
    Account sellerAcc;
    address seller;
    Account alice;
    Account bob;

    uint64 constant R = 500;
    uint64 constant CAP = 25;
    uint64 constant CLIFF = 60;
    uint64 constant DURATION = 600;
    uint64 vestingStart;

    function setUp() public override {
        super.setUp();
        token = new MockConfidentialToken();
        probe = new AclProbe();
        sellerAcc = makeAccount("seller");
        seller = sellerAcc.addr;
        alice = makeAccount("alice");
        bob = makeAccount("bob");
        vestingStart = uint64(block.timestamp);
        auction = new EnvelAuction(
            IERC7984Minimal(address(token)),
            seller,
            R,
            uint64(block.timestamp) + 30,
            new address[](0),
            new uint8[](0),
            0,
            CAP,
            address(0),
            600,
            vestingStart,
            CLIFF,
            DURATION
        );
        token.mint(alice.addr, 5000);
        token.mint(bob.addr, 5000);
        token.mint(makeAccount("carol").addr, 5000);
    }

    function _bid(Account memory who, uint64 amount) internal {
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(10, address(auction), who.addr);
        vm.prank(who.addr);
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(amount, address(token), who.addr);
        vm.prank(who.addr);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");
    }

    function _settle() internal {
        _bid(alice, 1000);
        _bid(bob, 900);
        _bid(makeAccount("carol"), 800);
        (euint64 b1, euint64 b2, euint64 b3) = auction.topSlots();
        assertEq(plaintextOf(b1), 1000, "b1");
        assertEq(plaintextOf(b2), 900, "b2");
        assertEq(plaintextOf(b3), 800, "b3");
        vm.warp(block.timestamp + 31);
        auction.requestReveal();
        (,, euint64 b3r) = auction.topSlots();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3r);
        assertEq(clear, 800, "public b3");
        auction.settle(abi.encode(clear), proof);
        assertTrue(auction.settled());
        assertFalse(auction.failed());
    }

    function test_vestingRequiresSettleAndClaim() public {
        _bid(alice, 1000);
        vm.prank(alice.addr);
        vm.expectRevert(EnvelAuction.NotSettled.selector);
        auction.claimVested();
    }

    function test_cliffThenLinearThenFull() public {
        _settle();
        vm.prank(alice.addr);
        auction.claim(); // allocation = min(10, 25) = 10

        // before cliff
        vm.warp(vestingStart + CLIFF - 1);
        vm.prank(alice.addr);
        euint64 c0 = auction.claimVested();
        assertEq(decrypt(c0, address(auction), alice.key), 0);

        // halfway through vesting: vested = 10 * elapsed / 600
        vm.warp(vestingStart + DURATION / 2);
        vm.prank(alice.addr);
        euint64 c1 = auction.claimVested();
        assertEq(decrypt(c1, address(auction), alice.key), 5);

        // second partial claim: another 5 at 75%
        vm.warp(vestingStart + (DURATION * 3) / 4);
        vm.prank(alice.addr);
        euint64 c2 = auction.claimVested();
        assertEq(decrypt(c2, address(auction), alice.key), 2);

        // after full vesting: remaining 3
        vm.warp(vestingStart + DURATION + 1);
        vm.prank(alice.addr);
        euint64 c3 = auction.claimVested();
        assertEq(decrypt(c3, address(auction), alice.key), 3);
        assertTrue(auction.fullyClaimed(alice.addr));

        // no more claims
        vm.prank(alice.addr);
        vm.expectRevert(EnvelAuction.AlreadyClaimed.selector);
        auction.claimVested();
    }

    function test_failedAuctionCannotVest() public {
        _bid(alice, 100);
        _bid(bob, 90);
        _bid(makeAccount("carol2"), 80);
        vm.warp(block.timestamp + 31);
        auction.requestReveal();
        (,, euint64 b3) = auction.topSlots();
        (uint64 clear, bytes memory proof) = decryptPublicWithSignatures(b3);
        auction.settle(abi.encode(clear), proof);
        assertTrue(auction.failed());
        vm.prank(alice.addr);
        auction.claim();
        vm.prank(alice.addr);
        vm.expectRevert(EnvelAuction.NotSettled.selector);
        auction.claimVested();
    }

    function test_claimableOnlyReadableByBidder() public {
        _settle();
        vm.prank(alice.addr);
        auction.claim();
        vm.warp(vestingStart + DURATION / 2);
        vm.prank(alice.addr);
        auction.claimVested();

        euint64 claimable = auction.claimableOf(alice.addr);
        assertEq(decrypt(claimable, address(auction), alice.key), 5);

        assertTrue(probe.allowed(claimable, alice.addr));
        assertFalse(probe.allowed(claimable, bob.addr));
        assertFalse(probe.allowed(claimable, seller));
    }
}
