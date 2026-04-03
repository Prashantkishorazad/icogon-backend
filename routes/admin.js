// Admin Management Routes
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Project = require('../models/Project');
const Contact = require('../models/Contact');

// Middleware for admin authentication
const adminAuth = async (req, res, next) => {
  try {
    const user = await User.findById(req.headers['userId']);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Unauthorized' });
  }
};

// GET all users
router.get('/users', adminAuth, async (req, res) => {
  try {
    const { role, sortBy } = req.query;
    let query = {};
    
    if (role) query.role = role;
    
    let sortOrder = { createdAt: -1 };
    if (sortBy === 'name') sortOrder = { name: 1 };
    else if (sortBy === 'email') sortOrder = { email: 1 };
    
    const users = await User.find(query).sort(sortOrder).select('-password').lean();
    
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET user details
router.get('/users/:id', adminAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Get user projects
    const projects = await Project.countDocuments({ client: req.params.id });
    
    res.json({
      success: true,
      data: {
        user,
        projectCount: projects
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE user
router.patch('/users/:id', adminAuth,
  body('role').optional().isIn(['client', 'admin', 'developer']),
  async (req, res) => {
    try {
      const updates = { ...req.body };
      delete updates.password; // Don't allow password update here
      
      const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
      
      res.json({
        success: true,
        message: 'User updated',
        data: user
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// DELETE user
router.delete('/users/:id', adminAuth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    
    res.json({
      success: true,
      message: 'User deleted'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET all projects
router.get('/projects', adminAuth, async (req, res) => {
  try {
    const { status, sortBy } = req.query;
    let query = {};
    
    if (status) query.status = status;
    
    let sortOrder = { createdAt: -1 };
    if (sortBy === 'budget') sortOrder = { budget: -1 };
    else if (sortBy === 'progress') sortOrder = { progress: -1 };
    
    const projects = await Project.find(query)
      .populate('client', 'name email company')
      .populate('team', 'name email')
      .sort(sortOrder)
      .lean();
    
    res.json({
      success: true,
      count: projects.length,
      data: projects
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE project
router.patch('/projects/:id', adminAuth,
  body('status').optional().isIn(['Pending', 'In Progress', 'Completed', 'On Hold']),
  body('progress').optional().isInt({ min: 0, max: 100 }),
  async (req, res) => {
    try {
      const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true })
        .populate('client', 'name email')
        .populate('team', 'name email');
      
      res.json({
        success: true,
        message: 'Project updated',
        data: project
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// GET system statistics
router.get('/statistics', adminAuth, async (req, res) => {
  try {
    const stats = {
      users: {
        total: await User.countDocuments(),
        admins: await User.countDocuments({ role: 'admin' }),
        clients: await User.countDocuments({ role: 'client' }),
        developers: await User.countDocuments({ role: 'developer' })
      },
      projects: {
        total: await Project.countDocuments(),
        active: await Project.countDocuments({ status: { $in: ['Pending', 'In Progress'] } }),
        completed: await Project.countDocuments({ status: 'Completed' }),
        onHold: await Project.countDocuments({ status: 'On Hold' })
      },
      leads: {
        total: await Contact.countDocuments(),
        new: await Contact.countDocuments({ status: 'New' }),
        converted: await Contact.countDocuments({ status: 'Won' })
      }
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET user activity log
router.get('/activity', adminAuth, async (req, res) => {
  try {
    // Mock activity data - in production, would track actual user activities
    const activities = [
      { user: 'John Doe', action: 'Created project', time: new Date(Date.now() - 2*60*60*1000) },
      { user: 'Jane Smith', action: 'Updated contact status', time: new Date(Date.now() - 5*60*60*1000) },
      { user: 'Mike Johnson', action: 'Downloaded invoice', time: new Date(Date.now() - 1*24*60*60*1000) }
    ];
    
    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
