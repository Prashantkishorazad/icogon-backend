const express = require('express');
const router = express.Router();

// Analytics Model
const analyticsSchema = {
    date: Date,
    pageViews: Number,
    uniqueVisitors: Number,
    leads: Number,
    conversions: Number,
    revenue: Number,
    referralSource: String,
    deviceType: String
};

// Track Page View
router.post('/page-view', async (req, res) => {
    try {
        const { page, userId, deviceType, referrer } = req.body;

        // In production, save to Analytics collection in MongoDB
        const analytics = {
            page,
            userId,
            deviceType,
            referrer,
            timestamp: new Date(),
            sessionId: req.sessionID
        };

        // Save to database
        // await Analytics.create(analytics);

        res.json({
            success: true,
            message: 'Page view tracked'
        });
    } catch (error) {
        console.error('Error tracking page view:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get Dashboard Analytics
router.get('/dashboard', async (req, res) => {
    try {
        // Mock analytics data
        const analytics = {
            totalVisitors: 15420,
            totalLeads: 342,
            conversionRate: 2.22,
            totalRevenue: 1250000,
            previousPeriod: {
                visitors: 12000,
                leads: 280,
                revenue: 1000000
            },
            topPages: [
                { page: '/', views: 4200, name: 'Home' },
                { page: '/services', views: 3100, name: 'Services' },
                { page: '/portfolio', views: 2800, name: 'Portfolio' },
                { page: '/contact', views: 2100, name: 'Contact' },
                { page: '/pricing', views: 1900, name: 'Pricing' }
            ],
            trafficSource: [
                { source: 'Direct', count: 5000, percentage: 32 },
                { source: 'Google', count: 6000, percentage: 39 },
                { source: 'Social Media', count: 2500, percentage: 16 },
                { source: 'Referral', count: 1920, percentage: 13 }
            ],
            deviceBreakdown: [
                { device: 'Desktop', count: 9000, percentage: 58 },
                { device: 'Mobile', count: 5200, percentage: 34 },
                { device: 'Tablet', count: 1220, percentage: 8 }
            ],
            dailyViews: [
                { date: 'Mon', views: 2100 },
                { date: 'Tue', views: 2400 },
                { date: 'Wed', views: 1800 },
                { date: 'Thu', views: 2900 },
                { date: 'Fri', views: 3200 },
                { date: 'Sat', views: 2100 },
                { date: 'Sun', views: 1820 }
            ],
            leadsSource: [
                { source: 'Contact Form', count: 180 },
                { source: 'Phone', count: 95 },
                { source: 'Chatbot', count: 67 }
            ],
            conversionFunnel: [
                { stage: 'Visitor', count: 15420 },
                { stage: 'Lead', count: 342 },
                { stage: 'Opportunity', count: 85 },
                { stage: 'Customer', count: 34 }
            ]
        };

        res.json({
            success: true,
            data: analytics,
            generatedAt: new Date()
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Time Period Analytics
router.get('/period/:period', async (req, res) => {
    try {
        const { period } = req.params; // daily, weekly, monthly, yearly

        const periodAnalytics = {
            period: period,
            visitors: 15420,
            leads: 342,
            revenue: 1250000,
            avgSessionDuration: '3:45',
            bounceRate: 32.5,
            topCountries: [
                { country: 'India', visits: 12000, percentage: 78 },
                { country: 'USA', visits: 2100, percentage: 14 },
                { country: 'UK', visits: 1000, percentage: 6 },
                { country: 'Canada', visits: 320, percentage: 2 }
            ]
        };

        res.json({
            success: true,
            data: periodAnalytics
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Lead Analytics
router.get('/leads', async (req, res) => {
    try {
        const leadAnalytics = {
            totalLeads: 342,
            newLeads: 45,
            convertedLeads: 34,
            conversionRate: 9.94,
            avgLeadValue: 36765,
            leadSources: [
                { source: 'Contact Form', leads: 180, conversion: 12 },
                { source: 'Chatbot', leads: 95, conversion: 8 },
                { source: 'Phone', leads: 67, conversion: 14 }
            ],
            leadQuality: [
                { quality: 'Hot', count: 34, percentage: 10 },
                { quality: 'Warm', count: 102, percentage: 30 },
                { quality: 'Cold', count: 206, percentage: 60 }
            ],
            leadsByService: [
                { service: 'Website Development', leads: 120 },
                { service: 'Mobile App', leads: 85 },
                { service: 'AI/ML Solutions', leads: 67 },
                { service: 'E-commerce', leads: 70 }
            ]
        };

        res.json({
            success: true,
            data: leadAnalytics
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Revenue Analytics
router.get('/revenue', async (req, res) => {
    try {
        const revenueAnalytics = {
            totalRevenue: 1250000,
            monthlyRevenue: 312500,
            avgContractValue: 36765,
            revenueByService: [
                { service: 'Website Development', revenue: 450000, percentage: 36 },
                { service: 'Mobile App', revenue: 380000, percentage: 30 },
                { service: 'AI/ML Solutions', revenue: 250000, percentage: 20 },
                { service: 'E-commerce', revenue: 170000, percentage: 14 }
            ],
            monthlyTrend: [
                { month: 'Jan', revenue: 280000 },
                { month: 'Feb', revenue: 295000 },
                { month: 'Mar', revenue: 312500 },
                { month: 'Apr', revenue: 328000 },
                { month: 'May', revenue: 340000 },
                { month: 'Jun', revenue: 355000 }
            ],
            topCustomers: [
                { name: 'Tech Corp India', revenue: 250000 },
                { name: 'E-commerce Inc', revenue: 180000 },
                { name: 'StartUp Ventures', revenue: 150000 },
                { name: 'Digital Solutions Ltd', revenue: 140000 }
            ]
        };

        res.json({
            success: true,
            data: revenueAnalytics
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
