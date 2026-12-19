const mongoose = require('mongoose');

const KhataGroupSchema = new mongoose.Schema({
  groupName: { type: String, required: true },
  groupDescription: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // ⚙️ रूम टाइप: TRIP (ट्रिप), GENERAL (फ्लैट/दोस्त), BUSINESS (दुकानदार-कस्टमर)
  groupType: { type: String, enum: ['TRIP', 'GENERAL', 'BUSINESS'], default: 'GENERAL' },
  
  members: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    isAdmin: { type: Boolean, default: false }
  }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('KhataGroup', KhataGroupSchema);