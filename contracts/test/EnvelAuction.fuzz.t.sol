// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {euint64, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {EnvelAuction, IERC7984Minimal} from "../src/EnvelAuction.sol";
import {MockConfidentialToken} from "./mocks/MockConfidentialToken.sol";

/// @notice Differential fuzz: the encrypted top-3 must equal the plaintext top-3 of the accepted bids,
///         and the leader indices must point at the right bidders. Also covers uint64 edges.
contract EnvelAuctionFuzzTest is TestFhevm {
    MockConfidentialToken token;
    EnvelAuction auction;
    address seller;
    uint64 constant R = 500;
    uint64 constant MINT = 10_000_000;

    function setUp() public override {
        super.setUp();
        token = new MockConfidentialToken();
        seller = makeAccount("seller").addr;
        auction = new EnvelAuction(
            IERC7984Minimal(address(token)),
            seller,
            R,
            uint64(block.timestamp) + 3600,
            new address[](0),
            new uint8[](0),
            0,
            1000,
            address(0),
            600,
            uint64(block.timestamp),
            0,
            600
        );
    }

    function _bid(Account memory who, uint64 amount) internal returns (uint64 received) {
        token.mint(who.addr, MINT);
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(auction), who.addr);
        vm.prank(who.addr);
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(amount, address(token), who.addr);
        vm.prank(who.addr);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");
        received = amount < MINT ? amount : MINT;
    }

    function _sortDesc(uint64[] memory xs) internal pure returns (uint64[] memory) {
        for (uint256 i = 0; i < xs.length; i++) {
            for (uint256 j = i + 1; j < xs.length; j++) {
                if (xs[j] > xs[i]) {
                    uint64 t = xs[i];
                    xs[i] = xs[j];
                    xs[j] = t;
                }
            }
        }
        return xs;
    }

    function testFuzz_differentialTop3(uint64[8] memory amts) public {
        uint64[] memory accepted = new uint64[](0);
        uint64 floor = R - 1;
        for (uint256 i = 0; i < 8; i++) {
            Account memory a = makeAccount(string(abi.encodePacked("actor-", vm.toString(i))));
            uint64 received = _bid(a, amts[i]);
            accepted = _append(accepted, received);

            // slots start at the reserve floor and only strictly greater bids enter
            uint64[] memory refs = new uint64[](accepted.length + 3);
            refs[0] = floor;
            refs[1] = floor;
            refs[2] = floor;
            for (uint256 j = 0; j < accepted.length; j++) {
                refs[3 + j] = accepted[j] > floor ? accepted[j] : floor;
            }
            uint64[] memory sorted = _sortDesc(refs);
            (euint64 b1, euint64 b2, euint64 b3) = auction.topSlots();
            assertEq(plaintextOf(b1), sorted[0], "b1");
            assertEq(plaintextOf(b2), sorted[1], "b2");
            assertEq(plaintextOf(b3), sorted[2], "b3");

            // leader consistency
            (euint64 l1, euint64 l2, euint64 l3) = auction.leaderIndices();
            if (sorted[0] > floor) {
                uint64 top = plaintextOf(l1);
                assertTrue(top >= 1 && top <= auction.bidCount(), "l1 range");
                assertEq(plaintextOf(auction.bidOf(auction.bidderAt(top))), sorted[0], "l1 owner has b1");
            }
            if (sorted[1] > floor) {
                uint64 second = plaintextOf(l2);
                assertTrue(second >= 1 && second <= auction.bidCount(), "l2 range");
                assertEq(plaintextOf(auction.bidOf(auction.bidderAt(second))), sorted[1], "l2 owner has b2");
            }
            if (sorted[2] > floor) {
                uint64 third = plaintextOf(l3);
                assertTrue(third >= 1 && third <= auction.bidCount(), "l3 range");
                assertEq(plaintextOf(auction.bidOf(auction.bidderAt(third))), sorted[2], "l3 owner has b3");
            }
        }
    }

    function test_maxUint64Bid() public {
        Account memory whale = makeAccount("whale");
        token.mint(whale.addr, type(uint64).max);
        (externalEuint64 encQ, bytes memory proofQ) = encryptUint64(1, address(auction), whale.addr);
        vm.prank(whale.addr);
        auction.commitQuantity(encQ, proofQ);
        (externalEuint64 enc, bytes memory proof) = encryptUint64(type(uint64).max, address(token), whale.addr);
        vm.prank(whale.addr);
        token.confidentialTransferAndCall(address(auction), enc, proof, "");

        (euint64 b1,,) = auction.topSlots();
        assertEq(plaintextOf(b1), type(uint64).max);

        // only one bid => b3 = R-1 => failed auction; full refund of the max bid must work
        vm.warp(block.timestamp + 3600 + 1);
        auction.requestReveal();
        (,, euint64 b3) = auction.topSlots();
        (uint64 clear, bytes memory p) = decryptPublicWithSignatures(b3);
        auction.settle(abi.encode(clear), p);
        assertTrue(auction.failed());
        vm.prank(whale.addr);
        auction.claim();
        assertEq(decrypt(auction.refundOf(whale.addr), address(auction), whale.key), type(uint64).max);
    }

    function test_exactReserveBidEnters() public {
        Account memory a = makeAccount("at-reserve");
        _bid(a, R);
        (euint64 b1,,) = auction.topSlots();
        assertEq(plaintextOf(b1), R);
    }

    function test_justBelowReserveNeverEnters() public {
        Account memory a = makeAccount("below");
        _bid(a, R - 1);
        (euint64 b1, euint64 b2, euint64 b3) = auction.topSlots();
        assertEq(plaintextOf(b1), R - 1);
        assertEq(plaintextOf(b2), R - 1);
        assertEq(plaintextOf(b3), R - 1);
    }

    function _append(uint64[] memory xs, uint64 v) internal pure returns (uint64[] memory out) {
        out = new uint64[](xs.length + 1);
        for (uint256 i = 0; i < xs.length; i++) {
            out[i] = xs[i];
        }
        out[xs.length] = v;
    }

    function _copy(uint64[] memory xs) internal pure returns (uint64[] memory out) {
        out = new uint64[](xs.length);
        for (uint256 i = 0; i < xs.length; i++) {
            out[i] = xs[i];
        }
    }
}
