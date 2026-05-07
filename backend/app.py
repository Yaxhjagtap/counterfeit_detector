from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import tensorflow as tf
from tensorflow.keras.models import Model
from PIL import Image
import numpy as np
import io, uuid, os, qrcode, traceback
import firebase_admin
from firebase_admin import credentials, firestore, auth as firebase_auth

app = Flask(__name__)
CORS(app)

# 1. Firebase Setup
try:
    cred = credentials.Certificate("serviceAccountKey.json")
    firebase_admin.initialize_app(cred)
    db = firestore.client()
    print("✅ Firebase Connected!")
except Exception as e:
    print("❌ Firebase Error:", e)

LOGO_FOLDER = 'master_logos'
QR_FOLDER = 'static/qrs'
for folder in [LOGO_FOLDER, QR_FOLDER]:
    if not os.path.exists(folder): 
        os.makedirs(folder)

# ==========================================
# 2. Load Model & Identity Matcher (ADVANCED PATCH)
# ==========================================
print("Loading AI Brain...")

# --- THE MONKEY PATCH ---
# Keras 3 ignores custom_objects for core layers, so we forcefully intercept Dense.__init__
original_dense_init = tf.keras.layers.Dense.__init__

def patched_dense_init(self, *args, **kwargs):
    # Strip out the problematic parameter if it exists
    kwargs.pop('quantization_config', None)
    # Pass everything else to the original Dense layer
    original_dense_init(self, *args, **kwargs)

# Apply the patch directly to TensorFlow's core
tf.keras.layers.Dense.__init__ = patched_dense_init
# ------------------------

# Now load the model normally (no custom_objects needed)
full_model = tf.keras.models.load_model('counterfeit_detector.keras')

try:
    feature_extractor = Model(inputs=full_model.input, outputs=full_model.get_layer('feature_layer').output)
except:
    feature_extractor = Model(inputs=full_model.input, outputs=full_model.layers[-3].output)
print("✅ Identity Matching Engine Ready!")

def get_embedding(img_bytes):
    img = Image.open(io.BytesIO(img_bytes)).convert('RGB').resize((224, 224))
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0)
    return feature_extractor.predict(img_array).flatten()

def calculate_cosine_similarity(v1, v2):
    v1, v2 = np.array(v1).flatten(), np.array(v2).flatten()
    sim = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2))
    return float(sim)

@app.route('/static/qrs/<path:filename>')
def serve_qr(filename):
    return send_from_directory(QR_FOLDER, filename)

# ==========================================
# SUPER ADMIN: CREATE BRAND CREDENTIALS
# ==========================================
@app.route('/super-admin/create-brand', methods=['POST'])
def create_brand():
    data = request.json
    secret_key = data.get('admin_secret')
    
    if secret_key != "NEXUS_MASTER_2026":
        return jsonify({"error": "Unauthorized"}), 403

    try:
        user = firebase_auth.create_user(
            email=data['email'],
            password=data['password'],
            display_name=data['brand_name']
        )
        db.collection('brands').document(user.uid).set({
            "brand_name": data['brand_name'],
            "email": data['email'],
            "role": "brand",
            "created_at": firestore.SERVER_TIMESTAMP
        })
        return jsonify({"status": "success", "message": f"Brand {data['brand_name']} authorized successfully!"})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

# ==========================================
# BRAND ADMIN: MULTI-QUANTITY REGISTRATION
# ==========================================
@app.route('/admin/add-product', methods=['POST'])
def add_product():
    try:
        data = request.form
        logo_file = request.files['logo']
        quantity = int(data.get('quantity', 1))
        
        # Generates an 8-character Batch ID
        batch_id = uuid.uuid4().hex[:8].upper()
        logo_path = os.path.join(LOGO_FOLDER, f"batch_{batch_id}.jpg")
        logo_file.save(logo_path)

        generated_items = []
        for i in range(quantity):
            # Generates an 8-character unique Product ID (Under 10 digits)
            product_id = uuid.uuid4().hex[:8].upper()
            
            qr_img = qrcode.make(product_id)
            qr_filename = f"{product_id}.png"
            qr_img.save(os.path.join(QR_FOLDER, qr_filename))
            qr_url = f"http://localhost:5000/static/qrs/{qr_filename}"

            product_data = {
                "id": product_id,
                "batch_id": batch_id,
                "name": data['name'],
                "brand": data['brand'],
                "price": data['price'],
                "mfg_date": data['mfg_date'],
                "colors": data['colors'], 
                "quantity_batch": quantity,
                "master_logo_path": logo_path,
                "qr_url": qr_url,
                "timestamp": firestore.SERVER_TIMESTAMP
            }
            db.collection('products').document(product_id).set(product_data)
            generated_items.append({"id": product_id, "qr_url": qr_url})

        return jsonify({"status": "success", "message": f"Generated {quantity} authentic items.", "items": generated_items})
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

# ==========================================
# CONSUMER: VERIFICATION
# ==========================================
@app.route('/verify', methods=['POST'])
def verify_product():
    try:
        user_img_bytes = request.files['image'].read()
        qr_data = request.form.get('qr_data')
        expected_id = request.form.get('expected_id')

        qr_matching_status = "Fail"
        ai_matching_score = 0.0
        final_result = ""
        color = "danger"
        p_info = None

        doc = db.collection('products').document(qr_data).get()
        
        # 1. QR Database Check & ID Match
        if doc.exists:
            p_info = doc.to_dict()
            if 'timestamp' in p_info: 
                p_info['timestamp'] = str(p_info['timestamp'])
            
            # Note: Changed from expected_name to expected_id based on your new logic
            if p_info['id'].upper() == expected_id.upper():
                qr_matching_status = "Success"
            else:
                qr_matching_status = "Fail (Typed ID mismatch)"

            # 2. Visual AI Check (Only run if QR exists in DB)
            master_path = p_info['master_logo_path']
            if os.path.exists(master_path):
                user_feat = get_embedding(user_img_bytes)
                with open(master_path, 'rb') as f:
                    master_feat = get_embedding(f.read())
                ai_matching_score = calculate_cosine_similarity(user_feat, master_feat) * 100
            else:
                return jsonify({"error": "Master logo missing on server"}), 500
        else:
            qr_matching_status = "Fail (Invalid QR)"

        # 3. Final Logic Implementation
        
        # Condition A: Counterfeit (QR Fail OR AI < 40%)
        if qr_matching_status != "Success" or ai_matching_score < 40:
            final_result = "Counterfeit Detected"
            color = "danger"
            
        # Condition B: Authentic (QR Success AND AI >= 60%)
        elif qr_matching_status == "Success" and ai_matching_score >= 60:
            final_result = "Product is 100% Authentic Product"
            color = "success"
            
        # Condition C: Suspicious (QR Success AND AI between 40 and 60)
        elif qr_matching_status == "Success" and 40 <= ai_matching_score < 60:
            final_result = "Suspicious Visuals but QR verified successfully"
            color = "warning"

        return jsonify({
            "qr_matching": qr_matching_status,
            "visual_matching_score": f"{round(ai_matching_score, 2)}%",
            "final_result": final_result,
            "color": color,
            "product_details": p_info if qr_matching_status == "Success" else "Unavailable"
        })

    except Exception as e:
        print("!!! VERIFY ERROR !!!")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)