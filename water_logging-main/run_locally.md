# How to Run Waterlogging System Locally

This project consists of 3 running parts. You need **3 separate terminals** to run them all at once.

### 1. Database & Backend (Port 5001)
The database is an SQLite file (`dev.db`) managed by the backend. No separate DB command is needed.

**Terminal 1:**
```powershell
cd backend
npm run dev
```
*Wait until you see: `Server running on port 5001`*

---

### 2. AI Model (Port 8000)
This Python service runs the YOLO detection model.

**Terminal 2:**
```powershell
# Activate virtual environment (if not active)
.\.venv\Scripts\Activate

# Run the app
python -m uvicorn app:app --reload --port 8000
```
*Wait until you see: `Uvicorn running on http://127.0.0.1:8000`*

---

### 3. Frontend (Port 3000)
This serves the HTML/JS files.

**Terminal 3:**
```powershell
cd frontend
npx http-server -p 3000
```
*Access the app at:* `http://localhost:3000`

---

### 🛑 Common Issues
1. **"Foreign Key Constraint Failed"**: This means you are logged in with an old session.
   - **Fix**: Go to the website, **Log Out**, and **Log In** again.
2. **"Fetch Failed"**: Ensure the backend (Terminal 1) is running.
3. **"Detection Error"**: Ensure the Python model (Terminal 2) is running.
