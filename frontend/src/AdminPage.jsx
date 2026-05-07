import { useState } from 'react';
import axios from 'axios';

function AdminPage() {
  const [formData, setFormData] = useState({ name: '', brand: '', mfg_date: '', price: '', color: '' });
  const [logos, setLogos] = useState([]);
  const [qrUrl, setQrUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.keys(formData).forEach(key => data.append(key, formData[key]));
    Array.from(logos).forEach(file => data.append('logos', file));

    const res = await axios.post('http://localhost:5000/admin/add-product', data);
    setQrUrl(res.data.qr_url);
    alert("Product Registered Successfully!");
  };

  return (
    <div className="container">
      <h1>Brand Admin Panel</h1>
      <form onSubmit={handleSubmit} className="step-card">
        <input type="text" placeholder="Product Name" onChange={e => setFormData({...formData, name: e.target.value})} required />
        <input type="text" placeholder="Brand Name" onChange={e => setFormData({...formData, brand: e.target.value})} required />
        <input type="date" onChange={e => setFormData({...formData, mfg_date: e.target.value})} required />
        <input type="number" placeholder="Price" onChange={e => setFormData({...formData, price: e.target.value})} required />
        <input type="text" placeholder="Color" onChange={e => setFormData({...formData, color: e.target.value})} required />
        <input type="file" multiple accept="image/*" onChange={e => setLogos(e.target.files)} required />
        <button type="submit" className="verify-button">Register Product & Generate QR</button>
      </form>

      {qrUrl && (
        <div className="result-box success">
          <h3>Generated QR Code:</h3>
          <img src={qrUrl} alt="QR Code" style={{ width: '200px' }} />
          <p>Download and stick this on the product.</p>
        </div>
      )}
    </div>
  );
}

export default AdminPage;