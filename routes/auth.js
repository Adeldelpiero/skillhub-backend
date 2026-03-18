// routes/auth.js
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();

// User Schema - UPDATED WITH PROFILE FIELDS
const userSchema = new mongoose.Schema({
    email: { 
        type: String, 
        required: true, 
        unique: true,
        lowercase: true,
        trim: true
    },
    password: { 
        type: String, 
        required: true 
    },
    // ✅ NEW PROFILE FIELDS ADDED
    name: { 
        type: String,
        default: ''
    },
    department: { 
        type: String,
        default: ''
    },
    bio: { 
        type: String,
        default: 'Tell us about yourself...'
    },
    skills: { 
        type: [String],
        default: []
    },
    avatar: {
        type: String,
        default: '👤'
    },
    role: {
        type: String,
        enum: ['freelancer', 'client'],
        default: 'freelancer'
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

const User = mongoose.model('User', userSchema);

// Simple auth middleware
const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'No token provided' 
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'skillhub-secret-key-2024');
        req.user = decoded;
        next();
    } catch (error) {
        console.log('JWT Error:', error.message);
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid token' 
        });
    }
};

// Debug route to check all users
router.get('/debug-users', async (req, res) => {
    try {
        const users = await User.find({});
        
        console.log('=== DEBUG USERS ===');
        console.log('Total users:', users.length);
        users.forEach(user => {
            console.log(`- ${user.email} (${user._id})`);
            console.log(`  Name: ${user.name}, Department: ${user.department}`);
            console.log(`  Skills: ${user.skills.join(', ')}`);
        });
        console.log('===================');
        
        res.json({
            totalUsers: users.length,
            users: users
        });
    } catch (error) {
        console.error('Debug users error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ✅ DEBUG ROUTE: Check specific user data
router.get('/debug-user/:userId', async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        
        console.log('=== USER DATA IN DATABASE ===');
        console.log('ID:', user._id);
        console.log('Email:', user.email);
        console.log('Name:', user.name);
        console.log('Department:', user.department);
        console.log('Bio:', user.bio);
        console.log('Skills:', user.skills);
        console.log('Avatar:', user.avatar);
        console.log('Role:', user.role);
        console.log('=============================');
        
        res.json({ 
            success: true,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                department: user.department,
                bio: user.bio,
                skills: user.skills,
                avatar: user.avatar,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Debug user error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Test manual save
router.post('/test-save', async (req, res) => {
    try {
        console.log('🧪 Testing manual save...');
        
        const testUser = new User({
            email: 'manual-test@mku.ac.ke',
            password: 'manual-test-password'
        });
        
        console.log('Before save:', testUser);
        const savedUser = await testUser.save();
        console.log('After save:', savedUser);
        
        // Verify it's actually in database
        const foundUser = await User.findOne({ email: 'manual-test@mku.ac.ke' });
        console.log('Found in database:', foundUser);
        
        res.json({
            success: true,
            savedUser: savedUser,
            foundUser: foundUser,
            message: 'Manual save test completed'
        });
        
    } catch (error) {
        console.error('❌ Manual save error:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// REGISTER ROUTE
router.post('/register', async (req, res) => {
    console.log('\n=== REGISTRATION STARTED ===');
    console.log('Request body:', req.body);
    
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            console.log('❌ Missing email or password');
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        // Check if user exists
        console.log('🔍 Checking if user exists...');
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            console.log('❌ User already exists');
            return res.status(400).json({ 
                success: false, 
                message: 'User already exists' 
            });
        }

        // Hash password
        console.log('🔐 Hashing password...');
        const hashedPassword = await bcrypt.hash(password, 12);
        console.log('✅ Password hashed');

        // Create user
        console.log('👤 Creating user object...');
        const newUser = new User({
            email: email.toLowerCase(),
            password: hashedPassword
        });

        // Save user
        console.log('💾 Saving to database...');
        const savedUser = await newUser.save();
        console.log('✅ User saved successfully. ID:', savedUser._id);
        console.log('✅ User email:', savedUser.email);

        // Verify the user was actually saved
        console.log('🔍 Verifying save...');
        const verifiedUser = await User.findById(savedUser._id);
        console.log('✅ Verified user in database:', verifiedUser ? 'FOUND' : 'NOT FOUND');

        // Generate token
        const token = jwt.sign(
            { userId: savedUser._id, email: savedUser.email },
            'skillhub-secret-key-2024',
            { expiresIn: '24h' }
        );

        console.log('🎉 REGISTRATION COMPLETED SUCCESSFULLY');
        
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: {
                id: savedUser._id,
                email: savedUser.email,
                name: savedUser.name,
                department: savedUser.department,
                bio: savedUser.bio,
                skills: savedUser.skills,
                avatar: savedUser.avatar,
                role: savedUser.role
            }
        });

    } catch (error) {
        console.error('❌ REGISTRATION ERROR:', error);
        console.error('❌ Error details:', error.message);
        res.status(500).json({ 
            success: false, 
            message: 'Registration failed: ' + error.message 
        });
    }
});

// LOGIN ROUTE - FIXED VERSION
router.post('/login', async (req, res) => {
    console.log('\n=== LOGIN ATTEMPT ===');
    console.log('Request body:', req.body);
    
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        // Find user
        console.log('🔍 Looking for user:', email.toLowerCase());
        const user = await User.findOne({ email: email.toLowerCase() });
        
        if (!user) {
            console.log('❌ User not found in database');
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        console.log('✅ User found:', user._id);
        console.log('📝 User profile data:', {
            name: user.name,
            department: user.department,
            bio: user.bio,
            skills: user.skills,
            avatar: user.avatar
        });

        // Check password
        console.log('🔑 Comparing passwords...');
        const isPasswordValid = await bcrypt.compare(password, user.password);
        
        if (!isPasswordValid) {
            console.log('❌ Password incorrect');
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        console.log('✅ Password correct');

        // ✅ CREATE THE ACTUAL TOKEN (FIXED)
        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET || 'skillhub-secret-key-2024',
            { expiresIn: '7d' }
        );

        console.log('🔐 Token generated successfully');
        console.log('🎉 LOGIN SUCCESSFUL');
        
        res.json({
            success: true,
            message: 'Login successful',
            token: token,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                department: user.department,
                bio: user.bio,
                skills: user.skills,
                avatar: user.avatar,
                role: user.role
            }
        });

    } catch (error) {
        console.error('❌ LOGIN ERROR:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Login failed: ' + error.message 
        });
    }
});

// ✅ PROFILE UPDATE ROUTE - IMPROVED VERSION
// ✅ FIXED PROFILE UPDATE ROUTE - Only updates provided fields
router.put('/profile', async (req, res) => {
    console.log('\n=== PROFILE UPDATE ===');
    console.log('Request body:', req.body);
    
    try {
        const { name, department, bio, skills, avatar, userId } = req.body;
        
        console.log('🔍 Updating profile for user:', userId);

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'User ID is required'
            });
        }

        // ✅ Create update object with ONLY provided fields
        const updateData = {};
        
        if (name !== undefined) updateData.name = name;
        if (department !== undefined) updateData.department = department;
        if (bio !== undefined) updateData.bio = bio;
        if (avatar !== undefined) updateData.avatar = avatar;
        
        if (skills !== undefined) {
            updateData.skills = Array.isArray(skills) ? skills : (skills ? skills.split(',').map(skill => skill.trim()) : []);
        }

        console.log('📝 Update data:', updateData);

        // Find and update user - ONLY update provided fields
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: updateData }, // ✅ Only updates provided fields
            { new: true }
        );

        if (!updatedUser) {
            console.log('❌ User not found');
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        console.log('✅ Profile updated successfully');
        console.log('📝 Updated user data:', {
            name: updatedUser.name,
            department: updatedUser.department,
            bio: updatedUser.bio,
            skills: updatedUser.skills,
            avatar: updatedUser.avatar
        });
        
        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: {
                id: updatedUser._id,
                email: updatedUser.email,
                name: updatedUser.name,
                department: updatedUser.department,
                bio: updatedUser.bio,
                skills: updatedUser.skills,
                avatar: updatedUser.avatar,
                role: updatedUser.role
            }
        });

    } catch (error) {
        console.error('❌ PROFILE UPDATE ERROR:', error);
        res.status(500).json({
            success: false,
            message: 'Profile update failed: ' + error.message
        });
    }
});
// ✅ GET PROFILE ROUTE - ADDED HERE
router.get('/profile/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        console.log('🔍 Getting profile for user:', userId);

        const user = await User.findById(userId);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                department: user.department,
                bio: user.bio,
                skills: user.skills,
                avatar: user.avatar,
                role: user.role
            }
        });

    } catch (error) {
        console.error('❌ GET PROFILE ERROR:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get profile: ' + error.message
        });
    }
});

// ✅ GET CURRENT USER PROFILE (using JWT)
router.get('/my-profile', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.userId;
        
        console.log('🔍 Getting current user profile:', userId);

        const user = await User.findById(userId);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                department: user.department,
                bio: user.bio,
                skills: user.skills,
                avatar: user.avatar,
                role: user.role
            }
        });

    } catch (error) {
        console.error('❌ GET MY PROFILE ERROR:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get profile: ' + error.message
        });
    }
});

// ✅ GET ALL FREELANCERS ROUTE
router.get('/freelancers', async (req, res) => {
    console.log('\n=== GET ALL FREELANCERS ===');
    
    try {
        // Find all users with role 'freelancer' (or all users who have skills/services)
        const freelancers = await User.find({ 
            role: 'freelancer'  // Only get users with freelancer role
        }).select('-password'); // Exclude password from results

        console.log(`✅ Found ${freelancers.length} freelancers`);

        res.json({
            success: true,
            count: freelancers.length,
            freelancers: freelancers.map(user => ({
                id: user._id,
                email: user.email,
                name: user.name,
                department: user.department,
                bio: user.bio,
                skills: user.skills,
                avatar: user.avatar,
                role: user.role,
                createdAt: user.createdAt
            }))
        });

    } catch (error) {
        console.error('❌ GET FREELANCERS ERROR:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get freelancers: ' + error.message
        });
    }
});

module.exports = router;