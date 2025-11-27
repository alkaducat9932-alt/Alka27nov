// src/services/database.js - Updated with additional functions
import SQLite from 'react-native-sqlite-storage';

// Open database
const openDatabase = () => {
  return SQLite.openDatabase(
    {
      name: 'UsersDB.db',
      location: 'default',
    },
    () => {
      console.log('Database opened successfully');
    },
    error => {
      console.log('Database error: ' + error);
    }
  );
};

// Initialize database and create table if not exists
export const initDatabase = () => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS users (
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
          "Group" TEXT
        )`,
        [],
        () => {
          console.log('Users table ready');
          resolve(db);
        },
        error => {
          console.log('Error creating table: ', error);
          reject(error);
        }
      );
    });
  });
};

// Get all users
export const getAllUsers = () => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM users',
        [],
        (tx, results) => {
          const users = [];
          for (let i = 0; i < results.rows.length; i++) {
            users.push(results.rows.item(i));
          }
          resolve(users);
        },
        error => {
          console.log('Error getting users: ', error);
          reject(error);
        }
      );
    });
  });
};

// Get user by email and password (for login)
export const getUserByCredentials = (email, password) => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM users WHERE LOWER(Email) = LOWER(?) AND Password = ?',
        [email, password],
        (tx, results) => {
          if (results.rows.length > 0) {
            resolve(results.rows.item(0));
          } else {
            resolve(null);
          }
        },
        error => {
          console.log('Error finding user: ', error);
          reject(error);
        }
      );
    });
  });
};

// Get user by phone and password
export const getUserByPhone = (phone, password) => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    
    // Clean phone number for comparison
    const cleanPhone = phone.replace(/\D/g, '');
    
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM users 
         WHERE REPLACE(REPLACE(REPLACE(REPLACE(MobileNo, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ? 
         AND Password = ?`,
        [`%${cleanPhone}%`, password],
        (tx, results) => {
          if (results.rows.length > 0) {
            resolve(results.rows.item(0));
          } else {
            resolve(null);
          }
        },
        error => {
          console.log('Error finding user by phone: ', error);
          reject(error);
        }
      );
    });
  });
};

// Get user by email only
export const getUserByEmail = (email) => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM users WHERE LOWER(Email) = LOWER(?)',
        [email],
        (tx, results) => {
          if (results.rows.length > 0) {
            resolve(results.rows.item(0));
          } else {
            resolve(null);
          }
        },
        error => {
          console.log('Error finding user by email: ', error);
          reject(error);
        }
      );
    });
  });
};

// Check if phone exists
export const checkPhoneExists = (phone) => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    const cleanPhone = phone.replace(/\D/g, '');
    
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM users 
         WHERE REPLACE(REPLACE(REPLACE(REPLACE(MobileNo, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?`,
        [`%${cleanPhone}%`],
        (tx, results) => {
          if (results.rows.length > 0) {
            resolve({
              exists: true,
              user: results.rows.item(0),
              dataset: 'sqlite'
            });
          } else {
            resolve({ exists: false });
          }
        },
        error => {
          console.log('Error checking phone: ', error);
          reject(error);
        }
      );
    });
  });
};

// Check if email exists
export const checkEmailExists = (email) => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM users WHERE LOWER(Email) = LOWER(?)',
        [email],
        (tx, results) => {
          if (results.rows.length > 0) {
            resolve({
              exists: true,
              user: results.rows.item(0),
              dataset: 'sqlite'
            });
          } else {
            resolve({ exists: false });
          }
        },
        error => {
          console.log('Error checking email: ', error);
          reject(error);
        }
      );
    });
  });
};

// Add new user (for registration)
export const addUser = (user) => {
  return new Promise((resolve, reject) => {
    const db = openDatabase();
    
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO users 
        (Designation, FirstName, LastName, Email, Password, SchoolName, MobileNo, County, OfficeNo, Initials, DIALFlag, FlagComment, "Group")
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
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
          user.Group || null
        ],
        (tx, results) => {
          resolve(results);
        },
        error => {
          console.log('Error adding user: ', error);
          reject(error);
        }
      );
    });
  });
};

export default openDatabase;