const express = require('express');
const router = express.Router();

// UPI Payment Handler
const UPI_ID = process.env.UPI_ID || 'prashantkishorazad@ybl';
const PAYMENT_METHOD = process.env.PAYMENT_METHOD || 'UPI';

// Create Payment Order (UPI)
router.post('/create-order', async (req, res) => {
    try {
        const { amount, planId, userId, description } = req.body;

        // Generate UPI payment string
        const upiString = `upi://pay?pa=${UPI_ID}&pn=ICOGON&am=${amount}&tr=TXN${Date.now()}&tn=${description || 'ICOGON Payment'}`;

        res.json({
            success: true,
            orderId: `TXN${Date.now()}`,
            amount: amount,
            currency: 'INR',
            paymentMethod: 'UPI',
            upiId: UPI_ID,
            upiString: upiString,
            qrData: generateUPIQR(UPI_ID, amount, description),
            instructions: [
                `1. Open your UPI app (Google Pay, PhonePe, Paytm, etc.)`,
                `2. Use UPI ID: ${UPI_ID}`,
                `3. Send amount: ₹${amount}`,
                `4. After payment, confirm here`,
                `Note: Transaction ID will be: TXN${Date.now()}`
            ]
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating payment order',
            error: error.message
        });
    }
});

// Verify Payment (Manual for UPI)
router.post('/verify-payment', async (req, res) => {
    try {
        const { transactionId, orderId, userId, amount, status } = req.body;

        // For UPI, verification is manual
        // In production, you would check with your bank or use a payment aggregator
        
        res.json({
            success: true,
            message: 'Payment marked as received',
            transactionId: transactionId,
            orderId: orderId,
            userId: userId,
            amount: amount,
            status: status || 'completed',
            verifiedAt: new Date(),
            note: 'Please confirm payment in your bank account'
        });
    } catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying payment',
            error: error.message
        });
    }
});

// Get Payment Status
router.get('/payment/:transactionId', async (req, res) => {
    try {
        res.json({
            success: true,
            transactionId: req.params.transactionId,
            status: 'pending',
            message: 'Please confirm payment in your bank'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching payment',
            error: error.message
        });
    }
});

// Generate UPI QR Code Data
function generateUPIQR(upiId, amount, description) {
    // UPI format for QR code
    return `upi://pay?pa=${upiId}&pn=${encodeURIComponent('ICOGON')}&am=${amount}&tr=${Date.now()}&tn=${encodeURIComponent(description || 'Payment')}`;
}

// Get UPI Payment Instructions
router.get('/upi-instructions', (req, res) => {
    res.json({
        success: true,
        upiId: UPI_ID,
        instructions: [
            'Open your UPI app (Google Pay, PhonePe, Paytm, BHIM, Mobikwik)',
            `Enter UPI ID: ${UPI_ID}`,
            'Enter amount',
            'Complete the payment',
            'Share transaction ID with us'
        ],
        supportedApps: [
            'Google Pay',
            'PhonePe',
            'Paytm',
            'BHIM',
            'Mobikwik',
            'Amazon Pay',
            'WhatsApp Pay'
        ]
    });
});

module.exports = router;
