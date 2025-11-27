const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const SQLITE_DB_PATH = path.join(__dirname,'users.db');

class Database {
  constructor() {
    this.db = null;
    this.init();
  }

  // Initialize database connection
  init() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(SQLITE_DB_PATH, (err) => {
        if (err) {
          console.error('❌ Error opening SQLite database:', err.message);
          reject(err);
        } else {
          console.log('✅ Connected to SQLite database:', SQLITE_DB_PATH);
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  // Create necessary tables
  createTables() {
    return new Promise((resolve, reject) => {
      // Create client_master table first
      const createClientMasterSQL = `
        CREATE TABLE IF NOT EXISTS client_master (
          rowid INTEGER PRIMARY KEY AUTOINCREMENT,
          client_name TEXT NOT NULL,
          client_key TEXT UNIQUE NOT NULL,
          contact_number TEXT,
          email TEXT,
          created_by TEXT DEFAULT 'system',
          created_on DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_by TEXT,
          updated_on DATETIME DEFAULT CURRENT_TIMESTAMP,
          active INTEGER DEFAULT 1
        )
      `;

      // Create users table
      const createUsersSQL = `
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY,
          Designation TEXT,
          FirstName TEXT,
          LastName TEXT,
          Email TEXT UNIQUE,
          Password TEXT,
          SchoolName TEXT,
          MobileNo TEXT,
          County TEXT,
          OfficeNo TEXT,
          Initials TEXT,
          DIALFlag INTEGER DEFAULT 0,
          FlagComment TEXT,
          "Group" TEXT,
          client_id INTEGER,
          FOREIGN KEY (client_id) REFERENCES client_master(rowid)
        )
      `;

      // Enable foreign keys
      this.db.run('PRAGMA foreign_keys = ON', (err) => {
        if (err) {
          console.error('❌ Error enabling foreign keys:', err.message);
          reject(err);
          return;
        }

        this.db.run(createClientMasterSQL, (err) => {
          if (err) {
            console.error('❌ Error creating client_master table:', err.message);
            reject(err);
            return;
          }

          this.db.run(createUsersSQL, (err) => {
            if (err) {
              console.error('❌ Error creating users table:', err.message);
              reject(err);
            } else {
              console.log('✅ Database tables ready');
              resolve();
            }
          });
        });
      });
    });
  }

  // Get all users (with optional ClientKey filter)
  getAllUsers(clientKey = null) {
    return new Promise((resolve, reject) => {
      let query = `
        SELECT u.*, cm.client_key, cm.client_name
        FROM users u
        LEFT JOIN client_master cm ON u.client_id = cm.rowid
      `;
      let params = [];

      if (clientKey) {
        query += ' WHERE cm.client_key = ?';
        params.push(clientKey);
      }

      this.db.all(query, params, (err, rows) => {
        if (err) {
          console.error('❌ Error getting users:', err.message);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Get user by credentials (email/phone and password)
  getUserByCredentials(identifier, password, clientKey = null) {
    return new Promise((resolve, reject) => {
      const cleanIdentifier = this.cleanPhoneNumber(identifier);
      
      let query = `
        SELECT * FROM users 
        WHERE (LOWER(Email) = LOWER(?) OR REPLACE(REPLACE(REPLACE(REPLACE(MobileNo, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?) 
        AND Password = ?
      `;
      
      let params = [identifier, `%${cleanIdentifier}%`, password];

      if (clientKey) {
        query += ' AND ClientKey = ?';
        params.push(clientKey);
      }

      this.db.all(query, params, (err, rows) => {
        if (err) {
          console.error('❌ Error finding user by credentials:', err.message);
          reject(err);
        } else if (rows.length > 0) {
          resolve(rows[0]);
        } else {
          resolve(null);
        }
      });
    });
  }

  // Get user by email
  getUserByEmail(email) {
    return new Promise((resolve, reject) => {
      const query = 'SELECT * FROM users WHERE LOWER(Email) = LOWER(?)';
      
      this.db.get(query, [email], (err, row) => {
        if (err) {
          console.error('❌ Error finding user by email:', err.message);
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Get user by phone
  getUserByPhone(phone) {
    return new Promise((resolve, reject) => {
      const cleanPhone = this.cleanPhoneNumber(phone);
      const query = `SELECT * FROM users WHERE REPLACE(REPLACE(REPLACE(REPLACE(MobileNo, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?`;
      
      this.db.get(query, [`%${cleanPhone}%`], (err, row) => {
        if (err) {
          console.error('❌ Error finding user by phone:', err.message);
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Check if email exists
  checkEmailExists(email) {
    return new Promise((resolve, reject) => {
      this.getUserByEmail(email)
        .then(user => resolve({ exists: !!user, user }))
        .catch(reject);
    });
  }

  // Check if phone exists
  checkPhoneExists(phone) {
    return new Promise((resolve, reject) => {
      this.getUserByPhone(phone)
        .then(user => resolve({ exists: !!user, user }))
        .catch(reject);
    });
  }

  // Get user by ID
  getUserById(id) {
    return new Promise((resolve, reject) => {
      const query = 'SELECT * FROM users WHERE id = ?';
      
      this.db.get(query, [id], (err, row) => {
        if (err) {
          console.error('❌ Error finding user by ID:', err.message);
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Add new user
  addUser(user) {
    return new Promise((resolve, reject) => {
      const query = `
        INSERT INTO users 
        (Designation, FirstName, LastName, Email, Password, SchoolName, MobileNo, County, OfficeNo, Initials, DIALFlag, FlagComment, ClientKey)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      const params = [
        user.Designation,
        user.FirstName,
        user.LastName,
        user.Email,
        user.Password,
        user.SchoolName || '',
        user.MobileNo || '',
        user.County || '',
        user.OfficeNo || '',
        user.Initials || '',
        user.DIALFlag || 0,
        user.FlagComment || null,
        user.ClientKey || null
      ];

      this.db.run(query, params, function(err) {
        if (err) {
          console.error('❌ Error adding user:', err.message);
          reject(err);
        } else {
          resolve({ id: this.lastID, ...user });
        }
      });
    });
  }

  // Update user
  updateUser(id, updates) {
    return new Promise((resolve, reject) => {
      const fields = [];
      const values = [];
      
      Object.keys(updates).forEach(key => {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      });
      
      values.push(id);
      
      const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
      
      this.db.run(query, values, function(err) {
        if (err) {
          console.error('❌ Error updating user:', err.message);
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Delete user
  deleteUser(id) {
    return new Promise((resolve, reject) => {
      const query = 'DELETE FROM users WHERE id = ?';
      
      this.db.run(query, [id], function(err) {
        if (err) {
          console.error('❌ Error deleting user:', err.message);
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Get database statistics
  getStats() {
    return new Promise((resolve, reject) => {
      const queries = {
        totalUsers: 'SELECT COUNT(*) as count FROM users',
        usersByClientKey: 'SELECT ClientKey, COUNT(*) as count FROM users GROUP BY ClientKey',
        usersByDesignation: 'SELECT Designation, COUNT(*) as count FROM users GROUP BY Designation'
      };

      const results = {};
      let completed = 0;
      const total = Object.keys(queries).length;

      Object.keys(queries).forEach(key => {
        this.db.all(queries[key], [], (err, rows) => {
          if (err) {
            console.error(`❌ Error getting ${key}:`, err.message);
          } else {
            results[key] = rows;
          }
          
          completed++;
          if (completed === total) {
            resolve(results);
          }
        });
      });
    });
  }

  // Clean phone number for comparison
  cleanPhoneNumber(phone) {
    return phone ? phone.replace(/\D/g, '') : '';
  }

  // Close database connection
  close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('❌ Error closing database:', err.message);
            reject(err);
          } else {
            console.log('✅ Database connection closed');
            this.db = null;
            resolve();
          }
        });
      } else {
        resolve();
      }
    });
  }

  // Check if database is connected
  isConnected() {
    return this.db !== null;
  }
}

// Create and export a singleton instance
const database = new Database();
module.exports = database;