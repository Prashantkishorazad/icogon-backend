const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true
    },
    service: {
        type: String,
        enum: ['Website Development', 'Mobile App Development', 'AI/ML Solutions', 'E-commerce', 'UI/UX Design', 'SEO & Marketing'],
        required: true
    },
    message: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['New', 'Contacted', 'Qualified', 'Won', 'Lost'],
        default: 'New'
    },
    source: {
        type: String,
        default: 'Website'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('Contact', contactSchema);
