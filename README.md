# PolySpeech — Multi-Language Speech Recognition

A beautifully designed speech recognition app supporting 7 Indian languages with translation and transcript management.

## Languages Supported
🇬🇧 English | 🔶 Telugu | 🇮🇳 Hindi | 🌺 Tamil | 🌴 Malayalam | 🏛️ Kannada | 🌙 Urdu

## Features
- Real-time speech-to-text using Web Speech API
- Live waveform animation while recording
- Translate transcripts to 10+ languages
- Save, preview & delete transcripts
- Copy to clipboard
- Auto-formatting for English (punctuation, capitalization)

## Setup & Run

### 1. Install Python dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Start the Flask backend
```bash
python app.py
```

### 3. Open in browser
Visit: http://localhost:5000

> **Note:** Speech recognition requires Google Chrome. It will not work in Firefox or Safari.

## Project Structure
```
speech_recognition_project/
├── backend/
│   ├── app.py              ← Flask backend
│   ├── requirements.txt    ← Python deps
│   └── saved_transcripts/  ← Auto-created, stores .txt files
└── frontend/
    ├── index.html          ← Language selection home page
    ├── english.html        ← English recognition page
    ├── telugu.html         ← Telugu recognition page
    ├── hindi.html          ← Hindi recognition page
    ├── tamil.html          ← Tamil recognition page
    ├── malayalam.html      ← Malayalam recognition page
    ├── kannada.html        ← Kannada recognition page
    ├── urdu.html           ← Urdu recognition page
    ├── saved_files.html    ← View/manage saved transcripts
    ├── style.css           ← Global dark glassmorphism styles
    └── script.js           ← All JS logic
```

## API Endpoints
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/save` | Save transcript as .txt |
| POST | `/translate` | Translate text via Google |
| GET | `/files` | List all saved files |
| GET | `/file/<name>` | Get file content |
| DELETE | `/delete/<name>` | Delete a file |
