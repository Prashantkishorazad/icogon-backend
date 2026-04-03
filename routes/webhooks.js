// Payment Webhooks & Reconciliation
const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Project = require('../models/Project');
const Contact = require('../models/Contact');
const User = require('../models/User');
const nodemailer = require('nodemailer');

// Email configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Mock payment transaction model
const PaymentTransaction = {
  transactions: [],
  
  create: function(data) {
    const transaction = {
      id: crypto.randomBytes(12).toString('hex'),
      ...data,
      createdAt: new Date(),
      status: 'pending'
    };
    this.transactions.push(transaction);
    return transaction;
  },
  
  update: function(id, updates) {
    const index = this.transactions.findIndex(t => t.id === id);
    if (index > -1) {
      this.transactions[index] = { ...this.transactions[index], ...updates };
      return this.transactions[index];
    }
    return null;
  },
  
  find: function(query) {
    return this.transactions.filter(t => {
      return Object.keys(query).every(key => t[key] === query[key]);
    });
  }
};

// RAZORPAY WEBHOOK - Payment Success
router.post('/webhook/razorpay/payment.authorized', async (req, res) => {
  try {
    const { event, payload } = req.body;
    
    if (event !== 'payment.authorized') {
      return res.status(400).json({ success: false, message: 'Invalid event' });
    }
    
    const { payment_id, order_id, amount, receipt } = payload.payment.entity;
    
    // Find user by receipt (contains userId)
    const userId = receipt.split('_')[0];
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Record transaction
    const transaction = PaymentTransaction.create({
      userId,
      paymentId: payment_id,
      orderId: order_id,
      amount,
      type: 'payment',
      status: 'completed'
    });
    
    // Send confirmation email to user
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: '✅ Payment Successful - ICOGON',
      html: `
        <h2>Payment Confirmed!</h2>
        <p>Hi ${user.name},</p>
        <p>Your payment of <strong>₹${(amount/100).toFixed(2)}</strong> has been successfully processed.</p>
        <p><strong>Transaction ID:</strong> ${payment_id}</p>
        <p><strong>Order ID:</strong> ${order_id}</p>
        <p>Thank you for choosing ICOGON!</p>
      `
    });
    
    // Notify admin
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.ADMIN_EMAIL,
      subject: '💰 New Payment Received',
      html: `
        <h2>New Payment Received</h2>
        <p><strong>Customer:</strong> ${user.name} (${user.email})</p>
        <p><strong>Amount:</strong> ₹${(amount/100).toFixed(2)}</p>
        <p><strong>Payment ID:</strong> ${payment_id}</p>
        <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
      `
    });
    
    res.json({
      success: true,
      message: 'Payment recorded',
      data: transaction
    });
  } catch (error) {
    console.error('Razorpay webhook error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// RAZORPAY WEBHOOK - Payment Failed
router.post('/webhook/razorpay/payment.failed', async (req, res) => {
  try {
    const { event, payload } = req.body;
    
    if (event !== 'payment.failed') {
      return res.status(400).json({ success: false, message: 'Invalid event' });
    }
    
    const { payment_id, order_id, description } = payload.payment.entity;
    const receipt = payload.payment.entity.receipt;
    const userId = receipt.split('_')[0];
    
    const user = await User.findById(userId);
    
    if (user) {
      // Send failure notification
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: '❌ Payment Failed - Please Retry',
        html: `
          <h2>Payment Failed</h2>
          <p>Hi ${user.name},</p>
          <p>Your payment attempt failed. Error: ${description}</p>
          <p><strong>Payment ID:</strong> ${payment_id}</p>
          <p>Please try again or contact us for assistance.</p>
        `
      });
    }
    
    // Record failed transaction
    PaymentTransaction.create({
      userId,
      paymentId: payment_id,
      orderId: order_id,
      type: 'payment',
      status: 'failed',
      reason: description
    });
    
    res.json({
      success: true,
      message: 'Payment failure recorded'
    });
  } catch (error) {
    console.error('Payment failed webhook error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PAYMENT RECONCILIATION - Get all transactions
router.get('/transactions', async (req, res) => {
  try {
    const { status, userId } = req.query;
    let query = {};
    
    if (status) query.status = status;
    if (userId) query.userId = userId;
    
    const transactions = PaymentTransaction.find(query);
    
    res.json({
      success: true,
      count: transactions.length,
      data: transactions
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PAYMENT RECONCILIATION - Get transaction details
router.get('/transactions/:id', async (req, res) => {
  try {
    const transactions = PaymentTransaction.find({ id: req.params.id });
    
    if (transactions.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    
    res.json({
      success: true,
      data: transactions[0]
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PAYMENT RECONCILIATION REPORT
router.get('/reconciliation/report', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateQuery = {};
    if (startDate) dateQuery.$gte = new Date(startDate);
    if (endDate) dateQuery.$lte = new Date(endDate);
    
    const allTransactions = PaymentTransaction.transactions;
    
    const report = {
      period: {
        from: startDate || 'All time',
        to: endDate || 'Today'
      },
      summary: {
        totalTransactions: allTransactions.length,
        completed: allTransactions.filter(t => t.status === 'completed').length,
        failed: allTransactions.filter(t => t.status === 'failed').length,
        pending: allTransactions.filter(t => t.status === 'pending').length
      },
      revenue: {
        total: allTransactions
          .filter(t => t.status === 'completed' && t.type === 'payment')
          .reduce((sum, t) => sum + (t.amount || 0), 0),
        byStatus: {}
      },
      topCustomers: allTransactions
        .reduce((acc, t) => {
          const existing = acc.find(x => x.userId === t.userId);
          if (existing) {
            existing.amount += t.amount || 0;
            existing.transactions += 1;
          } else {
            acc.push({ userId: t.userId, amount: t.amount || 0, transactions: 1 });
          }
          return acc;
        }, [])
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 10)
    };
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PAYMENT DASHBOARD
router.get('/dashboard', async (req, res) => {
  try {
    const allTransactions = PaymentTransaction.transactions;
    const completedTransactions = allTransactions.filter(t => t.status === 'completed' && t.type === 'payment');
    
    const totalRevenue = completedTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    
    // Calculate last 30 days revenue
    const thirtyDaysAgo = new Date(Date.now() - 30*24*60*60*1000);
    const last30DaysRevenue = completedTransactions
      .filter(t => new Date(t.createdAt) > thirtyDaysAgo)
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    
    // Revenue trend
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i*24*60*60*1000);
      const dayRevenue = completedTransactions
        .filter(t => {
          const tDate = new Date(t.createdAt);
          return tDate.toDateString() === date.toDateString();
        })
        .reduce((sum, t) => sum + (t.amount || 0), 0);
      
      trend.push({
        date: date.toLocaleDateString(),
        revenue: dayRevenue
      });
    }
    
    res.json({
      success: true,
      data: {
        kpis: {
          totalRevenue: (totalRevenue / 100).toFixed(2),
          monthlyRevenue: (last30DaysRevenue / 100).toFixed(2),
          totalTransactions: completedTransactions.length,
          averageTransaction: completedTransactions.length > 0 
            ? ((totalRevenue / completedTransactions.length) / 100).toFixed(2)
            : 0
        },
        trend,
        recentTransactions: allTransactions.slice(-10).reverse()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// REFUND WEBHOOK
router.post('/webhook/razorpay/refund.created', async (req, res) => {
  try {
    const { payload } = req.body;
    const { refund_id, payment_id, amount, reason } = payload.refund.entity;
    
    // Record refund transaction
    PaymentTransaction.create({
      paymentId: payment_id,
      refundId: refund_id,
      amount: -amount, // Negative to represent refund
      type: 'refund',
      status: 'completed',
      reason
    });
    
    res.json({
      success: true,
      message: 'Refund recorded'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
