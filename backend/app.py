from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from deep_translator import GoogleTranslator
import os
import sys
import subprocess
import platform
from datetime import datetime

app = Flask(__name__, static_folder="../frontend", static_url_path="")
CORS(app)

SAVE_FOLDER = "saved_transcripts"

if not os.path.exists(SAVE_FOLDER):
    os.makedirs(SAVE_FOLDER)

# Language code mapping for translation
LANGUAGE_CODES = {
    "english":   "en",
    "telugu":    "te",
    "hindi":     "hi",
    "tamil":     "ta",
    "malayalam": "ml",
    "kannada":   "kn",
    "urdu":      "ur",
}

def open_in_notepad(filepath):
    """Open a .txt file in Notepad (Windows) or equivalent editor."""
    try:
        system = platform.system()
        if system == "Windows":
            os.startfile(filepath)
        elif system == "Darwin":  # macOS
            subprocess.Popen(["open", "-e", filepath])
        else:  # Linux
            for editor in ["gedit", "mousepad", "kate", "xdg-open", "nano"]:
                if subprocess.call(["which", editor], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) == 0:
                    subprocess.Popen([editor, filepath])
                    break
    except Exception as e:
        print(f"Could not open file in editor: {e}")

# ========================
# FRONTEND ROUTES
# ========================

@app.route("/")
def index():
    return send_from_directory("../frontend", "index.html")

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory("../frontend", path)

# ========================
# SAVE TRANSCRIPT + OPEN IN NOTEPAD
# ========================

@app.route("/save", methods=["POST"])
def save_text():
    try:
        data = request.json
        text = data.get("text", "").strip()
        language = data.get("language", "unknown")
        open_notepad = data.get("openNotepad", True)

        if not text:
            return jsonify({"success": False, "message": "No text to save"}), 400

        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"{language}_{timestamp}.txt"
        filepath = os.path.join(SAVE_FOLDER, filename)

        # Build a nicely formatted file
        header = (
            f"VoiceCraft — Speech Transcript\n"
            f"{'=' * 40}\n"
            f"Language : {language.capitalize()}\n"
            f"Date     : {datetime.now().strftime('%B %d, %Y  %I:%M:%S %p')}\n"
            f"{'=' * 40}\n\n"
        )

        with open(filepath, "w", encoding="utf-8") as f:
            f.write(header + text + "\n")

        # Open in Notepad / system text editor
        if open_notepad:
            open_in_notepad(os.path.abspath(filepath))

        return jsonify({
            "success": True,
            "message": "Transcript saved and opened in Notepad",
            "filename": filename,
            "filepath": os.path.abspath(filepath)
        })
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


# ========================
# SAVE IN ALL LANGUAGES + OPEN ALL IN NOTEPAD
# ========================

@app.route("/save-all-languages", methods=["POST"])
def save_all_languages():
    try:
        data = request.json
        text = data.get("text", "").strip()
        source_language = data.get("language", "english")
        open_notepad = data.get("openNotepad", True)

        if not text:
            return jsonify({"success": False, "message": "No text to save"}), 400

        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        saved_files = []
        errors = []

        for lang_name, lang_code in LANGUAGE_CODES.items():
            try:
                # Translate to target language (skip if same as source)
                if lang_name == source_language:
                    translated = text
                else:
                    translated = GoogleTranslator(
                        source="auto", target=lang_code
                    ).translate(text)

                filename = f"{lang_name}_{timestamp}.txt"
                filepath = os.path.join(SAVE_FOLDER, filename)

                header = (
                    f"VoiceCraft — Speech Transcript\n"
                    f"{'=' * 40}\n"
                    f"Language : {lang_name.capitalize()}\n"
                    f"Source   : {source_language.capitalize()}\n"
                    f"Date     : {datetime.now().strftime('%B %d, %Y  %I:%M:%S %p')}\n"
                    f"{'=' * 40}\n\n"
                )

                with open(filepath, "w", encoding="utf-8") as f:
                    f.write(header + translated + "\n")

                if open_notepad:
                    open_in_notepad(os.path.abspath(filepath))

                saved_files.append({
                    "language": lang_name,
                    "filename": filename,
                    "filepath": os.path.abspath(filepath)
                })

            except Exception as e:
                errors.append({"language": lang_name, "error": str(e)})

        return jsonify({
            "success": True,
            "message": f"Saved in {len(saved_files)} languages",
            "saved": saved_files,
            "errors": errors
        })

    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

# ========================
# TRANSLATE
# ========================

@app.route("/translate", methods=["POST"])
def translate_text():
    try:
        data = request.get_json()
        text = data.get("text", "").strip()
        target_lang = data.get("targetLang", "en")

        if not text:
            return jsonify({"success": False, "error": "No text provided"}), 400

        translated = GoogleTranslator(source="auto", target=target_lang).translate(text)

        return jsonify({
            "success": True,
            "translatedText": translated
        })

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

# ========================
# FILE MANAGEMENT
# ========================

@app.route("/files")
def list_files():
    try:
        files = []
        for fname in sorted(os.listdir(SAVE_FOLDER), reverse=True):
            fpath = os.path.join(SAVE_FOLDER, fname)
            if os.path.isfile(fpath):
                stat = os.stat(fpath)
                files.append({
                    "name": fname,
                    "size": stat.st_size,
                    "modified": datetime.fromtimestamp(stat.st_mtime).strftime("%Y-%m-%d %H:%M:%S")
                })
        return jsonify({"success": True, "files": files})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/file/<filename>")
def get_file_content(filename):
    try:
        filepath = os.path.join(SAVE_FOLDER, filename)
        if os.path.exists(filepath):
            with open(filepath, "r", encoding="utf-8") as f:
                content = f.read()
            return jsonify({"success": True, "content": content})
        return jsonify({"success": False, "message": "File not found"}), 404
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/delete/<filename>", methods=["DELETE"])
def delete_file(filename):
    try:
        filepath = os.path.join(SAVE_FOLDER, filename)
        if os.path.exists(filepath):
            os.remove(filepath)
            return jsonify({"success": True, "message": "File deleted"})
        return jsonify({"success": False, "message": "File not found"}), 404
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

# ========================
# SPEAKER SESSIONS
# ========================

SPEAKER_FOLDER = "saved_transcripts"

@app.route("/save-speaker-session", methods=["POST"])
def save_speaker_session():
    """Save a multi-speaker transcript with speaker labels."""
    try:
        data = request.json
        segments = data.get("segments", [])
        speakers = data.get("speakers", [])

        if not segments:
            return jsonify({"success": False, "message": "No segments to save"}), 400

        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"speaker_session_{timestamp}.txt"
        filepath = os.path.join(SPEAKER_FOLDER, filename)

        header = (
            f"VoiceCraft — Speaker Recognition Transcript\n"
            f"{'=' * 40}\n"
            f"Speakers  : {', '.join(s.get('name','Speaker') for s in speakers)}\n"
            f"Date      : {datetime.now().strftime('%B %d, %Y  %I:%M:%S %p')}\n"
            f"Segments  : {len(segments)}\n"
            f"{'=' * 40}\n\n"
        )

        lines = []
        for seg in segments:
            lines.append(f"[{seg.get('speaker', 'Speaker')}]: {seg.get('text', '')}")

        with open(filepath, "w", encoding="utf-8") as f:
            f.write(header + "\n".join(lines) + "\n")

        return jsonify({
            "success": True,
            "filename": filename,
            "filepath": os.path.abspath(filepath)
        })
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


# ========================
# EMOTION SESSIONS
# ========================

@app.route("/save-emotion-session", methods=["POST"])
def save_emotion_session():
    """Save an emotion-tagged transcript."""
    try:
        data = request.json
        segments = data.get("segments", [])

        if not segments:
            return jsonify({"success": False, "message": "No segments to save"}), 400

        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"emotion_session_{timestamp}.txt"
        filepath = os.path.join(SPEAKER_FOLDER, filename)

        header = (
            f"VoiceCraft — Emotion Detection Transcript\n"
            f"{'=' * 40}\n"
            f"Date      : {datetime.now().strftime('%B %d, %Y  %I:%M:%S %p')}\n"
            f"Segments  : {len(segments)}\n"
            f"{'=' * 40}\n\n"
        )

        lines = []
        for seg in segments:
            emotion = seg.get("emotion", "neutral").upper()
            confidence = seg.get("confidence", 0)
            lines.append(f"[{emotion} {confidence}%] {seg.get('text', '')}")

        with open(filepath, "w", encoding="utf-8") as f:
            f.write(header + "\n".join(lines) + "\n")

        return jsonify({
            "success": True,
            "filename": filename,
            "filepath": os.path.abspath(filepath)
        })
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


# ========================
# RUN APP
# ========================

if __name__ == "__main__":
    app.run(debug=True, port=5000)
