import qrcode
import uuid
import firebase_admin
from firebase_admin import credentials, firestore
import os

# 1. Connect to Firebase securely using your Admin Key
# Make sure 'serviceAccountKey.json' is in the same folder as this script
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

def generate_authentic_product(brand_name, product_name):
    print(f"Generating secure QR code for: {brand_name} {product_name}...")
    
    # 2. Create a unique, unguessable ID for this specific product
    product_id = str(uuid.uuid4())
    
    # 3. Create the payload that will be stored inside the QR code
    # We are just storing the ID to keep the QR code clean and fast to scan
    qr_payload = product_id 
    
    # 4. Generate the physical QR Code image
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H, # High error correction
        box_size=10,
        border=4,
    )
    qr.add_data(qr_payload)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Create a folder to save our generated QR codes if it doesn't exist
    if not os.path.exists('generated_qrs'):
        os.makedirs('generated_qrs')
        
    file_path = f"generated_qrs/{brand_name}_{product_id[:8]}.png"
    img.save(file_path)
    
    # 5. Save the product details to your Firebase Database
    # We save this in a new collection called 'authentic_products'
    doc_ref = db.collection('authentic_products').document(product_id)
    doc_ref.set({
        'brand': brand_name,
        'product': product_name,
        'status': 'Authentic',
        'manufactured_date': firestore.SERVER_TIMESTAMP
    })
    
    print(f"✅ Success! QR Code saved to {file_path}")
    print(f"✅ Product {product_id} registered securely in Firebase Firestore.")

if __name__ == "__main__":
    # Let's test it by generating a batch of 3 real products
    generate_authentic_product("Nike", "Air Jordan 1 Retro")
    generate_authentic_product("Nestle", "Premium Water Bottle")
    generate_authentic_product("Samsung", "Galaxy S26 Charger")