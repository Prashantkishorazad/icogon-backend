const express = require('express');
const Contact = require('../models/Contact');
const router = express.Router();
const nodemailer = require('nodemailer');

// Email transporter (configure with your email service)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-password'
    }
});

// Submit Contact Form
router.post('/', async (req, res) => {
    try {
        const { name, email, phone, service, message } = req.body;

        // Validate input
        if (!name || !email || !phone || !service || !message) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Save to database
        const contact = new Contact({
            name,
            email,
            phone,
            service,
            message
        });

        await contact.save();

        // Send confirmation email to user
        await transporter.sendMail({
            from: process.env.EMAIL_USER || 'noreply@icogon.com',
            to: email,
            subject: 'ICOGON - We received your message',
            html: `
                <h2>Thank you for contacting ICOGON!</h2>
                <p>Hi ${name},</p>
                <p>We have received your inquiry about <strong>${service}</strong>.</p>
                <p>Our team will get back to you within 24 hours.</p>
                <p>Best regards,<br>ICOGON Team</p>
            `
        });

        // Send notification to admin
        await transporter.sendMail({
            from: process.env.EMAIL_USER || 'noreply@icogon.com',
            to: process.env.ADMIN_EMAIL || 'admin@icogon.com',
            subject: 'New Lead: ' + name,
            html: `
                <h2>New Contact Form Submission</h2>
                <p><strong>Name:</strong> ${name}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Phone:</strong> ${phone}</p>
                <p><strong>Service:</strong> ${service}</p>
                <p><strong>Message:</strong></p>
                <p>${message}</p>
                <p><strong>Submitted at:</strong> ${new Date().toLocaleString()}</p>
            `
        });

        res.status(201).json({
            message: 'Message sent successfully! We will contact you soon.',
            contactId: contact._id
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error submitting form', error: error.message });
    }
});

// Get all contacts (Admin only)
router.get('/', async (req, res) => {
    try {
        const contacts = await Contact.find().sort({ createdAt: -1 });
        res.json(contacts);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching contacts', error: error.message });
    }
});

// Update contact status (Admin)
router.patch('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const contact = await Contact.findByIdAndUpdate(req.params.id, { status }, { new: true });
        res.json(contact);
    } catch (error) {
        res.status(500).json({ message: 'Error updating contact', error: error.message });
    }
});

module.exports = router;
