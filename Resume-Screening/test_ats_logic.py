import os
import json
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

model = genai.GenerativeModel('gemini-pro')
resume_text = "Experienced Python Developer with 5 years of experience in Flask, Django, and Machine Learning."
target_role = "Python Developer"

prompt = f"""
Act as an ATS (Applicant Tracking System) expert.
Evaluate the following resume against the role of "{target_role}".

Resume Text:
{resume_text}

Provide the output in the following JSON format ONLY:
{{
    "score": <number between 0 and 100>,
    "reasoning": "<short explanation why>"
}}
"""

try:
    print("Sending request to Gemini...")
    model = genai.GenerativeModel('gemini-2.5-flash')
    response = model.generate_content(prompt)
    print(f"Raw Response: {response.text}")
    
    response_text = response.text.strip()


    if response_text.startswith("```json"):
            response_text = response_text[7:-3]
    elif response_text.startswith("```"):
            response_text = response_text[3:-3]
            
    data = json.loads(response_text)
    print(f"Parsed Data: {data}")
except Exception as e:
    print(f"Error: {e}")
