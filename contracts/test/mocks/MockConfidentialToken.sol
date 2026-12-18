// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint64, externalEuint64, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IMockConfidentialReceiver {
    function onConfidentialTransferReceived(address operator, address from, euint64 amount, bytes calldata data)
        external
        returns (ebool);
}

/// @title MockConfidentialToken — TEST ONLY
/// @notice Minimal ERC-7984-like confidential token used for local TestFhevm tests.
///         Not for production. Mirrors the deployed cUSDCMock semantics observed on BSC testnet 97:
///         - confidentialTransferAndCall moves min(balance, requested) and calls the receiver callback
///         - the callback returns an encrypted accept flag that the receiver must be allowed on
///         - rejected amounts are sent back to the sender
///         - handle-based confidentialTransfer(to, euint64) moves contract-held escrow
contract MockConfidentialToken is ZamaMultiChainConfig {
    mapping(address => euint64) private _balances;

    event ConfidentialTransfer(address indexed from, address indexed to, euint64 amount);

    function mint(address to, uint64 clearAmount) external {
        euint64 amount = FHE.asEuint64(clearAmount);
        euint64 newBal = FHE.add(_balances[to], amount);
        _balances[to] = newBal;
        FHE.allowThis(newBal);
        FHE.allow(newBal, to);
    }

    function balanceHandle(address account) external view returns (euint64) {
        return _balances[account];
    }

    /// @notice Direct external transfer with callback. Amount is clamped to available balance (actual received).
    function confidentialTransferAndCall(
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof,
        bytes calldata data
    ) external returns (euint64) {
        euint64 requested = FHE.fromExternal(encryptedAmount, inputProof);
        euint64 fromBal = _balances[msg.sender];

        ebool ok = FHE.ge(fromBal, requested);
        // clamp to available balance: min(requested, fromBal) mirrors the deployed cUSDCMock
        euint64 transferred = FHE.select(ok, requested, fromBal);

        euint64 newFrom = FHE.sub(fromBal, transferred);
        _balances[msg.sender] = newFrom;
        FHE.allowThis(newFrom);
        FHE.allow(newFrom, msg.sender);

        euint64 newTo = FHE.add(_balances[to], transferred);
        _balances[to] = newTo;
        FHE.allowThis(newTo);
        FHE.allow(newTo, to);

        FHE.allowThis(transferred);
        FHE.allow(transferred, msg.sender);
        FHE.allow(transferred, to);

        if (to.code.length > 0) {
            ebool accept =
                IMockConfidentialReceiver(to).onConfidentialTransferReceived(msg.sender, msg.sender, transferred, data);
            require(FHE.isAllowed(accept, to), "unauthorized use of encrypted amount");
            _settleCallback(to, transferred, accept);
        }
        emit ConfidentialTransfer(msg.sender, to, transferred);
        return transferred;
    }

    /// @dev Mirrors deployed cUSDCMock: rejected amounts go back to the sender.
    function _settleCallback(address to, euint64 transferred, ebool accept) internal {
        euint64 refund = FHE.select(accept, FHE.asEuint64(0), transferred);
        euint64 senderBal = FHE.add(_balances[msg.sender], refund);
        _balances[msg.sender] = senderBal;
        FHE.allowThis(senderBal);
        FHE.allow(senderBal, msg.sender);
        euint64 receiverBal = FHE.sub(_balances[to], refund);
        _balances[to] = receiverBal;
        FHE.allowThis(receiverBal);
        FHE.allow(receiverBal, to);
    }

    /// @notice Handle-based transfer from caller's own escrow (contract-held funds), e.g. auction → bidder/seller.
    function confidentialTransfer(address to, euint64 amount) external returns (euint64) {
        require(FHE.isSenderAllowed(amount), "handle not allowed to sender");
        euint64 fromBal = _balances[msg.sender];
        ebool ok = FHE.ge(fromBal, amount);
        euint64 transferred = FHE.select(ok, amount, FHE.asEuint64(0));

        euint64 newFrom = FHE.sub(fromBal, transferred);
        _balances[msg.sender] = newFrom;
        FHE.allowThis(newFrom);
        FHE.allow(newFrom, msg.sender);

        euint64 newTo = FHE.add(_balances[to], transferred);
        _balances[to] = newTo;
        FHE.allowThis(newTo);
        FHE.allow(newTo, to);

        FHE.allowThis(transferred);
        FHE.allow(transferred, msg.sender);
        FHE.allow(transferred, to);
        emit ConfidentialTransfer(msg.sender, to, transferred);
        return transferred;
    }
}
