const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'sqlite3users.db', 'users.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
  
  console.log('Testing API query directly...\n');
  
  db.all(
    'SELECT rowid, "client.name", "client.email", "client.mobile", "website", "contact person name" FROM Super_Master ORDER BY rowid DESC',
    (err, clients) => {
      if (err) {
        console.error('Error querying Super_Master:', err);
      } else {
        console.log('Query Result:');
        console.log('Success:', true);
        console.log('Total clients:', clients.length);
        console.log('Sample data:', JSON.stringify(clients.slice(0, 2), null, 2));
        console.log('\nThis is exactly what the API endpoint returns');
      }
      db.close();
    }
  );
});
