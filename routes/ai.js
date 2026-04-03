// Advanced AI Features - ML, Resume Analyzer, Recommendations
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

// AI TEXT ANALYSIS - Sentiment Analysis & Intent Detection
const analyzeText = (text) => {
  const positiveWords = ['good', 'great', 'excellent', 'amazing', 'love', 'awesome', 'perfect', 'happy', 'satisfied'];
  const negativeWords = ['bad', 'poor', 'terrible', 'hate', 'worst', 'horrible', 'sad', 'angry', 'disappointed'];
  
  const lowerText = text.toLowerCase();
  const positiveScore = positiveWords.filter(word => lowerText.includes(word)).length;
  const negativeScore = negativeWords.filter(word => lowerText.includes(word)).length;
  
  let sentiment = 'neutral';
  if (positiveScore > negativeScore) sentiment = 'positive';
  if (negativeScore > positiveScore) sentiment = 'negative';
  
  return {
    sentiment,
    confidence: Math.abs(positiveScore - negativeScore) / (positiveScore + negativeScore + 1),
    keywords: text.match(/\b[a-z]{4,}\b/gi) || []
  };
};

// RESUME ANALYZER
router.post('/resume/analyze',
  body('resume').trim().notEmpty(),
  body('position').trim().notEmpty(),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const resume = req.body.resume.toLowerCase();
      const position = req.body.position.toLowerCase();
      
      // Extract key information
      const skills = [];
      const skillKeywords = ['javascript', 'python', 'react', 'node', 'mongodb', 'sql', 'aws', 'docker', 'git', 'html', 'css', 'java', 'c++'];
      skillKeywords.forEach(skill => {
        if (resume.includes(skill)) {
          skills.push(skill);
        }
      });
      
      // Calculate match score
      let matchScore = 0;
      if (resume.includes('experience') || resume.includes('worked')) matchScore += 15;
      if (resume.includes('project')) matchScore += 10;
      if (resume.includes('team')) matchScore += 10;
      if (resume.includes('lead') || resume.includes('manager')) matchScore += 15;
      if (skills.length > 0) matchScore += Math.min(skills.length * 5, 35);
      matchScore = Math.min(matchScore, 100);
      
      // Recommendation
      let recommendation = 'Consider for interview';
      if (matchScore >= 75) recommendation = 'Highly recommended';
      else if (matchScore < 40) recommendation = 'Not a good match';
      
      // Grade
      let grade = 'C';
      if (matchScore >= 80) grade = 'A';
      else if (matchScore >= 60) grade = 'B';
      
      res.json({
        success: true,
        data: {
          matchScore,
          grade,
          recommendation,
          skills: [...new Set(skills)],
          analysis: {
            hasExperience: resume.includes('experience') || resume.includes('worked'),
            hasProjects: resume.includes('project'),
            hasTeamExperience: resume.includes('team'),
            hasLeadershipExperience: resume.includes('lead') || resume.includes('manager'),
            skillCount: skills.length
          }
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// PRODUCT RECOMMENDATION ENGINE
router.post('/recommendations/products',
  body('userHistory').isArray(),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const userHistory = req.body.userHistory; // array of service IDs viewed
      
      // Service catalog with relationships
      const services = {
        'website': { name: 'Website Development', relatedTo: ['seo', 'ui-ux', 'maintenance'] },
        'mobile-app': { name: 'Mobile App Development', relatedTo: ['backend', 'ui-ux', 'cloud'] },
        'ai-ml': { name: 'AI/ML Solutions', relatedTo: ['data-analytics', 'backend', 'cloud'] },
        'seo': { name: 'SEO Services', relatedTo: ['website', 'content', 'analytics'] },
        'ui-ux': { name: 'UI/UX Design', relatedTo: ['website', 'mobile-app', 'branding'] },
        'backend': { name: 'Backend Development', relatedTo: ['mobile-app', 'ai-ml', 'cloud'] },
        'cloud': { name: 'Cloud Solutions', relatedTo: ['backend', 'ai-ml', 'maintenance'] },
        'maintenance': { name: 'Support & Maintenance', relatedTo: ['website', 'mobile-app', 'cloud'] }
      };
      
      // Find related services
      const recommended = new Set();
      userHistory.forEach(serviceId => {
        if (services[serviceId]) {
          services[serviceId].relatedTo.forEach(related => {
            if (!userHistory.includes(related)) {
              recommended.add(related);
            }
          });
        }
      });
      
      const recommendations = Array.from(recommended)
        .slice(0, 5)
        .map(id => ({
          serviceId: id,
          ...services[id],
          confidence: 0.8 + Math.random() * 0.2
        }));
      
      res.json({
        success: true,
        data: {
          recommendations,
          reason: 'Based on your viewing history'
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// LEAD SCORING AI
router.post('/lead-scoring',
  body('leadData').notEmpty(),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const lead = req.body.leadData;
      let score = 0;
      const factors = {};
      
      // Scoring factors
      if (lead.company) { score += 20; factors.hasCompany = true; }
      if (lead.phone) { score += 15; factors.hasPhone = true; }
      if (lead.email && lead.email.includes('@company.')) { score += 25; factors.corporateEmail = true; }
      if (lead.message && lead.message.length > 100) { score += 20; factors.detailedMessage = true; }
      if (lead.service === 'Website' || lead.service === 'Mobile App') { score += 10; factors.highValueService = true; }
      if (lead.source === 'Organic' || lead.source === 'Referral') { score += 10; factors.qualitySource = true; }
      
      // Contact frequency (simulated)
      const contactScore = Math.min((lead.previousContacts || 0) * 5, 20);
      score += contactScore;
      factors.contactFrequency = contactScore;
      
      score = Math.min(score, 100);
      
      let quality = 'Low';
      if (score >= 70) quality = 'High';
      else if (score >= 40) quality = 'Medium';
      
      let priority = 'Low';
      if (score >= 75) priority = 'Urgent';
      else if (score >= 50) priority = 'Medium';
      
      res.json({
        success: true,
        data: {
          score,
          quality,
          priority,
          factors,
          recommendation: priority === 'Urgent' ? 'Contact immediately' : `Follow up within ${priority === 'Medium' ? '2-3' : '7'} days`
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// CHATBOT AI - Intent & Entity Recognition
router.post('/chatbot/process',
  body('message').trim().notEmpty(),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const message = req.body.message;
      const analysis = analyzeText(message);
      
      // Intent detection
      const intents = {
        'greeting': ['hello', 'hi', 'hey', 'greetings'],
        'pricing': ['price', 'cost', 'fee', 'quote', 'budget'],
        'services': ['service', 'offer', 'do you provide', 'what can you do'],
        'contact': ['contact', 'phone', 'email', 'reach', 'call'],
        'availability': ['available', 'when', 'schedule', 'time'],
        'complaint': ['problem', 'issue', 'bug', 'broken', 'error']
      };
      
      let detectedIntent = 'general';
      Object.keys(intents).forEach(intent => {
        if (intents[intent].some(keyword => message.toLowerCase().includes(keyword))) {
          detectedIntent = intent;
        }
      });
      
      // Response generation
      const responses = {
        'greeting': 'Hello! 👋 How can I help you today?',
        'pricing': 'Our pricing starts from ₹15,000 for websites. Would you like to know more about our plans?',
        'services': 'We provide: Website Development, Mobile Apps, AI/ML Solutions, Digital Transformation, and Startup Support.',
        'contact': 'You can reach us at support@icogon.com or call +91-XXXX-XXXX-XX',
        'availability': 'We are available 24/7! Let me connect you with our team.',
        'complaint': 'I apologize for any inconvenience. Please let us know the details and we\'ll fix it ASAP.',
        'general': 'That\'s interesting! Can you tell me more about what you need?'
      };
      
      res.json({
        success: true,
        data: {
          intent: detectedIntent,
          sentiment: analysis.sentiment,
          confidence: analysis.confidence,
          response: responses[detectedIntent],
          keywords: analysis.keywords.slice(0, 5)
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// PREDICTION - Project Success Rate
router.post('/predict/project-success',
  body('projectData').notEmpty(),
  async (req, res) => {
    try {
      const project = req.body.projectData;
      let successScore = 50;
      
      // Factors
      if (project.budget > 50000) successScore += 15;
      if (project.timeline > 60) successScore += 10;
      if (project.team && project.team.length > 0) successScore += 20;
      if (project.requirements && project.requirements.length > 5) successScore += 10;
      if (project.clientFeedback === 'positive') successScore += 15;
      
      successScore = Math.min(successScore, 95);
      
      const prediction = successScore >= 70 ? 'High Success Probability' : 
                        successScore >= 50 ? 'Moderate Success Probability' :
                        'Needs Improvement';
      
      res.json({
        success: true,
        data: {
          successScore,
          prediction,
          recommendations: [
            'Ensure clear requirement definition',
            'Allocate experienced team members',
            'Schedule regular client checkpoints',
            'Plan buffer time for unexpected issues'
          ]
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// ANOMALY DETECTION - Unusual activity
router.post('/anomaly-detection',
  body('data').notEmpty(),
  async (req, res) => {
    try {
      const data = req.body.data;
      const anomalies = [];
      
      // Example: Detect unusual payment amounts
      if (data.amount && data.amount > 100000) {
        anomalies.push({
          type: 'unusual_amount',
          severity: 'high',
          description: 'Payment amount significantly higher than average'
        });
      }
      
      // Detect suspicious timing
      const hour = new Date().getHours();
      if (hour >= 2 && hour <= 5) {
        anomalies.push({
          type: 'unusual_time',
          severity: 'low',
          description: 'Activity outside business hours'
        });
      }
      
      res.json({
        success: true,
        data: {
          anomalies,
          riskLevel: anomalies.length > 2 ? 'High' : anomalies.length > 0 ? 'Medium' : 'Low',
          requiresReview: anomalies.length > 1
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

module.exports = router;
