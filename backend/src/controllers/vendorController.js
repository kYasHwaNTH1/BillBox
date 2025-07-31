// import prisma from '../models/prismaClient.js'; // Temporarily disabled

// POST /api/vendor/register
export const registerVendor = async (req, res) => {
  try {
    const cognitoUserId = req.cognitoUser.sub;
    const email = req.cognitoUser.email;

    const {
      fullName,
      phone,
      businessType,
      gstin,
      storeName,
      storeAddress,
      storePhone,
      storeType,
      whatsappOptIn,
      workingHours
    } = req.body;

    console.log('Vendor registration attempt:', {
      cognitoUserId,
      email,
      fullName,
      storeName
    });

    // Temporary: Skip database operations until database is properly set up
    console.log('Vendor registration successful (temporary - no database)');
    res.status(201).json({
      message: 'Registration successful (temporary - database not configured)',
      vendor: {
        id: 'temp-id',
        cognitoUserId,
        fullName,
        email,
        businessType,
        store: {
          name: storeName,
          address: storeAddress
        }
      }
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: err.message });
  }
};

// GET /api/vendor/profile
export const getVendorProfile = async (req, res) => {
  try {
    console.log('Checking vendor profile...');
    console.log('Cognito user:', req.cognitoUser);
    
    const cognitoUserId = req.cognitoUser.sub;
    console.log('Cognito user ID:', cognitoUserId);
    
    // Temporary: Return not registered for all users until database is set up
    console.log('Temporary: Returning not registered (database not set up)');
    res.json({ registered: false });
    
  } catch (err) {
    console.error('Error in getVendorProfile:', err);
    res.status(500).json({ 
      error: 'Database error', 
      details: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
}; 