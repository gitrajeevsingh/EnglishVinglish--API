const Vocabulary = require('../models/Vocabulary');

exports.addVocabulary = async (req, res) => {
    try {
        const { word, meaning, example } = req.body;
        
        const newVocabulary = new Vocabulary({
            user: req.user.id,
            word,
            meaning,
            example
        });

        const vocabulary = await newVocabulary.save();
        res.status(201).json(vocabulary);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getUserVocabulary = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 8;
        const skip = (page - 1) * limit;

        const totalVocabularies = await Vocabulary.countDocuments({ user: req.user.id });
        const vocabularies = await Vocabulary.find({ user: req.user.id })
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 });

        res.json({
            words: vocabularies,
            currentPage: page,
            totalPages: Math.ceil(totalVocabularies / limit)
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateVocabulary = async (req, res) => {
    try {
        const { word, meaning, example } = req.body;
        
        const vocabulary = await Vocabulary.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id },
            { word, meaning, example },
            { new: true, runValidators: true }
        );

        if (!vocabulary) {
            return res.status(404).json({ message: 'Vocabulary not found' });
        }

        res.json(vocabulary);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.deleteVocabulary = async (req, res) => {
    try {
        const vocabulary = await Vocabulary.findOneAndDelete({ 
            _id: req.params.id, 
            user: req.user.id 
        });

        if (!vocabulary) {
            return res.status(404).json({ message: 'Vocabulary not found' });
        }

        res.json({ message: 'Vocabulary removed' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};