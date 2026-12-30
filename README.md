# 💿 Collection Database Website

A personal web app for cataloging and browsing my collectible items, with a
login-protected admin page for adding and editing entries.

**Status:** Actively maintained. I'm adding new content, fixing bugs and optimizing.

## 📸 Screenshots
**Browse and filter the photocard collection**

![Photocards page filtered to show aespa cards](screenshots/photocards.png)

**Add a new item from the admin page**

![Admin form for adding a photocard](screenshots/add-item.png)

## 💖 Why I built it
I collect as a hobby and wanted one place to keep track of everything in
detail. I collect K-pop albums, K-pop photocards, and dolls.

## ✨ Features
- Browsable collection of items
- Admin login with a form to add and edit items (all entries are added manually)
- SQLite database, run locally on Node.js
- 1,000+ items catalogued

## 💻 Tech stack
JavaScript · Node.js · SQLite3

## 🧩 A challenge I solved: changing the database after launch
While cataloging items, I realized I needed more fields to describe them
accurately. Rather than altering the working database directly, I cloned it
and built a new version with the additional fields, keeping the original as a
backup in case the new one had problems. 

## 🤖 How I used AI
I used AI tools to help solve coding problems, generate code, and explain what
it produced. I then reviewed and debugged the output myself to build my own
skills in reading code and finding errors. I used GPT-4 and 5, as well as
Claude.ai.

## 🌱 Roadmap
- Support multiple images per item (currently one image per item)
- Ongoing bug fixes, and performance/visual improvements

## 🚀 Run it locally
Requires [Node.js](https://nodejs.org) to be installed.

1. Clone the repo
2. Run `npm install`
3. Copy `sample.db` and rename the copy to `collection.db`
4. Create a file named `.env` containing `SESSION_SECRET=` followed by a long random string
5. Run `node set-admin.js` to create your own admin login
6. Run `node server.js`
7. Open `http://localhost:3000` in your browser
