import sys
import os
import pickle
import json
import re

# Determine base path relative to this script
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ARTIFACTS_DIR = os.path.join(BASE_DIR, 'artifacts')

model_path = os.path.join(ARTIFACTS_DIR, 'model.pkl')
vectorizer_path = os.path.join(ARTIFACTS_DIR, 'vectorizer.pkl')
encoder_path = os.path.join(ARTIFACTS_DIR, 'encoder.pkl')

def cleanResume(resumeText):
    resumeText = re.sub('http\S+\s*', ' ', resumeText)  # remove URLs
    resumeText = re.sub('RT|cc', ' ', resumeText)  # remove RT and cc
    resumeText = re.sub('#\S+', '', resumeText)  # remove hashtags
    resumeText = re.sub('@\S+', '  ', resumeText)  # remove mentions
    resumeText = re.sub('[%s]' % re.escape("""!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~"""), ' ', resumeText)  # remove punctuations
    resumeText = re.sub(r'[^\x00-\x7f]',r' ', resumeText) 
    resumeText = re.sub('\s+', ' ', resumeText)  # remove extra whitespace
    return resumeText

def load_artifacts():
    try:
        with open(model_path, 'rb') as f:
            clf = pickle.load(f)
        with open(vectorizer_path, 'rb') as f:
            word_vectorizer = pickle.load(f)
        with open(encoder_path, 'rb') as f:
            le = pickle.load(f)
        return clf, word_vectorizer, le
    except FileNotFoundError as e:
        print(json.dumps({"error": f"Artifact not found: {str(e)}"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": f"Error loading artifacts: {str(e)}"}))
        sys.exit(1)

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No text provided"}))
        sys.exit(1)

    # Combine all arguments as text (in case quotes were weird) or take the first one
    raw_text = sys.argv[1]
    
    # Load model
    clf, word_vectorizer, le = load_artifacts()

    # Clean text
    cleaned_text = cleanResume(raw_text)

    # Transform
    input_features = word_vectorizer.transform([cleaned_text])

    # Predict Category
    prediction_id = clf.predict(input_features)[0]
    category_name = le.inverse_transform([prediction_id])[0]

    # Predict Probabilities (Confidence)
    # Check if model supports predict_proba
    if hasattr(clf, 'predict_proba'):
        proba = clf.predict_proba(input_features)
        import numpy as np
        confidence = float(np.max(proba) * 100) # Convert numpy float to python float
    else:
        confidence = 0.0

    # Output JSON
    result = {
        "category": category_name,
        "ml_score": round(confidence, 2)
    }
    
    print(json.dumps(result))

if __name__ == "__main__":
    main()
