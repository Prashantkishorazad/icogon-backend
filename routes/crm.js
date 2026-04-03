// CRM Management Routes
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Contact = require('../models/Contact');
const Project = require('../models/Project');
const User = require('../models/User');

// Middleware for validation error handling
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// GET all contacts (leads)
router.get('/contacts', async (req, res) => {
  try {
    const { status, service, sortBy } = req.query;
    let query = {};
    
    if (status) query.status = status;
    if (service) query.service = service;
    
    let sortOrder = {};
    if (sortBy === 'newest') sortOrder = { createdAt: -1 };
    else if (sortBy === 'oldest') sortOrder = { createdAt: 1 };
    else if (sortBy === 'highValue') sortOrder = { importance: -1 };
    
    const contacts = await Contact.find(query).sort(sortOrder).lean();
    
    res.json({
      success: true,
      count: contacts.length,
      data: contacts
    });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET contact by ID
router.get('/contacts/:id', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    res.json({ success: true, data: contact });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE contact status
router.patch('/contacts/:id/status',
  body('status').isIn(['New', 'Contacted', 'Qualified', 'Won', 'Lost']),
  handleValidationErrors,
  async (req, res) => {
    try {
      const contact = await Contact.findByIdAndUpdate(
        req.params.id,
        { status: req.body.status, updatedAt: new Date() },
        { new: true }
      );
      
      res.json({
        success: true,
        message: 'Contact status updated',
        data: contact
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// ADD note to contact
router.post('/contacts/:id/notes',
  body('note').trim().notEmpty(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const contact = await Contact.findById(req.params.id);
      if (!contact) {
        return res.status(404).json({ success: false, message: 'Contact not found' });
      }
      
      if (!contact.notes) contact.notes = [];
      contact.notes.push({
        text: req.body.note,
        addedAt: new Date(),
        addedBy: req.body.addedBy || 'System'
      });
      
      await contact.save();
      res.json({
        success: true,
        message: 'Note added',
        data: contact
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// GET contact conversion funnel
router.get('/analytics/funnel', async (req, res) => {
  try {
    const funnel = {
      new: await Contact.countDocuments({ status: 'New' }),
      contacted: await Contact.countDocuments({ status: 'Contacted' }),
      qualified: await Contact.countDocuments({ status: 'Qualified' }),
      won: await Contact.countDocuments({ status: 'Won' }),
      lost: await Contact.countDocuments({ status: 'Lost' })
    };
    
    const total = Object.values(funnel).reduce((a, b) => a + b, 0);
    
    res.json({
      success: true,
      data: {
        funnel,
        conversionRate: total > 0 ? (funnel.won / total * 100).toFixed(2) + '%' : '0%',
        totalLeads: total
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET contact by service type
router.get('/analytics/by-service', async (req, res) => {
  try {
    const byService = await Contact.aggregate([
      {
        $group: {
          _id: '$service',
          count: { $sum: 1 },
          converted: {
            $sum: { $cond: [{ $eq: ['$status', 'Won'] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    res.json({
      success: true,
      data: byService
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET contact by source
router.get('/analytics/by-source', async (req, res) => {
  try {
    const bySource = await Contact.aggregate([
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
          newLeads: {
            $sum: { $cond: [{ $eq: ['$status', 'New'] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    res.json({
      success: true,
      data: bySource
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// MASS UPDATE contacts
router.patch('/contacts/bulk/update',
  body('contactIds').isArray(),
  body('status').isIn(['New', 'Contacted', 'Qualified', 'Won', 'Lost']),
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await Contact.updateMany(
        { _id: { $in: req.body.contactIds } },
        { status: req.body.status, updatedAt: new Date() }
      );
      
      res.json({
        success: true,
        message: `Updated ${result.modifiedCount} contacts`,
        data: result
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// GET CRM dashboard overview
router.get('/dashboard', async (req, res) => {
  try {
    const totalLeads = await Contact.countDocuments();
    const newLeads = await Contact.countDocuments({ status: 'New' });
    const wonLeads = await Contact.countDocuments({ status: 'Won' });
    const lostLeads = await Contact.countDocuments({ status: 'Lost' });
    const conversionRate = totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(2) : 0;
    
    // Recent leads
    const recentLeads = await Contact.find().sort({ createdAt: -1 }).limit(10).lean();
    
    // Top converting services
    const topServices = await Contact.aggregate([
      {
        $group: {
          _id: '$service',
          total: { $sum: 1 },
          converted: { $sum: { $cond: [{ $eq: ['$status', 'Won'] }, 1, 0] } }
        }
      },
      { $sort: { converted: -1 } },
      { $limit: 5 }
    ]);
    
    res.json({
      success: true,
      data: {
        metrics: {
          totalLeads,
          newLeads,
          wonLeads,
          lostLeads,
          conversionRate: conversionRate + '%'
        },
        recentLeads,
        topServices
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
