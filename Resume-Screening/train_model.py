import numpy as np
import pandas as pd
import re
import nltk
import pickle
import os
from sklearn.naive_bayes import MultinomialNB
from sklearn.multiclass import OneVsRestClassifier
from sklearn import metrics
from sklearn.metrics import accuracy_score
from pandas.plotting import scatter_matrix
from sklearn.neighbors import KNeighborsClassifier
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import LabelEncoder

# Ensure NLTK data is downloaded
nltk.download('stopwords')
nltk.download('punkt')
from nltk.corpus import stopwords
import string

def cleanResume(resumeText):
    resumeText = re.sub('http\S+\s*', ' ', resumeText)  # remove URLs
    resumeText = re.sub('RT|cc', ' ', resumeText)  # remove RT and cc
    resumeText = re.sub('#\S+', '', resumeText)  # remove hashtags
    resumeText = re.sub('@\S+', '  ', resumeText)  # remove mentions
    resumeText = re.sub('[%s]' % re.escape("""!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~"""), ' ', resumeText)  # remove punctuations
    resumeText = re.sub(r'[^\x00-\x7f]',r' ', resumeText) 
    resumeText = re.sub('\s+', ' ', resumeText)  # remove extra whitespace
    return resumeText

def train():
    print("Loading dataset...")
    resumeDataSet = pd.read_csv('resume_dataset.csv', encoding='utf-8')
    resumeDataSet['cleaned_resume'] = ''
    
    print("Cleaning resumes...")
    resumeDataSet['cleaned_resume'] = resumeDataSet.Resume.apply(lambda x: cleanResume(x))
    
    print("Encoding categories...")
    var_mod = ['Category']
    le = LabelEncoder()
    for i in var_mod:
        resumeDataSet[i] = le.fit_transform(resumeDataSet[i])
        
    requiredText = resumeDataSet['cleaned_resume'].values
    requiredTarget = resumeDataSet['Category'].values
    
    print("Vectorizing text...")
    word_vectorizer = TfidfVectorizer(
        sublinear_tf=True,
        stop_words='english',
        max_features=1500)
    word_vectorizer.fit(requiredText)
    WordFeatures = word_vectorizer.transform(requiredText)
    
    print("Splitting data...")
    X_train, X_test, y_train, y_test = train_test_split(WordFeatures, requiredTarget, random_state=0, test_size=0.2)
    
    print("Training K-Neighbors Classifier...")
    clf = OneVsRestClassifier(KNeighborsClassifier())
    clf.fit(X_train, y_train)
    
    print("Evaluating model...")
    prediction = clf.predict(X_test)
    print('Accuracy of KNeighbors Classifier on training set: {:.2f}'.format(clf.score(X_train, y_train)))
    print('Accuracy of KNeighbors Classifier on test set: {:.2f}'.format(clf.score(X_test, y_test)))
    print("\n Classification report:\n%s\n" % (metrics.classification_report(y_test, prediction)))
    
    # Save artifacts
    artifacts_dir = 'artifacts'
    if not os.path.exists(artifacts_dir):
        os.makedirs(artifacts_dir)
        
    print(f"Saving artifacts to {artifacts_dir}...")
    with open(os.path.join(artifacts_dir, 'model.pkl'), 'wb') as f:
        pickle.dump(clf, f)
        
    with open(os.path.join(artifacts_dir, 'vectorizer.pkl'), 'wb') as f:
        pickle.dump(word_vectorizer, f)
        
    with open(os.path.join(artifacts_dir, 'encoder.pkl'), 'wb') as f:
        pickle.dump(le, f)
        
    print("Done.")

if __name__ == "__main__":
    train()
