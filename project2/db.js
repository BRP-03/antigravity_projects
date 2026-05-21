import { phones as localPhones } from './mockData.js';

// IMPORTANT: To make this database fully online for all users, you need a free JSON storage API.
// We are using JSONBin.io (a free cloud JSON storage) for this architecture.
// To make it live:
// 1. Go to https://jsonbin.io and create a free account.
// 2. Create a new Bin with the contents of your mockData.js
// 3. Paste your Bin ID and API Key (Master Key) below:
const JSONBIN_API_KEY = 'REPLACE_WITH_YOUR_JSONBIN_API_KEY';
const JSONBIN_BIN_ID = 'REPLACE_WITH_YOUR_BIN_ID';

export class Database {
  static async fetchPhones() {
    if (JSONBIN_API_KEY === 'REPLACE_WITH_YOUR_JSONBIN_API_KEY') {
      console.warn('JSONBin API Key not set. Falling back to local dataset (50 phones).');
      return localPhones;
    }

    try {
      const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}/latest`, {
        headers: { 'X-Master-Key': JSONBIN_API_KEY }
      });
      if (!response.ok) throw new Error('Failed to fetch from JSONBin');
      const data = await response.json();
      return data.record.phones || localPhones;
    } catch (error) {
      console.error('Database fetch error:', error);
      return localPhones;
    }
  }

  static async savePhones(phonesArray) {
    if (JSONBIN_API_KEY === 'REPLACE_WITH_YOUR_JSONBIN_API_KEY') {
      console.warn('Database is in local fallback mode. Changes will not persist online until API key is set.');
      return; // Do nothing in local mode
    }

    try {
      await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Master-Key': JSONBIN_API_KEY
        },
        body: JSON.stringify({ phones: phonesArray })
      });
    } catch (error) {
      console.error('Database save error:', error);
    }
  }
}
