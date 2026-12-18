// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console2} from "forge-std/Script.sol";
import {EnvelAuction, IERC7984Minimal} from "../src/EnvelAuction.sol";

/// @notice Deploy a single EnvelAuction with env-provided parameters.
/// Env: DEPLOYER_PRIVATE_KEY, CUSDC, SELLER, RESERVE_PRICE, CLOSE_TIME, AUDITOR, EMERGENCY_DELAY
contract Deploy is Script {
    function run() external returns (EnvelAuction auction) {
        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address cUSDC = vm.envAddress("CUSDC");
        address seller = vm.envAddress("SELLER");
        uint64 reservePrice = uint64(vm.envUint("RESERVE_PRICE"));
        uint64 closeTime = uint64(vm.envUint("CLOSE_TIME"));
        address auditor = vm.envAddress("AUDITOR");
        uint64 emergencyDelay = uint64(vm.envUint("EMERGENCY_DELAY"));

        address[] memory allowlist = new address[](0);

        vm.startBroadcast(pk);
        auction = new EnvelAuction(
            IERC7984Minimal(cUSDC), seller, reservePrice, closeTime, allowlist, auditor, emergencyDelay
        );
        vm.stopBroadcast();

        console2.log("EnvelAuction deployed:", address(auction));
    }
}
