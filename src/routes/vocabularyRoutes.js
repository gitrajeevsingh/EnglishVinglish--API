const express = require('express');
const router = express.Router();
const { 
    addVocabulary, 
    getUserVocabulary, 
    updateVocabulary, 
    deleteVocabulary 
} = require('../controllers/vocabularyController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.post('/', authMiddleware, addVocabulary);
router.get('/', authMiddleware, getUserVocabulary);
router.put('/:id', authMiddleware, updateVocabulary);
router.delete('/:id', authMiddleware, deleteVocabulary);

module.exports = router;