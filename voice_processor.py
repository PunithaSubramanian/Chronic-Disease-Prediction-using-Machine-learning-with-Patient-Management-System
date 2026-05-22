"""
Voice Prediction Processor
Uses OpenAI Whisper (local) to transcribe audio,
then NLP keyword mapping to extract symptoms.
"""

import re, json

SYMPTOM_KEYWORDS = {
    'fever':               ['fever','temperature','hot','burning','sweating','chills'],
    'fatigue':             ['tired','fatigue','exhausted','weakness','weak','lethargy','lethargic','no energy'],
    'weight_loss':         ['weight loss','losing weight','lost weight','dropping weight','thin'],
    'frequent_urination':  ['urination','urinating','pee','peeing','bathroom','frequent urination'],
    'chest_pain':          ['chest pain','chest ache','heart pain','tightness in chest','chest pressure'],
    'shortness_of_breath': ['short of breath','shortness of breath','breathless','difficulty breathing','cant breathe'],
    'wheezing':            ['wheezing','wheeze','whistling breath','breathing sound'],
    'nausea':              ['nausea','nauseous','vomiting','vomit','sick to stomach','queasy'],
    'jaundice':            ['jaundice','yellow skin','yellow eyes','yellowing'],
    'swelling':            ['swelling','swollen','edema','bloating','puffy'],
    'smoking':             ['smoke','smoking','smoker','cigarette','tobacco'],
    'alcohol':             ['alcohol','drinking','drink','beer','wine','liquor'],
    'family_history':      ['family history','hereditary','runs in family','genetic','parents had','mother had','father had'],
}

LAB_PATTERNS = {
    'glucose':          [r'glucose[:\s]+(\d+\.?\d*)', r'blood sugar[:\s]+(\d+\.?\d*)'],
    'bmi':              [r'bmi[:\s]+(\d+\.?\d*)'],
    'blood_pressure':   [r'blood pressure[:\s]+(\d+\.?\d*)', r'bp[:\s]+(\d+\.?\d*)'],
    'cholesterol':      [r'cholesterol[:\s]+(\d+\.?\d*)'],
    'hemoglobin':       [r'hemoglobin[:\s]+(\d+\.?\d*)', r'hb[:\s]+(\d+\.?\d*)'],
    'creatinine':       [r'creatinine[:\s]+(\d+\.?\d*)'],
    'alt':              [r'\balt[:\s]+(\d+\.?\d*)', r'sgpt[:\s]+(\d+\.?\d*)'],
    'oxygen_saturation':[r'oxygen[:\s]+(\d+\.?\d*)', r'spo2[:\s]+(\d+\.?\d*)', r'o2[:\s]+(\d+\.?\d*)'],
}


def extract_symptoms_from_text(text: str) -> dict:
    text_lower = text.lower()
    result = {}

    for symptom, keywords in SYMPTOM_KEYWORDS.items():
        result[symptom] = int(any(kw in text_lower for kw in keywords))

    labs = {}
    for field, patterns in LAB_PATTERNS.items():
        for pattern in patterns:
            match = re.search(pattern, text_lower)
            if match:
                labs[field] = float(match.group(1))
                break

    return {'symptoms': result, 'labs': labs, 'transcript': text}


def transcribe_audio(audio_path: str) -> str:
    try:
        import whisper
        model = whisper.load_model('base')
        result = model.transcribe(audio_path)
        return result['text'].strip()
    except ImportError:
        raise RuntimeError("Whisper not installed. Run: pip install openai-whisper")
    except Exception as e:
        raise RuntimeError(f"Transcription failed: {e}")


def process_voice(audio_path: str) -> dict:
    transcript = transcribe_audio(audio_path)
    extracted  = extract_symptoms_from_text(transcript)
    return extracted


def process_transcript(transcript: str) -> dict:
    return extract_symptoms_from_text(transcript)


if __name__ == '__main__':
    sample = """I've been feeling very tired and fatigued lately. I also have chest pain 
    and shortness of breath. I've been urinating frequently and I've lost some weight. 
    My father had diabetes. I don't smoke but I drink occasionally."""
    result = process_transcript(sample)
    print(json.dumps(result, indent=2))
