const Idiom = require('../models/Idiom');
const User = require('../models/User');
const UserRememberedIdioms = require('../models/rememberedIdioms');
const mongoose = require('mongoose'); // Add this line to import mongoose

exports.addIdiom = async (req, res) => {
    try {
        const { phrase, meaning, example } = req.body;
        
        const newIdiom = new Idiom({
            user: req.user.id,
            phrase,
            meaning,
            example
        });

        const idiom = await newIdiom.save();
        res.status(201).json(idiom);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getIdioms = async (req, res) => {
  console.log('Received request for idioms');
    try {
        // Extract query parameters
        const { 
            search = '', 
            category = 'all', 
            difficulty = 'all', 
            type = 'all', 
            page = 1, 
            limit = 100
        } = req.query;

        // Build query object dynamically
        const query = {};

        // Search across phrase and meaning
        if (search) {
            const searchTerms = search.split(',').map(term => term.trim()).filter(term => term.length > 0);
            query.$or = searchTerms.flatMap(term => [
                { phrase: { $regex: term, $options: 'i' } },
                { meaning: { $regex: term, $options: 'i' } }
            ]);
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
            .select('-__v') // Exclude version key populate user details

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
};

exports.getUserIdioms = async (req, res) => {
  console.log('Received getUserIdioms request', {
    user: req.user ? req.user._id : 'Not authenticated',
    query: req.query
  });

  try {
    // Extract query parameters
    const { 
      search = '', 
      category = 'all', 
      difficulty = 'all', 
      type = 'all', 
      page = 1, 
      limit = 10,
      premiumOnly = false
    } = req.query;

    // Build query object dynamically
    const query = {};

    // Search across phrase and meaning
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
    if (category !== 'all') {
      query.category = category;
    }

    // Difficulty filtering
    if (difficulty !== 'all') {
      query.difficulty = difficulty;
    }

    // Type filtering
    if (type !== 'all') {
      query.type = type;
    }

    // Premium filtering
    if (premiumOnly === 'true') {
      query.isPremium = true;
    }

    // Pagination
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Fetch idioms with pagination
    const idioms = await Idiom.find(query)
      .skip(skip)
      .limit(limitNumber)
      .select('-__v') // Exclude version key
      .lean(); // Convert to plain JavaScript object for modification

    console.log('Base idioms fetched', {
      count: idioms.length,
      query
    });

    // If user is authenticated, add remembered status to each idiom
    if (req.user) {
      try {
        // Find remembered idiom IDs for this user
        const rememberedIdiomDocs = await UserRememberedIdioms.find({ 
          userId: req.user._id, 
          remembered: true 
        }).select('idiomId');
        
        const rememberedIdiomIds = rememberedIdiomDocs.map(doc => doc.idiomId.toString());
        
        console.log('Remembered idiom IDs', {
          userId: req.user._id,
          rememberedCount: rememberedIdiomIds.length
        });
        
        // Add remembered flag to each idiom
        idioms.forEach(idiom => {
          idiom.remembered = rememberedIdiomIds.includes(idiom._id.toString());
        });
      } catch (rememberError) {
        console.error('Error fetching remembered idioms', {
          userId: req.user._id,
          error: rememberError.message
        });
        // If there's an error, default to not remembered
        idioms.forEach(idiom => {
          idiom.remembered = false;
        });
      }
    } else {
      // For non-logged-in users, set all idioms as not remembered
      idioms.forEach(idiom => {
        idiom.remembered = false;
      });
    }

    // Count total matching documents for pagination
    const total = await Idiom.countDocuments(query);

    const response = {
      data: idioms,
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / limitNumber)
    };

    // console.log('Final getUserIdioms response', {
    //   idiomCount: response.data.length,
    //   total: response.total,
    //   page: response.page,
    //   totalPages: response.totalPages
    // });

    res.status(200).json(response);

  } catch (error) {
    console.error('Error in getUserIdioms', {
      message: error.message,
      stack: error.stack,
      query: req.query
    });

    res.status(500).json({ 
      message: 'Failed to fetch user idioms', 
      error: error.message 
    });
  }
};

exports.updateIdiom = async (req, res) => {
    try {
        const { phrase, meaning, example } = req.body;
        
        const idiom = await Idiom.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id },
            { phrase, meaning, example },
            { new: true, runValidators: true }
        );

        if (!idiom) {
            return res.status(404).json({ message: 'Idiom not found' });
        }

        res.json(idiom);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.deleteIdiom = async (req, res) => {
    try {
        const idiom = await Idiom.findOneAndDelete({ 
            _id: req.params.id, 
            user: req.user.id 
        });

        if (!idiom) {
            return res.status(404).json({ message: 'Idiom not found' });
        }

        res.json({ message: 'Idiom removed' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.toggleRememberedIdiom = async (req, res) => {
  try {
    const { idiomId, remembered } = req.body;

    // Validate idiomId
    if (!idiomId) {
      return res.status(400).json({ 
        status: 'error',
        statusCode: 400,
        message: 'Idiom ID is required' 
      });
    }

    // Check if idiomId is a valid MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(idiomId)) {
      return res.status(400).json({ 
        status: 'error',
        statusCode: 400,
        message: 'Invalid idiom ID format' 
      });
    }

    // Validate user ID (assuming it comes from authentication)
    if (!req.user || !req.user.id) {
      return res.status(401).json({ 
        status: 'error',
        statusCode: 401,
        message: 'User authentication required' 
      });
    }

    const userId = req.user.id;

    // Check if the idiom exists
    const idiom = await Idiom.findById(idiomId);
    if (!idiom) {
      return res.status(404).json({ 
        status: 'error',
        statusCode: 404,
        message: 'Idiom not found' 
      });
    }

    // Find or create a remembered idiom record
    let rememberedIdiom = await UserRememberedIdioms.findOne({ 
      userId, 
      idiomId 
    });

    try {
      if (rememberedIdiom) {
        // If 'remembered' is explicitly provided, use that value
        // Otherwise, toggle the current status
        rememberedIdiom.remembered = remembered !== undefined 
          ? remembered 
          : !rememberedIdiom.remembered;
        
        console.log('Updating existing remembered idiom:', {
          userId,
          idiomId,
          remembered: rememberedIdiom.remembered
        });
        
        await rememberedIdiom.save();
      } else {
        // Create a new remembered idiom record
        rememberedIdiom = new UserRememberedIdioms({
          userId,
          idiomId,
          remembered: remembered !== undefined ? remembered : true
        });
        
        console.log('Creating new remembered idiom:', {
          userId,
          idiomId,
          remembered: rememberedIdiom.remembered
        });
        
        await rememberedIdiom.save();
      }
    } catch (saveError) {
      console.error('Error saving remembered idiom:', {
        error: saveError.message,
        errorName: saveError.name,
        errorDetails: saveError
      });

      // Check for unique constraint violation
      if (saveError.code === 11000) {
        return res.status(409).json({
          status: 'error',
          statusCode: 409,
          message: 'Idiom already remembered for this user',
          error: saveError.message
        });
      }

      return res.status(500).json({
        status: 'error',
        statusCode: 500,
        message: 'Failed to save remembered idiom',
        error: saveError.message
      });
    }

    res.status(200).json({ 
      status: 'success',
      message: 'Idiom remembered status updated', 
      remembered: rememberedIdiom.remembered 
    });
  } catch (error) {
    console.error('Error toggling remembered idiom:', error);
    res.status(500).json({ 
      status: 'error',
      statusCode: 500,
      message: 'Failed to toggle remembered idiom', 
      error: error.message 
    });
  }
};

exports.handleRememberedIdioms = async (req, res, next) => {
  try {
    return await this.toggleRememberedIdiom(req, res);
  } catch (error) {
    next(error);
  }
};
