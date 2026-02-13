const express = require('express');
const router = express.Router();
const Idiom = require('../models/Idiom');
const mongoose = require('mongoose');
const idiomsController = require('../controllers/idiomsController');
const {
  authMiddleware
  
} = require('../middleware/authMiddleware');
const UserRememberedIdiom = require('../models/rememberedIdioms');

// Existing authenticated routes
router.post('/', authMiddleware, idiomsController.addIdiom);
router.get('/', idiomsController.getIdioms);
router.get('/user', authMiddleware, idiomsController.getUserIdioms);
router.put('/:id', authMiddleware, idiomsController.updateIdiom);
router.delete('/:id', authMiddleware, idiomsController.deleteIdiom);

// New public routes for idiom exploration
router.get('/explore', async (req, res) => {
  try {
    const {
      search,
      category,
      difficulty,
      type,
      page = 1,
      limit = 10,
      featured,
      premiumOnly
    } = req.query;

    const query = {};

    // Search filtering
    if (search) {
      const searchTerms = search.split(',').map(term => term.trim()).filter(term => term.length > 0);
      query.$or = searchTerms.map(term => ({
        $or: [
          { phrase: { $regex: term, $options: 'i' } },
          { meaning: { $regex: term, $options: 'i' } }
        ]
      }));
    }

    // Category filtering
    if (category && category !== 'all') {
      query.category = category;
    }

    // Difficulty filtering
    if (difficulty && difficulty !== 'all') {
      query.difficulty = difficulty;
    }

    // Type filtering
    if (type && type !== 'all') {
      query.type = type;
    }

    // Featured filtering
    if (featured === 'true') {
      query.featured = true;
    }

    // Premium filtering
    if (premiumOnly === 'true') {
      query.isPremium = true;
    }

    // Pagination
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Fetch idioms
    const idioms = await Idiom.find(query)
      .skip(skip)
      .limit(limitNumber)
      .select('-__v')
      .lean();

    // Count total matching documents
    const total = await Idiom.countDocuments(query);

    res.json({
      data: idioms,
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / limitNumber)
    });
  } catch (error) {
    console.error('Error in explore route:', error);
    res.status(500).json({
      message: 'Failed to fetch idioms',
      error: error.message
    });
  }
});

// Routes for remembered idioms
router.post('/remembered', authMiddleware, idiomsController.toggleRememberedIdiom);

// GET Idiom of the Day (public route)
router.get('/daily', async (req, res, next) => {
  try {
    // Check if there are any idioms in the database
    const idiomCount = await Idiom.countDocuments();
    if (idiomCount === 0) {
      console.error('No idioms found in the database');
      const error = new Error('No idioms available. Database is empty.');
      error.statusCode = 404;
      throw error;
    }

    // Randomly select one idiom
    const dailyIdiom = await Idiom.aggregate([
      { $sample: { size: 1 } }
    ]);

    if (dailyIdiom.length === 0) {
      console.log('No idioms found');
      const error = new Error('No idioms found');
      error.statusCode = 404;
      throw error;
    }
    res.json(dailyIdiom[0]);
  } catch (error) {
    next(error);
  }
});

// GET Idiom by ID (public route)
router.get('/:id', async (req, res, next) => {
  try {
    console.log('Received request for idiom ID:', req.params.id);

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.error('Invalid ObjectId:', req.params.id);
      const error = new Error('Invalid idiom ID format');
      error.statusCode = 400;
      error.details = { id: req.params.id };
      throw error;
    }

    const idiom = await Idiom.findById(req.params.id);

    if (!idiom) {
      console.error('Idiom not found:', req.params.id);
      const error = new Error('Idiom not found');
      error.statusCode = 404;
      error.details = { id: req.params.id };
      throw error;
    }

    res.json(idiom);
  } catch (error) {
    next(error);
  }
});

// Generate AI Sentence (placeholder implementation)
router.post('/generate-sentence', async (req, res) => {
  try {
    const { phrase } = req.body;

    // TODO: Implement actual AI sentence generation
    const sentence = `Here's an example sentence using "${phrase}".`;

    res.json({ sentence });
  } catch (error) {
    console.error('Error generating AI sentence:', error);
    res.status(500).json({
      message: 'Error generating AI sentence',
      error: error.message
    });
  }
});

// Toggle Learned Idiom (requires authentication)
router.post('/toggle-learned', authMiddleware, async (req, res) => {
  try {
    const { id } = req.body;
    const userId = req.user._id; // Assuming authMiddleware adds user to request

    // Validate inputs
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid idiom ID' });
    }

    // TODO: Implement actual user learned idioms tracking
    // This might involve updating a user's profile or creating a separate collection
    res.json({
      message: 'Idiom learning status toggled',
      id
    });
  } catch (error) {
    console.error('Error toggling learned idiom:', error);
    res.status(500).json({
      message: 'Error toggling learned idiom',
      error: error.message
    });
  }
});

// Modified route to allow public access to idioms
router.get('/', async (req, res) => {
  try {
    // Extract query parameters
    const {
      search = '',
      category = 'all',
      difficulty = 'all',
      type = 'all',
      page = 1,
      limit = 10
    } = req.query;

    // Build query object dynamically
    const query = {};

    // Search across phrase and meaning
    if (search) {
      query.$or = [
        { phrase: { $regex: search, $options: 'i' } },
        { meaning: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by category if not 'all'
    if (category !== 'all') {
      query.category = category;
    }

    // Filter by difficulty if not 'all'
    if (difficulty !== 'all') {
      query.difficulty = difficulty;
    }

    // Filter by type if not 'all'
    if (type !== 'all') {
      query.type = type;
    }

    // Pagination
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Fetch idioms with pagination
    const idioms = await Idiom.find(query)
      .skip(skip)
      .limit(limitNumber)
      .select('-__v'); // Exclude version key

    // Count total matching documents
    const total = await Idiom.countDocuments(query);

    // Return paginated results
    res.json({
      idioms,
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / limitNumber)
    });
  } catch (error) {
    console.error('Error fetching idioms:', error);
    res.status(500).json({
      message: 'Failed to fetch idioms',
      error: error.message
    });
  }
});

// Get categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await Idiom.distinct('category');
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;