import express from 'express';
import vendorRoutes from './routes/vendorRoutes.js';
import authRoutes from './routes/authRoutes.js';
import cors from 'cors';

const app = express();
app.use(cors({ origin: 'http://localhost:8080', credentials: true }));
app.use(express.json());

// Root route to handle the 404 error
app.get('/', (req, res) => {
  res.json({ 
    message: 'BillBox Backend API', 
    status: 'running',
    endpoints: {
      vendor: '/api/vendor',
      auth: '/auth'
    }
  });
});

// Test database connection
app.get('/test-db', async (req, res) => {
  try {
    const prisma = (await import('./models/prismaClient.js')).default;
    await prisma.$connect();
    res.json({ 
      message: 'Database connection successful',
      status: 'connected'
    });
  } catch (error) {
    console.error('Database connection error:', error);
    res.status(500).json({ 
      error: 'Database connection failed',
      details: error.message
    });
  }
});

app.use('/api/vendor', vendorRoutes);
app.use('/auth', authRoutes);

export default app; 