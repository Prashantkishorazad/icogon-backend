const express = require('express');
const Project = require('../models/Project');
const router = express.Router();

// Get all projects for a user
router.get('/:userId', async (req, res) => {
    try {
        const projects = await Project.find({
            $or: [
                { client: req.params.userId },
                { team: req.params.userId }
            ]
        }).populate('client').populate('team');

        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching projects', error: error.message });
    }
});

// Create new project
router.post('/', async (req, res) => {
    try {
        const { title, description, client, service, budget, endDate } = req.body;

        const project = new Project({
            title,
            description,
            client,
            service,
            budget,
            timeline: {
                startDate: new Date(),
                endDate: new Date(endDate)
            }
        });

        await project.save();
        res.status(201).json(project);
    } catch (error) {
        res.status(500).json({ message: 'Error creating project', error: error.message });
    }
});

// Update project status
router.patch('/:id/status', async (req, res) => {
    try {
        const { status, progress } = req.body;
        const project = await Project.findByIdAndUpdate(
            req.params.id,
            { status, progress },
            { new: true }
        );
        res.json(project);
    } catch (error) {
        res.status(500).json({ message: 'Error updating project', error: error.message });
    }
});

// Add feedback to project
router.post('/:id/feedback', async (req, res) => {
    try {
        const { userId, comment, rating } = req.body;
        const project = await Project.findByIdAndUpdate(
            req.params.id,
            {
                $push: {
                    feedback: {
                        user: userId,
                        comment,
                        rating
                    }
                }
            },
            { new: true }
        );
        res.json(project);
    } catch (error) {
        res.status(500).json({ message: 'Error adding feedback', error: error.message });
    }
});

module.exports = router;
