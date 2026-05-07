import os
import shutil
import firebase_admin
from firebase_admin import credentials, firestore

# 1. Clear Local Folders
for folder in ['master_logos', 'static/qrs']:
    if os.path.exists(folder):
        shutil.rmtree(folder)
        print(f"🗑️ Deleted local folder: {folder}")
    os.makedirs(folder)

# 2. Clear Firestore
try:
    cred = credentials.Certificate("serviceAccountKey.json")
    firebase_admin.initialize_app(cred)
    db = firestore.client()
    
    docs = db.collection('products').stream()
    count = 0
    for doc in docs:
        doc.reference.delete()
        count += 1
    print(f"🗑️ Wiped {count} products from Firebase Database!")
    print("✅ Database is completely clean and ready for the new system.")
except Exception as e:
    print("Error connecting to Firebase:", e)