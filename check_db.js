const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'users.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    return;
  }
  console.log('Connected to database');
});

// Get all tables
db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
  if (err) {
    console.error('Error getting tables:', err);
    return;
  }

  console.log('Tables in database:');
  tables.forEach(table => {
    console.log('-', table.name);
  });

  // Check if client_master exists
  const hasClientMaster = tables.some(table => table.name === 'client_master');
  console.log('\nclient_master table exists:', hasClientMaster);

  // Check if users table exists
  const hasUsers = tables.some(table => table.name === 'users');
  console.log('users table exists:', hasUsers);

  if (hasClientMaster && hasUsers) {
    console.log('\n✅ Both tables exist. Checking data...');

    // Check client_master data
    db.all('SELECT rowid, client_name, client_key FROM client_master', (err, clients) => {
      if (err) {
        console.error('Error checking clients:', err);
      } else {
        console.log('Clients:', clients);
      }

      // Check users data
      db.all('SELECT id, Email, FirstName, LastName, client_id FROM users LIMIT 5', (err, users) => {
        if (err) {
          console.error('Error checking users:', err);
        } else {
          console.log('Users (first 5):', users);
        }

        db.close((err) => {
          if (err) {
            console.error('Error closing database:', err);
          } else {
            console.log('Database connection closed');
          }
        });
      });
    });
  } else {
    console.log('\n❌ Missing tables. Database needs setup.');
    db.close();
  }
});
