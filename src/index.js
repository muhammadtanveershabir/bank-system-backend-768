require('dotenv').config();
const mongoose = require('mongoose');

// Overrides mongoose singleton BEFORE loading any models
const FORCE_MOCK = process.env.USE_MOCK_DB === 'true';
if (FORCE_MOCK) {
  console.log('Forced mock database active. Initializing mongoose override at startup...');
  const mockMongoose = require('./config/mongoose-mock');
  mockMongoose.applyOverride(mongoose);
}

const express = require('express');
const cors = require('cors');
const Employee = require('./models/Employee');

const app = express();
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/accounts');
const transactionRoutes = require('./routes/transactions');
const serviceRoutes = require('./routes/service');

app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/service', serviceRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', database: mongoose.connection.readyState === 1 ? 'connected' : 'mocked' });
});

// Database connection
const MONGODB_URI = process.env.MONGODB_URI;

async function connectDB() {
  if (!FORCE_MOCK) {
    try {
      console.log('Connecting to MongoDB Atlas...');
      await mongoose.connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 3000
      });
      console.log('Successfully connected to MongoDB Atlas.');
    } catch (err) {
      console.warn(`WARNING: Failed to connect to MongoDB Atlas (${err.message}).`);
      console.warn('Falling back to local file-based database simulation (offline-first)...');
      const mockMongoose = require('./config/mongoose-mock');
      mockMongoose.applyOverride(mongoose);
    }
  }

  // Seed default admin employee if it doesn't exist
  try {
    const adminExists = await Employee.findOne({ employee_id: 'admin' });
    if (!adminExists) {
      const defaultAdmin = new Employee({
        employee_id: 'admin',
        password: 'admin123'
      });
      await defaultAdmin.save();
      console.log('Seeded default admin employee (ID: admin / Pass: admin123)');
    } else {
      console.log('Default admin employee already exists.');
    }
  } catch (seedErr) {
    console.error('Error seeding default admin:', seedErr.message);
  }
}

connectDB();

if (require.main === module || !process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;

