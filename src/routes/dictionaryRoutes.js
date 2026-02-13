const express = require('express');
const router = express.Router();
const { MongoClient, ObjectId } = require('mongodb');
const mongoose = require('mongoose');

// Middleware to validate MongoDB connection and log all requests
const validateMongoConnection = (req, res, next) => {
  console.log('Dictionary Route Middleware - Full Request Details:', {
    method: req.method,
    path: req.path,
    query: req.query,
    body: req.body,
    headers: req.headers
  });

  if (mongoose.connection.readyState !== 1) {
    console.error('MongoDB Connection Error', {
      readyState: mongoose.connection.readyState,
      connectionStates: {
        0: 'Disconnected',
        1: 'Connected',
        2: 'Connecting',
        3: 'Disconnecting'
      }
    });
    return res.status(500).json({ 
      message: 'Database connection is not established', 
      connectionState: mongoose.connection.readyState 
    });
  }
  next();
};

// Autocomplete route
router.get('/autocomplete', validateMongoConnection, async (req, res) => {
  const { query, limit = 5 } = req.query;
  
  console.log('Autocomplete Request:', { 
    query, 
    limit,
    timestamp: new Date().toISOString(),
    requestDetails: {
      method: req.method,
      headers: req.headers
    }
  });

  // Validate input parameters
  if (!query) {
    console.warn('Autocomplete request with missing query');
    return res.status(400).json({ 
      message: 'Query parameter is required', 
      suggestions: [],
      error: true
    });
  }

  const sanitizedQuery = query.toString().trim();
  const sanitizedLimit = Math.min(Number(limit), 10); // Max 10 suggestions

  if (sanitizedQuery.length < 2) {
    console.log('Query too short for autocomplete', { 
      queryLength: sanitizedQuery.length 
    });
    return res.json({ 
      suggestions: [],
      meta: {
        queryLength: sanitizedQuery.length,
        message: 'Query too short'
      }
    });
  }

  let client;
  try {
    client = await MongoClient.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    const database = client.db('englishVinglish');
    const dictionaryCollection = database.collection('dictionary');

    // Ensure text index exists for efficient searching
    await dictionaryCollection.createIndex({ word: 'text' }, { 
      background: true,
      unique: false 
    });

    // Find words that start with the query, case-insensitive
    const suggestions = await dictionaryCollection
      .find({ 
        word: { 
          $regex: `^${sanitizedQuery}`, 
          $options: 'i' 
        } 
      })
      .project({ word: 1 }) // Only return word field
      .limit(sanitizedLimit)
      .toArray();

    // Close the client connection
    if (client) {
      await client.close();
    }
    
    const wordSuggestions = suggestions.map(item => item.word);
    
    console.log(`Autocomplete Suggestions:`, { 
      totalSuggestions: wordSuggestions.length,
      suggestions: wordSuggestions
    });

    res.json({ 
      suggestions: wordSuggestions,
      meta: {
        query: sanitizedQuery,
        limit: sanitizedLimit,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Autocomplete Error:', {
      message: error.message,
      stack: error.stack,
      query: sanitizedQuery
    });

    // Ensure client is closed in case of error
    if (client) {
      try {
        await client.close();
      } catch (closeError) {
        console.error('Error closing MongoDB client:', closeError);
      }
    }

    res.status(500).json({ 
      message: 'Autocomplete search failed', 
      error: {
        message: error.message,
        details: error.toString()
      },
      suggestions: []
    });
  }
});

// Existing search route (previous implementation)
router.get('/search', validateMongoConnection, async (req, res) => {
  const { query, partOfSpeech, limit = 10, page = 1 } = req.query;
  
  console.log('Dictionary Search Request:', { query, partOfSpeech, limit, page });

  try {
    const client = await MongoClient.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    const database = client.db('englishVinglish');
    const dictionaryCollection = database.collection('dictionary');

    // Validate input
    const sanitizedQuery = query ? query.trim() : '';
    const sanitizedPartOfSpeech = partOfSpeech ? partOfSpeech.trim() : '';

    // Build search pipeline
    const searchPipeline = [];
    const matchStage = { $match: {} };

    // Text search across multiple fields
    if (sanitizedQuery) {
      matchStage.$match.$or = [
        { word: { $regex: sanitizedQuery, $options: 'i' } },
        { definition: { $regex: sanitizedQuery, $options: 'i' } }
      ];
    }

    // Part of speech filter
    if (sanitizedPartOfSpeech) {
      matchStage.$match.partOfSpeech = sanitizedPartOfSpeech;
    }

    searchPipeline.push(matchStage);

    // Pagination
    const sanitizedLimit = Math.min(Number(limit), 50); // Max 50 results
    const sanitizedPage = Math.max(Number(page), 1);
    const skipCount = (sanitizedPage - 1) * sanitizedLimit;

    searchPipeline.push(
      { $skip: skipCount },
      { $limit: sanitizedLimit }
    );

    // Execute search
    const results = await dictionaryCollection.aggregate(searchPipeline).toArray();
    
    // Get total count for pagination
    const totalCount = await dictionaryCollection.countDocuments(matchStage.$match);

    client.close();
    
    console.log(`Dictionary Search Results: ${results.length} found`);

    res.json({
      results,
      pagination: {
        currentPage: sanitizedPage,
        totalPages: Math.ceil(totalCount / sanitizedLimit),
        totalResults: totalCount
      }
    });
  } catch (error) {
    console.error('Dictionary Search Error:', error);
    res.status(500).json({ 
      message: 'Dictionary search failed', 
      error: error.message,
      details: error.toString()
    });
  }
});

// Get random word of the day
router.get('/word-of-the-day', validateMongoConnection, async (req, res) => {
  try {
    const client = await MongoClient.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    const database = client.db('englishVinglish');
    const dictionaryCollection = database.collection('dictionary');

    // Get a random word
    const randomWord = await dictionaryCollection.aggregate([
      { $sample: { size: 1 } }
    ]).toArray();

    client.close();
    
    console.log('Word of the Day:', randomWord[0]?.word);

    res.json(randomWord[0] || null);
  } catch (error) {
    console.error('Word of the Day Error:', error);
    res.status(500).json({ 
      message: 'Could not fetch word of the day', 
      error: error.message 
    });
  }
});

module.exports = router;