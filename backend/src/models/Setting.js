const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  allowedEmailDomains: { type: [String], default: [] },
  // Event categories (topics). Not the organisation category. See services/eventCategories.js.
  eventCategories: {
    type: [
      new mongoose.Schema(
        { key: { type: String, required: true }, name: { type: String, required: true }, isActive: { type: Boolean, default: true } },
        { _id: false }
      ),
    ],
    default: [],
  },
  eventTypes: {
    society: { type: [String], default: [] },
    school: { type: [String], default: [] },
    department: { type: [String], default: [] },
  },
});

module.exports = mongoose.model('Setting', settingsSchema);