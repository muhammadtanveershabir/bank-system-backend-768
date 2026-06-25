const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { verifyToken, requireRole } = require('../middleware/auth');

// Search account by number or name (accessible by both customer and employee)
router.get('/search', verifyToken, async (req, res) => {
  try {
    const { q, type } = req.query; // q is search string, type is 'number' or 'name'
    if (!q) {
      return res.status(400).json({ message: 'Search query is required.' });
    }

    if (type === 'number') {
      // If customer, they can only search their own account (unless employee)
      if (req.user.role === 'customer' && req.user.account_number !== q) {
        return res.status(403).json({ message: 'Access denied: You can only search your own account.' });
      }
      const user = await User.findOne({ account_number: q }).select('-password');
      if (!user) return res.status(404).json({ message: 'Account not found.' });
      return res.json([user]);
    } else {
      // Search by name
      if (req.user.role === 'customer') {
        return res.status(403).json({ message: 'Access denied: Name search is restricted to employees.' });
      }
      const users = await User.find({ name: { $regex: q, $options: 'i' } }).select('-password');
      return res.json(users);
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// View all accounts (restricted to employees)
router.get('/', verifyToken, requireRole('employee'), async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Modify account (restricted to employees or the account owner customer)
router.put('/:accountNumber', verifyToken, async (req, res) => {
  try {
    const { accountNumber } = req.params;
    const { name, dob, age, address, phone } = req.body;

    if (req.user.role === 'customer' && req.user.account_number !== accountNumber) {
      return res.status(403).json({ message: 'Access denied: You can only modify your own account.' });
    }

    const user = await User.findOne({ account_number: accountNumber });
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (name) user.name = name;
    if (dob) user.dob = dob;
    if (age) user.age = parseInt(age);
    if (address) user.address = address;
    if (phone) user.phone = phone;

    await user.save();
    res.json({ message: 'Account updated successfully.', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
