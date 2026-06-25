const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  account_number: { type: String, required: true },
  type: { type: String, enum: ['Deposit', 'Withdrawal', 'Transfer Out', 'Transfer In'], required: true },
  amount: { type: Number, required: true },
  details: { type: String, required: true },
  date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Transaction', TransactionSchema);
