# How to Run Locally

You are now on the `backend_local` branch. Follow these steps to run everything on your machine.

## 1. Start Support Services
Ensure you have the following installed:
- [ ] PostgreSQL (or use the Render DB URL in `.env`)
- [ ] Node.js (v18+)
- [ ] Python (v3.9+)

## 2. Start the AI Detector (Python)
Open a terminal in the root folder:

```powershell
# Install dependencies (only needed once)
pip install -r requirements.txt

# Start the server
python -m uvicorn app:app --reload --port 8000
```
> Wait until you see: `Application startup complete.`

## 3. Start the Backend (Node.js)
Open a **new** terminal in `backend/`:

```powershell
cd backend
npm install  # (only needed once)
npm run dev
```
> Wait until you see: `Server running on port 5001`.

## 4. Run the Frontend
Open `frontend/index.html` using **Live Server** in VS Code, or:

```powershell
cd frontend
npx http-server -p 3000
```
Then open `http://localhost:3000`.

## Verification
-   Submit a report.
-   Check the Python terminal: You should see "YOLO inference" logs.
-   Check the Node terminal: You should see "Report created".
