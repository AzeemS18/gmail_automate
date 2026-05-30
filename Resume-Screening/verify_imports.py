import flask
import numpy
import PyPDF2
import nltk
import google.generativeai
from dotenv import load_dotenv
import sklearn
try:
    import pickle
    print("All imports successful")
except ImportError as e:
    print(f"Import failed: {e}")
