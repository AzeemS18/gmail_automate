from flask import Flask, request, jsonify, render_template
import json
import pickle
import os
import re
import numpy as np
import PyPDF2
import nltk
nltk.download('punkt', quiet=True)
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

from train_model import cleanResume 

app = Flask(__name__)

# Load artifacts
ARTIFACTS_DIR = 'artifacts'
model_path = os.path.join(ARTIFACTS_DIR, 'model.pkl')
vectorizer_path = os.path.join(ARTIFACTS_DIR, 'vectorizer.pkl')
encoder_path = os.path.join(ARTIFACTS_DIR, 'encoder.pkl')

print("Loading model artifacts...")
with open(model_path, 'rb') as f:
    clf = pickle.load(f)
with open(vectorizer_path, 'rb') as f:
    word_vectorizer = pickle.load(f)
with open(encoder_path, 'rb') as f:
    le = pickle.load(f)
print("Model artifacts loaded.")

def extract_text_from_pdf(pdf_file):
    reader = PyPDF2.PdfReader(pdf_file)
    text = ""
    for page in reader.pages:
        text += page.extract_text()
    return text

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if 'resume' not in request.files:
        return jsonify({'error': 'No file part'})
    
    file = request.files['resume']
    if file.filename == '':
        return jsonify({'error': 'No selected file'})
    
    if file and file.filename.endswith('.pdf'):
        try:
            # Extract text
            resume_text = extract_text_from_pdf(file)
            cleaned_text = cleanResume(resume_text)
            
            # Vectorize
            input_features = word_vectorizer.transform([cleaned_text])
            
            # Predict
            prediction_id = clf.predict(input_features)[0]
            category_name = le.inverse_transform([prediction_id])[0]
            
            # Get probabilities (optional, KNN supports it)
            proba = clf.predict_proba(input_features)
            score = np.max(proba) * 100 
            


            # --- GEMINI ATS SCORING ---
            target_role = request.form.get('role', 'General')
            
            try:
                model = genai.GenerativeModel('gemini-2.5-flash')
                prompt = f"""
                Act as an ATS (Applicant Tracking System) expert.
                Evaluate the following resume against the role of "{target_role}".
                
                Resume Text:
                {resume_text}
                
                Provide the output in the following JSON format ONLY:
                {{
                    "score": <number between 0 and 100>,
                    "reasoning": "<short explanation why>",
                    "experience": "<years of experience or 'Fresher'>",
                    "skills": [<list of matching key skills extracted from resume>],
                    "role": "{target_role}"
                }}
                """
                response = model.generate_content(prompt)
                
                # Clean and parse JSON response
                response_text = response.text.strip()
                
                if response_text.startswith("```json"):
                     response_text = response_text[7:-3]
                elif response_text.startswith("```"):
                     response_text = response_text[3:-3]
                     
                ats_data = json.loads(response_text)
                final_score = ats_data.get('score', 0)
                reasoning = ats_data.get('reasoning', '')
                
                # --- SAVE TO RESUMES.JSON ---
                import uuid
                from datetime import datetime
                
                resume_entry = {
                    "id": str(uuid.uuid4()),
                    "created_at": datetime.utcnow().isoformat() + "Z", # UTC timestamp
                    "resume_text_content": resume_text,
                    "file_name": file.filename,
                    "file_url": os.path.abspath(os.path.join(ARTIFACTS_DIR, file.filename)), # Storing absolute path as placeholder
                    "ats_score": str(final_score),
                    "ai_analysis": ats_data,
                    "status": "new",
                    "interview_date": None,
                    "email_body": None,
                    "attachment_path": None,
                    "matched_skills": ats_data.get('skills', []),
                    "owner_id": None,
                    "role": target_role,
                    "skill_fit": final_score, # Using ATS score as skill fit for now
                    "experience": ats_data.get('experience', "Fresher"),
                    "resume_text": None
                }

                resumes_file = 'resumes.json'
                if os.path.exists(resumes_file):
                    with open(resumes_file, 'r') as f:
                        try:
                            resumes_data = json.load(f)
                            if not isinstance(resumes_data, list):
                                resumes_data = []
                        except json.JSONDecodeError:
                            resumes_data = []
                else:
                    resumes_data = []

                resumes_data.append(resume_entry)

                with open(resumes_file, 'w') as f:
                    json.dump(resumes_data, f, indent=4)
                
            except Exception as e:
                print(f"Gemini ATS Error: {e}")
                import traceback
                traceback.print_exc()

                final_score = 0
                reasoning = "Could not calculate score available."

            # Update category name if needed or keep ML prediction
            # For now, we return both or mix them. 
            # We will use the Gemini score for the gauge.

            return jsonify({
                'category': category_name, # ML prediction
                'score': final_score,      # Gemini Score
                'reasoning': reasoning,
                'text_preview': resume_text[:200] + "..."
            })
        except Exception as e:
            return jsonify({'error': str(e)})
            
    return jsonify({'error': 'Invalid file type. Please upload a PDF.'})



if __name__ == '__main__':

    app.run(debug=True, port=5000)
