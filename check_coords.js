const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./data/sqlite3users.db/users.db');

db.all('SELECT id, FirstName, LastName, " latitude" as latitude, longitude, County, SchoolName FROM users WHERE " latitude" IS NOT NULL AND longitude IS NOT NULL LIMIT 5', (err, rows) => {
  if (err) {
    console.error('Error:', err);
  } else {
    console.log('Users with coordinates:');
    console.log(JSON.stringify(rows, null, 2));
  }
  db.close();
});
