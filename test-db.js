const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'sqlite3users.db', 'users.db');
console.log('Database path:', dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
  
  console.log('Checking available tables...');
  db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
    if (err) {
      console.error('Error querying tables:', err);
    } else {
      console.log('Available tables:');
      tables.forEach(t => console.log('  -', t.name));
    }
    
    console.log('\nChecking for client data...');
    db.all("SELECT * FROM Super_Master LIMIT 5", (err, rows) => {
      if (err) {
        console.error('Error querying Super_Master:', err);
      } else {
        console.log('Data in Super_Master:');
        console.log(JSON.stringify(rows, null, 2));
      }
      db.close();
    });
  });
});
