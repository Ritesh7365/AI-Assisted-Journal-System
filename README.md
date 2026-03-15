# AI-Assisted Journal System

A full-stack web application that allows users to write nature journal entries, analyze their emotional state using an LLM (Google Gemini), and view insights over time.

## Tech Stack
- **Backend:** Node.js, Express, SQLite
- **Frontend:** React, Vite
- **AI Integration:** Google Gemini API

## Prerequisites
- Node.js (v18+ recommended)
- npm

## Setup & Running

You need to run both the backend and frontend servers simultaneously.

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. (Optional) Configure Gemini API:
   - Create a `.env` file in the `backend` directory.
   - Add your Gemini API key:
     ```env
     GEMINI_API_KEY=your_api_key_here
     ```
   - *Note: If no API key is provided, the backend will safely fallback to a mock analysis response for development purposes.*
4. Start the backend server:
   ```bash
   node server.js
   ```
   *The server will run on `http://localhost:5000` and automatically create a `journal.db` SQLite database file.*

### 2. Frontend Setup

Open a new terminal window for the frontend.

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to the URL provided by Vite (usually `http://localhost:5173`).

## Usage
- **Write an Entry:** Enter a user ID, select an ambience, write your text, and click save.
- **Analyze:** Click the "Analyze Emotion" button on any past entry to fetch AI-generated insights.
- **Insights:** The right sidebar automatically updates to show mental state trends based on your entries and analysis.
