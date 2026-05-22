# ChronicCare — Python ML Service

## Setup

```bash
pip install -r requirements.txt

# Optional — voice via Whisper (server-side audio transcription)
pip install openai-whisper

# Optional — image OCR
pip install Pillow pytesseract
# Ubuntu:  sudo apt install tesseract-ocr
# Mac:     brew install tesseract
# Windows: https://github.com/UB-Mannheim/tesseract/wiki
```

## Train Model (skip if models/ folder already exists)

```bash
python train.py
```

Generates 35,000 samples across 7 diseases and trains a GradientBoosting classifier (~97% accuracy).

## Start the API

```bash
python app.py
# Runs on http://localhost:5000
```

## Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check + model info |
| GET | `/features` | List all input features |
| POST | `/predict` | Standard form-based prediction |
| POST | `/predict/voice` | Voice transcript → NLP → prediction |
| POST | `/predict/image` | Lab report image → OCR → prediction |

## Diseases Predicted (7 classes)

- Healthy
- Diabetes
- Hypertension
- Heart Disease
- Asthma
- Chronic Kidney Disease
- Liver Disease

## Voice Prediction

Send JSON `{ "transcript": "I have chest pain and fatigue..." }`.
Browser uses Web Speech API to transcribe — no Whisper needed client-side.
Server-side audio upload also supported if Whisper is installed.

## Image Prediction

Send multipart form with field `image` containing a JPG/PNG lab report photo.
Tesseract OCR extracts: glucose, hemoglobin, creatinine, ALT, cholesterol, O2 saturation, etc.
