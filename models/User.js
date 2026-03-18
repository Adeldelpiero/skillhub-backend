
const mongoose = require('mongoose');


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
    default: ''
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