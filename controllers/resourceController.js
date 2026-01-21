const Resource = require('../models/Resource');
const multer = require('multer');
const path = require('path');

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb('Error: Images & PDFs Only!');
  }
}).single('file');

// Create resource (with file)
exports.createResource = (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err });

    try {
      const { title, description } = req.body;

      const resource = new Resource({
        title,
        description,
        file: req.file ? `/uploads/${req.file.filename}` : null,
        uploadedBy: req.user.id
      });

      await resource.save();
      res.status(201).json(resource);
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  });
};

// Get all
exports.getAllResources = async (req, res) => {
  try {
    const resources = await Resource.find().populate('uploadedBy', 'name email');
    res.json(resources);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Get one
exports.getResourceById = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id).populate('uploadedBy', 'name email');
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Update all fields (PUT)
exports.updateResource = async (req, res) => {
  try {
    let resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Not found' });

    // Only owner or admin
    if (resource.uploadedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    resource = await Resource.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Partial update - status (PATCH)
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const resource = await Resource.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!resource) return res.status(404).json({ message: 'Not found' });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete
exports.deleteResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Not found' });

    if (resource.uploadedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await resource.deleteOne();
    res.json({ message: 'Resource removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Search by name (partial)
exports.searchResources = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return res.status(400).json({ message: 'Name query required' });

    const resources = await Resource.find({
      title: { $regex: name, $options: 'i' }
    }).populate('uploadedBy', 'name email');

    res.json(resources);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};