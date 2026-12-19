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
        uint64 walletCap = uint64(vm.envOr("WALLET_CAP", uint256(1000)));
        uint8 requiredTier = uint8(vm.envOr("REQUIRED_TIER", uint256(0)));
        uint64 vestingStart = uint64(vm.envOr("VESTING_START", uint256(closeTime)));
        uint64 cliffDuration = uint64(vm.envOr("CLIFF_DURATION", uint256(0)));
        uint64 vestingDuration = uint64(vm.envOr("VESTING_DURATION", uint256(365 days)));

        address[] memory allowlist = new address[](0);
        uint8[] memory tiers = new uint8[](0);

        vm.startBroadcast(pk);
        auction = new EnvelAuction(
            IERC7984Minimal(cUSDC),
            seller,
            reservePrice,
            closeTime,
            allowlist,
            tiers,
            requiredTier,
            walletCap,
            auditor,
            emergencyDelay,
            vestingStart,
            cliffDuration,
            vestingDuration
        );
        vm.stopBroadcast();

        console2.log("EnvelAuction deployed:", address(auction));
    }
}
