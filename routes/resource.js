const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const admin = require('../middleware/admin'); // optional

const {
  createResource,
  getAllResources,
  getResourceById,
  updateResource,
  updateStatus,
  deleteResource,
  searchResources
} = require('../controllers/resourceController');

router.route('/')
  .post(protect, createResource)
  .get(getAllResources);

router.get('/search', searchResources);

router.route('/:id')
  .get(getResourceById)
  .put(protect, updateResource)
  .delete(protect, deleteResource);

router.patch('/:id/status', protect, updateStatus); // admin only করতে চাইলে → protect, admin, updateStatus

module.exports = router;