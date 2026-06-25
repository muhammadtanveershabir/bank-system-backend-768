const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { verifyToken } = require('../middleware/auth');

// Deposit (Customers can deposit into their own account)
router.post('/deposit', verifyToken, async (req, res) => {
  try {
    const { account_number, amount } = req.body;
    const parsedAmount = parseFloat(amount);

    if (req.user.role === 'customer' && req.user.account_number !== account_number) {
      return res.status(403).json({ message: 'Access denied: Cannot deposit into another account.' });
    }

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ message: 'Invalid deposit amount.' });
    }

    const user = await User.findOne({ account_number });
    if (!user) return res.status(404).json({ message: 'Account not found.' });

    user.balance += parsedAmount;
    user.last_transaction = new Date();
    await user.save();

    const trans = new Transaction({
      account_number,
      type: 'Deposit',
      amount: parsedAmount,
      details: `Deposit: +Rs ${parsedAmount} to ${account_number}`
    });
    await trans.save();

    res.json({ message: 'Deposit successful.', balance: user.balance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Withdraw (Customers can withdraw from their own account)
router.post('/withdraw', verifyToken, async (req, res) => {
  try {
    const { account_number, amount } = req.body;
    const parsedAmount = parseFloat(amount);

    if (req.user.role === 'customer' && req.user.account_number !== account_number) {
      return res.status(403).json({ message: 'Access denied: Cannot withdraw from another account.' });
    }

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ message: 'Invalid withdrawal amount.' });
    }

    const user = await User.findOne({ account_number });
    if (!user) return res.status(404).json({ message: 'Account not found.' });

    if (user.balance < parsedAmount) {
      return res.status(400).json({ message: 'Insufficient balance.' });
    }

    user.balance -= parsedAmount;
    user.last_transaction = new Date();
    await user.save();

    const trans = new Transaction({
      account_number,
      type: 'Withdrawal',
      amount: parsedAmount,
      details: `Withdrawal: -Rs ${parsedAmount} from ${account_number}`
    });
    await trans.save();

    res.json({ message: 'Withdrawal successful.', balance: user.balance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Transfer (Customers can transfer from their own account to another)
router.post('/transfer', verifyToken, async (req, res) => {
  try {
    const { from_account, to_account, amount } = req.body;
    const parsedAmount = parseFloat(amount);

    if (req.user.role === 'customer' && req.user.account_number !== from_account) {
      return res.status(403).json({ message: 'Access denied: Cannot transfer from another account.' });
    }

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ message: 'Invalid transfer amount.' });
    }

    if (from_account === to_account) {
      return res.status(400).json({ message: 'Cannot transfer to the same account.' });
    }

    const sender = await User.findOne({ account_number: from_account });
    const recipient = await User.findOne({ account_number: to_account });

    if (!sender) return res.status(404).json({ message: 'Sender account not found.' });
    if (!recipient) return res.status(404).json({ message: 'Recipient account not found.' });

    if (sender.balance < parsedAmount) {
      return res.status(400).json({ message: 'Insufficient balance.' });
    }

    // Deduct and add
    sender.balance -= parsedAmount;
    sender.last_transaction = new Date();
    await sender.save();

    recipient.balance += parsedAmount;
    recipient.last_transaction = new Date();
    await recipient.save();

    // Log for sender
    const transOut = new Transaction({
      account_number: from_account,
      type: 'Transfer Out',
      amount: parsedAmount,
      details: `Transfer Out: Rs ${parsedAmount} to ${to_account}`
    });
    await transOut.save();

    // Log for recipient
    const transIn = new Transaction({
      account_number: to_account,
      type: 'Transfer In',
      amount: parsedAmount,
      details: `Transfer In: Rs ${parsedAmount} from ${from_account}`
    });
    await transIn.save();

    res.json({ message: 'Transfer successful.', balance: sender.balance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// View history (last 10 transactions)
router.get('/history/:accountNumber', verifyToken, async (req, res) => {
  try {
    const { accountNumber } = req.params;

    if (req.user.role === 'customer' && req.user.account_number !== accountNumber) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const transactions = await Transaction.find({ account_number: accountNumber })
      .sort({ date: -1 })
      .limit(10);

    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
