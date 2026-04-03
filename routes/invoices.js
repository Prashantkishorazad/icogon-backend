const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Invoice Model
const invoiceSchema = {
    invoiceNumber: String,
    clientName: String,
    clientEmail: String,
    clientPhone: String,
    clientAddress: String,
    projectName: String,
    description: String,
    amount: Number,
    tax: Number,
    total: Number,
    status: String,
    issueDate: Date,
    dueDate: Date,
    items: Array
};

// Generate Invoice
router.post('/generate', async (req, res) => {
    try {
        const {
            invoiceNumber,
            clientName,
            clientEmail,
            projectName,
            amount,
            tax,
            items,
            dueDate
        } = req.body;

        const total = amount + (tax || 0);
        const fileName = `invoice_${invoiceNumber}.pdf`;
        const filePath = path.join(__dirname, `../../invoices/${fileName}`);

        // Create invoices directory if it doesn't exist
        if (!fs.existsSync(path.dirname(filePath))) {
            fs.mkdirSync(path.dirname(filePath), { recursive: true });
        }

        // Create PDF document
        const doc = new PDFDocument({ margin: 50 });
        const stream = fs.createWriteStream(filePath);

        doc.pipe(stream);

        // Company Header
        doc.fontSize(24)
            .font('Helvetica-Bold')
            .text('ICOGON PRIVATE LIMITED', 50, 50);

        doc.fontSize(10)
            .font('Helvetica')
            .text('123, Tech Park, Bangalore, India', 50, 80)
            .text('Email: info@icogon.com', 50, 95)
            .text('Phone: +91 98765 43210', 50, 110);

        // Invoice Title
        doc.fontSize(20)
            .font('Helvetica-Bold')
            .text('INVOICE', 400, 50);

        // Invoice Details
        doc.fontSize(10)
            .font('Helvetica')
            .text(`Invoice #: ${invoiceNumber}`, 400, 80)
            .text(`Date: ${new Date().toLocaleDateString()}`, 400, 95)
            .text(`Due Date: ${new Date(dueDate).toLocaleDateString()}`, 400, 110);

        // Client Details
        doc.fontSize(12)
            .font('Helvetica-Bold')
            .text('Bill To:', 50, 160);

        doc.fontSize(10)
            .font('Helvetica')
            .text(clientName, 50, 180)
            .text(clientEmail, 50, 195);

        // Project Details
        doc.fontSize(12)
            .font('Helvetica-Bold')
            .text('Project:', 50, 240);

        doc.fontSize(10)
            .font('Helvetica')
            .text(projectName, 50, 260);

        // Items Table
        const tableTop = 310;
        const col1 = 50;
        const col2 = 300;
        const col3 = 450;

        doc.fontSize(11)
            .font('Helvetica-Bold')
            .text('Description', col1, tableTop)
            .text('Amount', col2, tableTop)
            .text('Total', col3, tableTop);

        // Draw line
        doc.moveTo(col1, tableTop + 15)
            .lineTo(550, tableTop + 15)
            .stroke();

        let yPosition = tableTop + 30;

        // Items
        if (items && items.length > 0) {
            items.forEach(item => {
                doc.fontSize(10)
                    .font('Helvetica')
                    .text(item.description, col1, yPosition)
                    .text(`₹${item.amount}`, col2, yPosition)
                    .text(`₹${item.total}`, col3, yPosition);
                yPosition += 30;
            });
        } else {
            doc.text(projectName, col1, yPosition);
            yPosition += 30;
        }

        // Summary Section
        yPosition += 20;
        doc.moveTo(col1, yPosition)
            .lineTo(550, yPosition)
            .stroke();

        yPosition += 20;

        doc.fontSize(10)
            .font('Helvetica')
            .text('Subtotal:', 350, yPosition)
            .text(`₹${amount}`, 450, yPosition);

        yPosition += 20;

        if (tax > 0) {
            doc.text('Tax (18%):', 350, yPosition)
                .text(`₹${tax}`, 450, yPosition);
            yPosition += 20;
        }

        doc.font('Helvetica-Bold')
            .text('Total Amount Due:', 350, yPosition)
            .text(`₹${total}`, 450, yPosition);

        // Terms
        yPosition += 60;
        doc.fontSize(9)
            .font('Helvetica')
            .text('Terms & Conditions:', 50, yPosition)
            .text('Payment must be received within 30 days of invoice date.', 50, yPosition + 20)
            .text('Please make payment to the specified bank account.', 50, yPosition + 35)
            .text('For any queries, contact: accounts@icogon.com', 50, yPosition + 50);

        // Footer
        doc.fontSize(8)
            .text('Thank you for your business!', 50, 750, { align: 'center' });

        doc.end();

        stream.on('finish', () => {
            res.json({
                success: true,
                message: 'Invoice generated successfully',
                fileName: fileName,
                downloadUrl: `/invoices/${fileName}`,
                invoiceNumber: invoiceNumber,
                amount: total
            });
        });

        stream.on('error', (err) => {
            throw err;
        });
    } catch (error) {
        console.error('Error generating invoice:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating invoice',
            error: error.message
        });
    }
});

// Download Invoice
router.get('/download/:fileName', (req, res) => {
    try {
        const filePath = path.join(__dirname, `../../invoices/${req.params.fileName}`);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'Invoice not found' });
        }

        res.download(filePath);
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error downloading invoice',
            error: error.message
        });
    }
});

// List Invoices
router.get('/', async (req, res) => {
    try {
        const invoicePath = path.join(__dirname, '../../invoices');
        
        if (!fs.existsSync(invoicePath)) {
            return res.json({ invoices: [] });
        }

        const files = fs.readdirSync(invoicePath);
        const invoices = files.filter(f => f.endsWith('.pdf'));

        res.json({
            success: true,
            count: invoices.length,
            invoices: invoices
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error listing invoices',
            error: error.message
        });
    }
});

module.exports = router;
