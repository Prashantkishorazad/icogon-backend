// Export Routes - CSV, Excel, PDF
const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const Contact = require('../models/Contact');
const Project = require('../models/Project');
const User = require('../models/User');

// Helper function to convert array to CSV
const arrayToCSV = (data) => {
  if (data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const csv = [headers.join(',')];
  
  data.forEach(row => {
    const values = headers.map(header => {
      const value = row[header];
      // Escape quotes and wrap in quotes if contains comma
      if (value === null || value === undefined) return '';
      const stringValue = String(value);
      if (stringValue.includes(',') || stringValue.includes('"')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    });
    csv.push(values.join(','));
  });
  
  return csv.join('\n');
};

// EXPORT contacts to CSV
router.get('/contacts/csv', async (req, res) => {
  try {
    const contacts = await Contact.find().lean();
    const csv = arrayToCSV(contacts);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=contacts-' + Date.now() + '.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// EXPORT projects to CSV
router.get('/projects/csv', async (req, res) => {
  try {
    const projects = await Project.find()
      .populate('client', 'name')
      .lean();
    
    const data = projects.map(p => ({
      title: p.title,
      client: p.client?.name || 'N/A',
      service: p.service,
      status: p.status,
      budget: p.budget,
      progress: p.progress + '%',
      createdAt: new Date(p.createdAt).toLocaleDateString()
    }));
    
    const csv = arrayToCSV(data);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=projects-' + Date.now() + '.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// EXPORT users to CSV
router.get('/users/csv', async (req, res) => {
  try {
    const users = await User.find().select('-password').lean();
    
    const data = users.map(u => ({
      name: u.name,
      email: u.email,
      company: u.company || 'N/A',
      phone: u.phone || 'N/A',
      role: u.role,
      joinedAt: new Date(u.createdAt).toLocaleDateString()
    }));
    
    const csv = arrayToCSV(data);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=users-' + Date.now() + '.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// EXPORT analytics report to JSON (can be used for Excel)
router.get('/analytics/json', async (req, res) => {
  try {
    const report = {
      generatedAt: new Date().toISOString(),
      summary: {
        totalUsers: await User.countDocuments(),
        totalProjects: await Project.countDocuments(),
        totalContacts: await Contact.countDocuments()
      },
      projectsByStatus: await Project.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      contactsByStatus: await Contact.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      revenueByService: await Project.aggregate([
        { $group: { _id: '$service', totalBudget: { $sum: '$budget' }, count: { $sum: 1 } } }
      ])
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=analytics-' + Date.now() + '.json');
    res.json(report);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// EXPORT report as HTML (can be printed to PDF)
router.get('/report/html', async (req, res) => {
  try {
    const stats = {
      totalUsers: await User.countDocuments(),
      totalProjects: await Project.countDocuments(),
      totalContacts: await Contact.countDocuments(),
      completedProjects: await Project.countDocuments({ status: 'Completed' }),
      wonLeads: await Contact.countDocuments({ status: 'Won' })
    };
    
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>ICOGON Analytics Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    .container { background: white; padding: 40px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #1a1a2e; border-bottom: 3px solid #ff6b35; padding-bottom: 10px; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 30px 0; }
    .stat-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; }
    .stat-card h3 { margin: 0; font-size: 12px; opacity: 0.9; }
    .stat-card .number { font-size: 32px; font-weight: bold; margin: 10px 0; }
    .timestamp { color: #666; font-size: 12px; margin-top: 30px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 ICOGON Analytics Report</h1>
    <p>Generated on: ${new Date().toLocaleString()}</p>
    
    <div class="stats">
      <div class="stat-card" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
        <h3>Total Users</h3>
        <div class="number">${stats.totalUsers}</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
        <h3>Total Projects</h3>
        <div class="number">${stats.totalProjects}</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
        <h3>Total Leads</h3>
        <div class="number">${stats.totalContacts}</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
        <h3>Completed</h3>
        <div class="number">${stats.completedProjects}</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
        <h3>Won Leads</h3>
        <div class="number">${stats.wonLeads}</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, #30cfd0 0%, #330867 100%);">
        <h3>Conversion</h3>
        <div class="number">${stats.totalContacts > 0 ? ((stats.wonLeads / stats.totalContacts) * 100).toFixed(1) : 0}%</div>
      </div>
    </div>
    
    <div class="timestamp">
      <p>📱 ICOGON PVT LTD | ${new Date().getFullYear()}</p>
    </div>
  </div>
</body>
</html>
    `;
    
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', 'attachment; filename=report-' + Date.now() + '.html');
    res.send(html);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// BULK EXPORT all data (ZIP would be ideal, but returning JSON array for simplicity)
router.get('/bulk-export', async (req, res) => {
  try {
    const data = {
      exportDate: new Date().toISOString(),
      users: await User.find().select('-password').lean(),
      projects: await Project.find().populate('client team').lean(),
      contacts: await Contact.find().lean()
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=bulk-export-' + Date.now() + '.json');
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
