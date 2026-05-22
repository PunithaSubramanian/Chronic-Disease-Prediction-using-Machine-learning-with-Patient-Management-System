"""
Image Prediction Processor
Uses Tesseract OCR to extract lab values from uploaded report images.
"""

import re, json
from pathlib import Path

LAB_PATTERNS = {
    'glucose':           [r'(?:glucose|blood\s*sugar|fasting\s*glucose)[^\d]*(\d+\.?\d*)',
                          r'(?:gluc)[^\d]*(\d+\.?\d*)'],
    'bmi':               [r'bmi[^\d]*(\d+\.?\d*)'],
    'blood_pressure':    [r'(?:diastolic|dbp)[^\d]*(\d+\.?\d*)',
                          r'blood\s*pressure[^\d]*\d+[/\\](\d+)'],  # extract diastolic
    'cholesterol':       [r'(?:total\s*cholesterol|cholesterol)[^\d]*(\d+\.?\d*)'],
    'hemoglobin':        [r'(?:hemoglobin|haemoglobin|hb|hgb)[^\d]*(\d+\.?\d*)'],
    'creatinine':        [r'creatinine[^\d]*(\d+\.?\d*)'],
    'alt':               [r'(?:\balt\b|sgpt)[^\d]*(\d+\.?\d*)'],
    'oxygen_saturation': [r'(?:spo2|oxygen\s*sat|o2\s*sat)[^\d]*(\d+\.?\d*)'],
}

NORMAL_RANGES = {
    'glucose':           (70, 300),
    'bmi':               (10, 60),
    'blood_pressure':    (40, 140),
    'cholesterol':       (100, 400),
    'hemoglobin':        (5, 20),
    'creatinine':        (0.3, 15),
    'alt':               (5, 500),
    'oxygen_saturation': (50, 100),
}


def extract_labs_from_text(text: str) -> dict:
    text_lower = text.lower()
    labs = {}
    for field, patterns in LAB_PATTERNS.items():
        for pattern in patterns:
            match = re.search(pattern, text_lower)
            if match:
                try:
                    val = float(match.group(1))
                    lo, hi = NORMAL_RANGES[field]
                    if lo <= val <= hi:
                        labs[field] = val
                        break
                except (ValueError, IndexError):
                    continue
    return labs


def ocr_image(image_path: str) -> str:
    try:
        from PIL import Image
        import pytesseract
        img = Image.open(image_path)
        img = img.convert('L')
        text = pytesseract.image_to_string(img, config='--psm 6')
        return text
    except ImportError:
        raise RuntimeError("Install: pip install Pillow pytesseract  AND  sudo apt install tesseract-ocr")
    except Exception as e:
        raise RuntimeError(f"OCR failed: {e}")


def process_image(image_path: str) -> dict:
    raw_text = ocr_image(image_path)
    labs     = extract_labs_from_text(raw_text)
    return {'labs': labs, 'raw_text': raw_text, 'fields_found': len(labs)}


if __name__ == '__main__':
    test_text = """
    LABORATORY REPORT
    Patient: John Doe
    
    Glucose (Fasting):   145 mg/dL
    Hemoglobin:          12.5 g/dL
    Creatinine:          1.8 mg/dL
    ALT (SGPT):          65 U/L
    Total Cholesterol:   240 mg/dL
    SpO2:                96%
    """
    result = extract_labs_from_text(test_text)
    print(json.dumps(result, indent=2))
