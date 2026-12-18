// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @notice TEST-ONLY ACL probe (uses FHE.isAllowed / FHE.isPubliclyDecryptable views).
contract AclProbe is ZamaMultiChainConfig {
    function allowed(euint64 value, address account) external view returns (bool) {
        return FHE.isAllowed(value, account);
    }

    function publiclyDecryptable(euint64 value) external view returns (bool) {
        return FHE.isPubliclyDecryptable(value);
    }
}
