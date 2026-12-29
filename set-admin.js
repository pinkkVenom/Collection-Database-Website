// Sets the admin login in collection.db.
// Run with: node set-admin.js
// Close the website first. The password shows on screen as you type it.
const sqlite3 = require("sqlite3");
const bcrypt = require("bcrypt");
const readline = require("readline");

const lines = readline.createInterface({ input: process.stdin });
const reader = lines[Symbol.asyncIterator]();

async function ask(question) {
  process.stdout.write(question);
  const { value } = await reader.next();
  return value || "";
}

async function main() {
  const username = (await ask("Admin username: ")).trim();
  const password = await ask("New password (12+ characters): ");
  lines.close();

  if (!username || password.length < 12) {
    console.log("Nothing changed: enter a username and a password of 12+ characters.");
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  const db = new sqlite3.Database("collection.db", sqlite3.OPEN_READWRITE, (err) => {
    if (err) console.log("Couldn't open collection.db:", err.message);
  });

  // Replaces any old admin login with this one
  db.exec("BEGIN; DELETE FROM admins;", (err) => {
    if (err) return console.log("Nothing changed:", err.message);
    db.run(
      "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
      [username, hash],
      (err) => {
        if (err) return db.exec("ROLLBACK", () => console.log("Nothing changed:", err.message));
        db.exec("COMMIT", (err) =>
          console.log(err ? err.message : "Done. You can log in with the new password.")
        );
      }
    );
  });
}

main();
