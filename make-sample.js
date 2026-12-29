// Makes sample.db: a copy of collection.db with no admin login in it.
// Run with: node make-sample.js
const fs = require("fs");
const sqlite3 = require("sqlite3");

fs.copyFileSync("collection.db", "sample.db");
const db = new sqlite3.Database("sample.db");

// VACUUM rebuilds the file so the deleted login can't be recovered from it
db.exec("DELETE FROM admins; VACUUM;", (err) => {
  if (err) {
    db.close(() => fs.unlinkSync("sample.db"));
    return console.log("Failed, sample.db removed:", err.message);
  }
  db.get("SELECT COUNT(*) AS n FROM admins", (err, row) => {
    console.log(row && row.n === 0 ? "Done. sample.db has no admin login." : "Check failed: don't upload sample.db.");
  });
});
