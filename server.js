require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();


app.use(cors());
app.use(express.json());


mongoose.connect('mongodb://127.0.0.1:27017/skillhub', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB successfully!'))
.catch(err => console.error('❌ MongoDB connection failed:', err));

const authRoutes = require('./routes/auth');
const serviceRoutes = require('./routes/services');

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);

app.get('/api/test', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Backend is working!', 
        timestamp: new Date(),
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
    });
});

app.get('/api/debug-db', async (req, res) => {
    try {
        const db = mongoose.connection.db;
        const collections = await db.listCollections().toArray();
        
        console.log('=== DATABASE INFO ===');
        console.log('Database:', db.databaseName);
        console.log('Collections:', collections.map(c => c.name));
        console.log('=====================');
        
        res.json({
            database: db.databaseName,
            collections: collections.map(c => c.name)
        });
    } catch (error) {
        console.error('Debug DB error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users', async (req, res) => {
    try {
        const User = mongoose.model('User');
        const users = await User.find({}, { password: 0 });
        console.log(`📊 Found ${users.length} users in database`);
        res.json({ 
            success: true, 
            count: users.length,
            users 
        });
    } catch (error) {
        console.error('Error getting users:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

app.get('/', (req, res) => {
    res.json({ 
        message: 'SkillHub API Server is running! 🚀',
        database: mongoose.connection.readyState === 1 ? 'Connected ✅' : 'Disconnected ❌',
        endpoints: [
            'GET  /api/test',
            'GET  /api/debug-db',
            'GET  /api/users',
            'POST /api/auth/register',
            'POST /api/auth/login',
            'GET  /api/services/my-services',
            'POST /api/services'
        ]
    });
});


app.use((error, req, res, next) => {
    console.error('🚨 Server Error:', error);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 MongoDB: mongodb://127.0.0.1:27017/skillhub`);
    console.log(`🔗 Test backend: http://localhost:${PORT}/api/test`);
    console.log(`💼 Services API: http://localhost:${PORT}/api/services`);
    console.log(`\nAvailable Endpoints:`);
    console.log(`- GET  /api/test`);
    console.log(`- POST /api/auth/register`);
    console.log(`- POST /api/auth/login`);
    console.log(`- GET  /api/services/my-services`);
    console.log(`- POST /api/services`);
});