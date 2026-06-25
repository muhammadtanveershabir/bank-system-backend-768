const mongoose = require('mongoose');

const ServiceRequestSchema = new mongoose.Schema({
  account_number: { type: String, required: true },
  name: { type: String, required: true },
  service_type: { type: String, enum: ['Technical Issue', 'Account Query', 'Loan Information', 'Other'], required: true },
  request_description: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Processed'], default: 'Pending' },
  date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ServiceRequest', ServiceRequestSchema);
