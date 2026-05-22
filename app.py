import os, json, re, tempfile
import numpy as np
import joblib
from flask import Flask, request, jsonify
from flask_cors import CORS

app  = Flask(__name__)
CORS(app)

BASE    = os.path.dirname(os.path.abspath(__file__))
model   = joblib.load(os.path.join(BASE,'models/disease_model.pkl'))
scaler  = joblib.load(os.path.join(BASE,'models/scaler.pkl'))
encoder = joblib.load(os.path.join(BASE,'models/label_encoder.pkl'))
with open(os.path.join(BASE,'models/model_meta.json')) as f:
    meta = json.load(f)

FEATURES = meta['features']
SCALED   = meta['scaled']
DEFAULTS = dict(age=30,bmi=22,glucose=90,blood_pressure=75,cholesterol=170,
                hemoglobin=14,creatinine=0.9,alt=25,oxygen_saturation=98,
                fever=0,fatigue=0,weight_loss=0,frequent_urination=0,
                chest_pain=0,shortness_of_breath=0,wheezing=0,
                nausea=0,jaundice=0,swelling=0,
                smoking=0,alcohol=0,family_history=0,gender=0)

SYMPTOM_MAP = {
    'fever':               ['fever','temperature','chills','sweating','hot'],
    'fatigue':             ['tired','fatigue','exhausted','weakness','weak','lethargy','no energy','drained'],
    'weight_loss':         ['weight loss','losing weight','lost weight','weight drop','thin','lost appetite'],
    'frequent_urination':  ['frequent urination','urinating','peeing a lot','bathroom often','pass urine'],
    'chest_pain':          ['chest pain','chest ache','heart pain','chest tightness','chest pressure','chest discomfort'],
    'shortness_of_breath': ['short of breath','shortness of breath','breathless','difficulty breathing','can\'t breathe','hard to breathe'],
    'wheezing':            ['wheez','whistling breath','noisy breathing'],
    'nausea':              ['nausea','nauseous','vomit','sick to stomach','queasy','throwing up'],
    'jaundice':            ['jaundice','yellow skin','yellow eyes','yellowing','yellowish'],
    'swelling':            ['swelling','swollen','edema','puffy','bloated legs','swollen ankles'],
    'smoking':             ['smoke','smoking','smoker','cigarette','tobacco'],
    'alcohol':             ['alcohol','drinking','drink','beer','wine','liquor'],
    'family_history':      ['family history','hereditary','runs in family','genetic','my father','my mother','parents had','family member'],
}

LAB_RE = {
    'glucose':           [r'glucose[:\s]+(\d+\.?\d*)',r'blood\s*sugar[:\s]+(\d+\.?\d*)',r'fbs[:\s]+(\d+\.?\d*)'],
    'bmi':               [r'bmi[:\s]+(\d+\.?\d*)'],
    'blood_pressure':    [r'diastolic[:\s]+(\d+\.?\d*)',r'dbp[:\s]+(\d+\.?\d*)',r'blood\s*pressure\s*\d+[/\\](\d+)'],
    'cholesterol':       [r'(?:total\s*)?cholesterol[:\s]+(\d+\.?\d*)'],
    'hemoglobin':        [r'(?:hemoglobin|haemoglobin|hgb|hb)[:\s]+(\d+\.?\d*)'],
    'creatinine':        [r'creatinine[:\s]+(\d+\.?\d*)'],
    'alt':               [r'\balt\b[:\s]+(\d+\.?\d*)',r'sgpt[:\s]+(\d+\.?\d*)'],
    'oxygen_saturation': [r'spo2[:\s]+(\d+\.?\d*)',r'oxygen\s*sat[:\s]+(\d+\.?\d*)',r'o2\s*sat[:\s]+(\d+\.?\d*)'],
    'hemoglobin':        [r'hemoglobin[:\s]+(\d+\.?\d*)',r'hb[:\s]+(\d+\.?\d*)'],
}

RANGES = dict(glucose=(70,350),bmi=(10,60),blood_pressure=(40,150),cholesterol=(100,450),
              hemoglobin=(4,22),creatinine=(0.2,15),alt=(5,600),oxygen_saturation=(50,100))


def predict_from_dict(data: dict) -> dict:
    row  = [float(data.get(f, DEFAULTS[f])) for f in FEATURES]
    X    = np.array(row).reshape(1,-1)
    Xin  = scaler.transform(X) if SCALED else X
    prob = model.predict_proba(Xin)[0]
    idx  = int(np.argmax(prob))
    return {
        'predicted_disease': encoder.classes_[idx],
        'confidence':        round(float(prob[idx]),4),
        'all_probabilities': {encoder.classes_[i]: round(float(p),4) for i,p in enumerate(prob)},
    }


def extract_symptoms(text: str) -> dict:
    tl = text.lower()
    return {sym: int(any(kw in tl for kw in kws)) for sym, kws in SYMPTOM_MAP.items()}


def extract_labs(text: str) -> dict:
    tl = text.lower()
    labs = {}
    for field, patterns in LAB_RE.items():
        for pat in patterns:
            m = re.search(pat, tl)
            if m:
                try:
                    v = float(m.group(1))
                    lo,hi = RANGES.get(field,(0,99999))
                    if lo <= v <= hi:
                        labs[field] = v
                        break
                except:
                    pass
    return labs



@app.route('/health')
def health():
    return jsonify({'status':'ok','model':meta['model'],'accuracy':meta['accuracy'],'classes':meta['classes']})


@app.route('/features')
def features():
    return jsonify({'features':FEATURES,'classes':meta['classes']})


@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(force=True)
    if not data: return jsonify({'error':'No input'}),400
    try:
        return jsonify(predict_from_dict({**DEFAULTS,**data}))
    except Exception as e:
        return jsonify({'error':str(e)}),500


@app.route('/predict/voice', methods=['POST'])
def predict_voice():
    try:
        if request.is_json:
            body       = request.get_json(force=True)
            transcript = body.get('transcript','')
            if not transcript:
                return jsonify({'error':'transcript is required'}),400
        elif 'audio' in request.files:
            try:
                import whisper
                audio = request.files['audio']
                suf   = os.path.splitext(audio.filename)[1] or '.wav'
                with tempfile.NamedTemporaryFile(suffix=suf,delete=False) as tmp:
                    audio.save(tmp.name); tpath = tmp.name
                try:
                    wm = whisper.load_model('base')
                    transcript = wm.transcribe(tpath)['text'].strip()
                finally:
                    os.unlink(tpath)
            except ImportError:
                return jsonify({'error':'openai-whisper not installed. Send transcript JSON instead.'}),400
            body = {}
        else:
            return jsonify({'error':'Send JSON {transcript} or multipart audio file'}),400

        symptoms = extract_symptoms(transcript)
        labs     = extract_labs(transcript)
        merged   = {**DEFAULTS, **labs, **symptoms}
        # Allow caller to override any value
        for k in FEATURES:
            if k in body: merged[k] = body[k]

        result = predict_from_dict(merged)
        return jsonify({**result,
                        'transcript': transcript,
                        'extracted_symptoms': symptoms,
                        'extracted_labs': labs})
    except Exception as e:
        return jsonify({'error':str(e)}),500


@app.route('/predict/image', methods=['POST'])
def predict_image():
    if 'image' not in request.files:
        return jsonify({'error':'Send multipart image field named "image"'}),400
    try:
        try:
            from PIL import Image
            import pytesseract
        except ImportError:
            return jsonify({'error':'Pillow/pytesseract not installed. Run: pip install Pillow pytesseract'}),400

        img_file = request.files['image']
        suf      = os.path.splitext(img_file.filename)[1] or '.png'
        with tempfile.NamedTemporaryFile(suffix=suf, delete=False) as tmp:
            img_file.save(tmp.name); tpath = tmp.name
        try:
            img  = Image.open(tpath).convert('L')
            text = pytesseract.image_to_string(img, config='--psm 6')
        finally:
            os.unlink(tpath)

        labs   = extract_labs(text)
        merged = {**DEFAULTS, **labs}
        result = predict_from_dict(merged)
        return jsonify({**result,
                        'extracted_labs': labs,
                        'fields_found': len(labs),
                        'raw_text_preview': text[:400]})
    except Exception as e:
        return jsonify({'error':str(e)}),500


if __name__ == '__main__':
    print(f"\nChronicCare ML API  →  http://localhost:5000")
    print(f"Model: {meta['model']}  Accuracy: {meta['accuracy']}")
    print(f"Classes: {meta['classes']}\n")
    app.run(host='0.0.0.0', port=5000, debug=False)
