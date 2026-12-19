// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Test} from "forge-std/Test.sol";
import {EnvelAuction, IERC7984Minimal} from "../src/EnvelAuction.sol";

interface ITokenLike {
    function confidentialTransferAndCall(
        address to,
        bytes32 encryptedAmount,
        bytes calldata inputProof,
        bytes calldata data
    ) external returns (bytes32);
}

/// @notice Local fork debug helper (not part of the product test suite).
/// Run: BSC_RPC=... forge test --match-contract ForkDebug -vvvv
contract ForkDebug is Test {
    address constant CUSDC = 0xbD875FBC6048461f703691793049Da082CeF9e78;
    address constant USER = 0xF6D01cE0Cd8F5F49bF2F362EF1cA9bc9cA87CbFC;

    function test_replayTransferAndCall() public {
        string memory rpc = vm.envOr("BSC_RPC", string(""));
        if (bytes(rpc).length == 0) {
            vm.skip(true);
            return;
        }
        vm.createSelectFork(rpc);
        EnvelAuction auction = new EnvelAuction(
            IERC7984Minimal(CUSDC),
            0x000000000000000000000000000000000000bEEF,
            5_000_000,
            uint64(block.timestamp + 7200),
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
        bytes32 handle = 0x1a905d29292f7d03dddc9c53c851aff94584a5cca40000000000000000610500;
        bytes memory proof =
            hex"01031a905d29292f7d03dddc9c53c851aff94584a5cca40000000000000000610500dfbdbf9a87f3bd2106da7c84859e91f3078f9a31eacc15aa7b67f4721b7e96eb1202c33aa38ce14026f0374af0a2593ea2dc012a031834d49b7bf84f7b5a7db41b7c94e6a42f7fefb75931ac32b619e3937de5758a25f1c3f61f340602a50f69fe60d11159d95ce204429e1ab690d861c9841dc6a04fce9100beb57fe5c7e6fbe41c58b1ae6a0970b91142bc76b348ea48e0b7c040f89f2d83fcbc8c3e40dbec94db13daf0aae572295a786fa857cddf97bd81bd19f18fca3c85e4d75bf3bb30c5871c00";
        vm.prank(USER);
        ITokenLike(CUSDC).confidentialTransferAndCall(address(auction), handle, proof, "");
    }
}
