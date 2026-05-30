import pickle
import os
import re
import numpy as np

def cleanResume(resumeText):
    resumeText = re.sub('http\S+\s*', ' ', resumeText)  # remove URLs
    resumeText = re.sub('RT|cc', ' ', resumeText)  # remove RT and cc
    resumeText = re.sub('#\S+', '', resumeText)  # remove hashtags
    resumeText = re.sub('@\S+', '  ', resumeText)  # remove mentions
    resumeText = re.sub('[%s]' % re.escape("""!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~"""), ' ', resumeText)  # remove punctuations
    resumeText = re.sub(r'[^\x00-\x7f]',r' ', resumeText) 
    resumeText = re.sub('\s+', ' ', resumeText)  # remove extra whitespace
    return resumeText

def load_artifacts(artifacts_dir='artifacts'):
    print(f"Loading artifacts from {artifacts_dir}...")
    with open(os.path.join(artifacts_dir, 'model.pkl'), 'rb') as f:
        clf = pickle.load(f)
    with open(os.path.join(artifacts_dir, 'vectorizer.pkl'), 'rb') as f:
        word_vectorizer = pickle.load(f)
    with open(os.path.join(artifacts_dir, 'encoder.pkl'), 'rb') as f:
        le = pickle.load(f)
    print("Artifacts loaded.")
    return clf, word_vectorizer, le

def predict_category(resume_text, clf, word_vectorizer, le):
    cleaned_resume = cleanResume(resume_text)
    input_features = word_vectorizer.transform([cleaned_resume])
    prediction_id = clf.predict(input_features)[0]
    category_name = le.inverse_transform([prediction_id])[0]
    return category_name

if __name__ == "__main__":
    clf, word_vectorizer, le = load_artifacts()
    
    # Sample 1: Data Science
    sample_resume_ds = """
    Skills * Programming Languages: Python (pandas, numpy, scipy, scikit-learn, matplotlib), Sql, Java, JavaScript/JQuery. * Machine learning: Regression, SVM, Naïve Bayes, KNN, Random Forest, Decision Trees, Boosting techniques, Cluster Analysis, Word Embedding, Sentiment Analysis, Natural Language processing, Dimensionality reduction, Topic Modelling (LDA, NMF), PCA & Neural Nets. * Database Visualizations: Mysql, SqlServer, Cassandra, Hbase, ElasticSearch D3.js, DC.js, Plotly, kibana, matplotlib, ggplot, Tableau. * Others: Regular Expression, HTML, CSS, Angular 6, Logstash, Kafka, Python Flask, Git, Docker, computer vision - Open CV and understanding of Deep learning.Education Details 
    """
    
    # Sample 2: Java Developer (Simulated)
    sample_resume_java = """
    Experienced Java Developer with expertise in Spring Boot, Hibernate, and Microservices architecture. Proficient in Java 8+, SQL, and RESTful API design. Strong background in object-oriented programming and design patterns.
    """

    print("\n--- Prediction Test ---")
    category_ds = predict_category(sample_resume_ds, clf, word_vectorizer, le)
    print(f"Sample 1 Predicted Category: {category_ds}")
    
    category_java = predict_category(sample_resume_java, clf, word_vectorizer, le)
    print(f"Sample 2 Predicted Category: {category_java}")
