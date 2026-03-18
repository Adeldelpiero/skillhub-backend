const express = require('express');
const mongoose = require('mongoose');
const authMiddleware = require('../middleware/auth'); // Add this line
const router = express.Router();

// Service Schema
const serviceSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String, required: true },
    tags: [String],
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, default: 'active' },
    createdAt: { type: Date, default: Date.now }
});

const Service = mongoose.model('Service', serviceSchema);

// Get ONLY the logged-in user's services - PROTECTED ROUTE
router.get('/my-services', authMiddleware, async (req, res) => {
    try {
        console.log('💼 Loading services for user:', req.user.userId);
        
        // Only get services for the logged-in user
        const services = await Service.find({ provider: req.user.userId })
            .populate('provider', 'email')
            .sort({ createdAt: -1 });
        
        console.log(`✅ Found ${services.length} services for user ${req.user.userId}`);
        
        res.json({ 
            success: true, 
            services: services,
            message: `Loaded ${services.length} of your services`
        });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Create a new service - PROTECTED ROUTE
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { title, description, price, category, tags } = req.body;
        
        console.log('🆕 Creating service for user:', req.user.userId);
        
        // Use the ACTUAL logged-in user from the token
        const newService = new Service({
            title,
            description,
            price: parseInt(price),
            category,
            tags: tags || [],
            provider: req.user.userId  // This assigns to the actual logged-in user
        });
        
        const savedService = await newService.save();
        await savedService.populate('provider', 'email');
        
        console.log('✅ Service saved for user:', req.user.userId);
        
        res.json({ 
            success: true, 
            message: 'Service created successfully!',
            service: savedService
        });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get ALL services for marketplace (public route - no auth needed)
router.get('/', async (req, res) => {
    try {
        console.log('🛒 Loading ALL services for marketplace');
        const services = await Service.find({ status: 'active' })
            .populate('provider', 'email')
            .sort({ createdAt: -1 });
        
        res.json({ 
            success: true, 
            services: services,
            count: services.length,
            message: 'Marketplace services loaded'
        });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;