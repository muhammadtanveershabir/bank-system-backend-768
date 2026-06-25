const express = require('express');
const router = express.Router();
const ServiceRequest = require('../models/ServiceRequest');
const { verifyToken, requireRole } = require('../middleware/auth');

// Request service (accessible to customers)
router.post('/request', verifyToken, async (req, res) => {
  try {
    const { account_number, name, service_type, request_description } = req.body;

    if (req.user.role === 'customer' && req.user.account_number !== account_number) {
      return res.status(403).json({ message: 'Access denied: Cannot request service for another account.' });
    }

    const newRequest = new ServiceRequest({
      account_number,
      name,
      service_type,
      request_description
    });

    await newRequest.save();

    // Get current queue position
    const count = await ServiceRequest.countDocuments({ status: 'Pending' });

    res.status(201).json({
      message: 'Service request queued successfully.',
      queuePosition: count
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// View all pending requests (FIFO order - oldest first) - Restricted to Employees
router.get('/pending', verifyToken, requireRole('employee'), async (req, res) => {
  try {
    const requests = await ServiceRequest.find({ status: 'Pending' }).sort({ date: 1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Process/Resolve the next request in queue (FIFO) - Restricted to Employees
router.post('/process-next', verifyToken, requireRole('employee'), async (req, res) => {
  try {
    // Find oldest pending request
    const nextRequest = await ServiceRequest.findOne({ status: 'Pending' }).sort({ date: 1 });
    if (!nextRequest) {
      return res.status(404).json({ message: 'No pending service requests in queue.' });
    }

    nextRequest.status = 'Processed';
    await nextRequest.save();

    const remaining = await ServiceRequest.countDocuments({ status: 'Pending' });

    res.json({
      message: 'Request processed successfully.',
      processedRequest: nextRequest,
      remainingRequests: remaining
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
