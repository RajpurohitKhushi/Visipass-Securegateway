import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');

// Ensure data directory and file exist
const initFileDb = () => {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], passes: [] }, null, 2));
  }
};

initFileDb();

const readData = () => {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return { users: [], passes: [] };
  }
};

const writeData = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

export class LocalModel {
  constructor(collection, data = {}) {
    this._collection = collection;
    Object.assign(this, data);
  }

  async save() {
    const data = readData();
    const items = data[this._collection] || [];
    
    if (!this._id) {
      this._id = Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
      this.createdAt = new Date().toISOString();
      this.updatedAt = new Date().toISOString();
      items.push({ ...this });
    } else {
      this.updatedAt = new Date().toISOString();
      const idx = items.findIndex(item => item._id === this._id);
      if (idx !== -1) {
        items[idx] = { ...this };
      } else {
        items.push({ ...this });
      }
    }
    
    data[this._collection] = items;
    writeData(data);
    return this;
  }

  static getCollection(collection) {
    return {
      find: async (query = {}) => {
        const items = readData()[collection] || [];
        return items.filter(item => {
          for (let key in query) {
            if (query[key] !== undefined && item[key] !== query[key]) {
              return false;
            }
          }
          return true;
        });
      },

      findOne: async (query = {}) => {
        const items = readData()[collection] || [];
        const found = items.find(item => {
          for (let key in query) {
            if (query[key] !== undefined && item[key] !== query[key]) {
              return false;
            }
          }
          return true;
        });
        return found ? new LocalModel(collection, found) : null;
      },

      findById: async (id) => {
        const items = readData()[collection] || [];
        const found = items.find(item => item._id === id);
        return found ? new LocalModel(collection, found) : null;
      },

      create: async (docData) => {
        const instance = new LocalModel(collection, docData);
        return await instance.save();
      },

      findByIdAndUpdate: async (id, update, options = {}) => {
        const data = readData();
        const items = data[collection] || [];
        const idx = items.findIndex(item => item._id === id);
        if (idx === -1) return null;
        
        const updated = { ...items[idx], ...update, updatedAt: new Date().toISOString() };
        items[idx] = updated;
        data[collection] = items;
        writeData(data);
        return new LocalModel(collection, updated);
      },

      findByIdAndDelete: async (id) => {
        const data = readData();
        const items = data[collection] || [];
        const idx = items.findIndex(item => item._id === id);
        if (idx === -1) return null;
        const deleted = items.splice(idx, 1)[0];
        data[collection] = items;
        writeData(data);
        return new LocalModel(collection, deleted);
      },

      countDocuments: async (query = {}) => {
        const items = readData()[collection] || [];
        return items.filter(item => {
          for (let key in query) {
            if (query[key] !== undefined && item[key] !== query[key]) {
              return false;
            }
          }
          return true;
        }).length;
      }
    };
  }
}
