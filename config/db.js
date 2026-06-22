import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { LocalModel } from './dbLocal.js';

dotenv.config();

const isMongo = !!process.env.MONGODB_URI;

export const connectDB = async () => {
  if (isMongo) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('MongoDB Connected successfully.');
    } catch (err) {
      console.error('MongoDB Connection failed:', err.message);
      console.log('Falling back to local file-based database...');
      process.env.MONGODB_URI = ''; // Clear to force local fallback
    }
  } else {
    console.log('No MONGODB_URI found. Running with local JSON-file database fallback (data/db.json).');
  }
};

// ---------------- MONGOOSE SCHEMAS & MODELS ----------------
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'host', 'security'], required: true },
  department: { type: String, default: '' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const passSchema = new mongoose.Schema({
  visitorName: { type: String, required: true },
  visitorEmail: { type: String, required: true },
  visitorPhone: { type: String, required: true },
  visitorCompany: { type: String, default: '' },
  hostId: { type: String, required: true }, // Store as string for unified API compatibility
  purpose: { type: String, required: true },
  scheduledDate: { type: Date, required: true },
  scheduledTime: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected', 'checked-in', 'checked-out', 'expired'], 
    default: 'pending' 
  },
  passCode: { type: String, required: true, unique: true },
  checkInTime: { type: Date },
  checkOutTime: { type: Date },
  checkedInBy: { type: String },
  checkedOutBy: { type: String }
}, { timestamps: true });

let MongoUser;
let MongoPass;

if (isMongo) {
  MongoUser = mongoose.models.User || mongoose.model('User', userSchema);
  MongoPass = mongoose.models.Pass || mongoose.model('Pass', passSchema);
}

// ---------------- UNIFIED WRAPPERS ----------------
export const User = {
  find: async (query) => isMongo ? await MongoUser.find(query) : await LocalModel.getCollection('users').find(query),
  findOne: async (query) => isMongo ? await MongoUser.findOne(query) : await LocalModel.getCollection('users').findOne(query),
  findById: async (id) => isMongo ? await MongoUser.findById(id) : await LocalModel.getCollection('users').findById(id),
  create: async (data) => {
    if (isMongo) {
      return await MongoUser.create(data);
    } else {
      const u = new LocalModel('users', data);
      return await u.save();
    }
  },
  findByIdAndUpdate: async (id, update) => isMongo ? await MongoUser.findByIdAndUpdate(id, update, { new: true }) : await LocalModel.getCollection('users').findByIdAndUpdate(id, update),
  findByIdAndDelete: async (id) => isMongo ? await MongoUser.findByIdAndDelete(id) : await LocalModel.getCollection('users').findByIdAndDelete(id),
  countDocuments: async (query) => isMongo ? await MongoUser.countDocuments(query) : await LocalModel.getCollection('users').countDocuments(query)
};

export const Pass = {
  find: async (query) => isMongo ? await MongoPass.find(query) : await LocalModel.getCollection('passes').find(query),
  findOne: async (query) => isMongo ? await MongoPass.findOne(query) : await LocalModel.getCollection('passes').findOne(query),
  findById: async (id) => isMongo ? await MongoPass.findById(id) : await LocalModel.getCollection('passes').findById(id),
  create: async (data) => {
    if (isMongo) {
      return await MongoPass.create(data);
    } else {
      const p = new LocalModel('passes', data);
      return await p.save();
    }
  },
  findByIdAndUpdate: async (id, update) => isMongo ? await MongoPass.findByIdAndUpdate(id, update, { new: true }) : await LocalModel.getCollection('passes').findByIdAndUpdate(id, update),
  findByIdAndDelete: async (id) => isMongo ? await MongoPass.findByIdAndDelete(id) : await LocalModel.getCollection('passes').findByIdAndDelete(id),
  countDocuments: async (query) => isMongo ? await MongoPass.countDocuments(query) : await LocalModel.getCollection('passes').countDocuments(query)
};
