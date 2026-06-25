const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtsecretforbanksystem123';

// Helper to generate token
const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '2h' });
};

// Customer Signup
router.post('/signup', async (req, res) => {
  try {
    const { account_number, name, dob, age, address, phone, balance, acc_type, password } = req.body;

    // Check if account_number exists
    const existingUser = await User.findOne({ account_number });
    if (existingUser) {
      return res.status(400).json({ message: 'Account number already exists.' });
    }

    const user = new User({
      account_number,
      name,
      dob,
      age: parseInt(age),
      address,
      phone,
      balance: parseFloat(balance || 0),
      acc_type,
      password
    });

    await user.save();
    res.status(201).json({ message: 'Account created successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Customer Login
router.post('/login/customer', async (req, res) => {
  try {
    const { account_number, password } = req.body;
    const user = await User.findOne({ account_number });
    if (!user) {
      return res.status(401).json({ message: 'Invalid Account Number or Password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid Account Number or Password.' });
    }

    const token = generateToken({ id: user._id, account_number: user.account_number, role: 'customer' });
    res.json({ token, user: { account_number: user.account_number, name: user.name, balance: user.balance, acc_type: user.acc_type } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Employee Login
router.post('/login/employee', async (req, res) => {
  try {
    const { employee_id, password } = req.body;
    const emp = await Employee.findOne({ employee_id });
    if (!emp) {
      return res.status(401).json({ message: 'Invalid Employee ID or Password.' });
    }

    const isMatch = await emp.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid Employee ID or Password.' });
    }

    const token = generateToken({ id: emp._id, employee_id: emp.employee_id, role: 'employee' });
    res.json({ token, employee: { employee_id: emp.employee_id } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add Employee (Employee only)
router.post('/employee', async (req, res) => {
  try {
    const { employee_id, password } = req.body;
    const existing = await Employee.findOne({ employee_id });
    if (existing) {
      return res.status(400).json({ message: 'Employee ID already exists.' });
    }

    const emp = new Employee({ employee_id, password });
    await emp.save();
    res.status(201).json({ message: 'Employee account created successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
