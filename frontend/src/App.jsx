import { useState, useRef, useCallback, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, Link, Navigate } from 'react-router-dom';
import axios from 'axios';
import { collection, getDocs, doc, getDoc, query, where, addDoc } from 'firebase/firestore';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { db, app as firebaseApp } from './firebase';
import Webcam from 'react-webcam';
import { Scanner } from '@yudiel/react-qr-scanner';
import Select from 'react-select'; 
import Cropper from 'react-easy-crop'; 
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { FaGoogle, FaShieldAlt, FaBars, FaTimes, FaCamera, FaQrcode, FaCheckCircle, FaExclamationTriangle, FaTimesCircle, FaUserShield, FaBoxOpen, FaMoon, FaSun, FaHistory, FaSearch, FaInfoCircle, FaFingerprint, FaGem, FaLaptopCode } from 'react-icons/fa';

const auth = getAuth(firebaseApp);
const provider = new GoogleAuthProvider();

export default function App() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState('guest'); 
  const [darkMode, setDarkMode] = useState(true);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        const brandDoc = await getDoc(doc(db, "brands", currentUser.uid));
        if (brandDoc.exists()) {
          setRole('brand');
        } else {
          setRole('user');
        }
        setUser(currentUser);
      } else {
        setUser(null);
        setRole('guest');
      }
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 border-[6px] border-gray-200 dark:border-gray-800 border-t-amber-500 rounded-full animate-spin shadow-[0_0_15px_rgba(245,158,11,0.5)] mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400 font-bold tracking-widest uppercase text-sm md:text-base">Securing Connection...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 dark:bg-black text-gray-900 dark:text-gray-100 font-sans flex flex-col transition-colors duration-300">
        <Navbar user={user} role={role} darkMode={darkMode} setDarkMode={setDarkMode} />
        <div className="flex-grow flex flex-col relative z-10">
          <Routes>
            <Route path="/" element={user ? <Navigate to={role === 'brand' ? '/dashboard' : '/verify'} replace /> : <LandingView />} />
            <Route path="/consumer-login" element={user ? <Navigate to="/verify" replace /> : <UserLoginView />} />
            <Route path="/brand-login" element={user ? <Navigate to="/dashboard" replace /> : <BrandLoginView />} />
            <Route path="/dashboard" element={user && role === 'brand' ? <BrandDashboard user={user} /> : <Navigate to="/brand-login" replace />} />
            <Route path="/verify" element={user && role === 'user' ? <VerifierView user={user} /> : <Navigate to="/consumer-login" replace />} />
            <Route path="/admin" element={<SuperAdminView />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

// ==========================================
// LUXURY NAVBAR
// ==========================================
function Navbar({ user, role, darkMode, setDarkMode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const logout = () => { 
    signOut(auth); 
    navigate('/', { replace: true }); 
    setMenuOpen(false); 
  };

  return (
    <nav className="bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800 px-4 md:px-6 py-4 sticky top-0 z-50 shadow-sm transition-colors">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to={user ? (role === 'brand' ? '/dashboard' : '/verify') : '/'} className="text-xl md:text-2xl flex items-center gap-2 group">
          <FaFingerprint className="text-amber-500 text-2xl md:text-3xl group-hover:scale-110 transition-transform" />
          <span className="font-light tracking-wide text-gray-800 dark:text-gray-200 hidden sm:inline">Counterfeit</span>
          <span className="font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-amber-500 to-orange-500">Detector</span>
        </Link>
        
        <div className="hidden md:flex items-center gap-8">
          {!user && (
            <>
              <Link to="/" className="font-semibold text-gray-600 dark:text-gray-300 hover:text-amber-500 dark:hover:text-amber-400 transition-colors">Home</Link>
              <Link to="/consumer-login" className="font-semibold text-gray-600 dark:text-gray-300 hover:text-amber-500 dark:hover:text-amber-400 transition-colors">Consumer Portal</Link>
              <Link to="/brand-login" className="border border-amber-500 text-amber-600 dark:text-amber-400 px-5 py-2 rounded-full font-bold hover:bg-gradient-to-r hover:from-amber-500 hover:to-orange-500 hover:text-white hover:border-transparent transition-all shadow-[0_0_15px_rgba(245,158,11,0.1)] hover:shadow-[0_0_20px_rgba(245,158,11,0.4)]">Brand Access</Link>
            </>
          )}

          {user && (
            <button onClick={logout} className="bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/50 px-5 py-2 rounded-full font-bold hover:bg-red-500 hover:text-white transition-all">Secure Logout</button>
          )}

          <button onClick={() => setDarkMode(!darkMode)} className="text-xl p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors border border-transparent dark:border-gray-800">
            {darkMode ? <FaSun className="text-amber-400" /> : <FaMoon className="text-gray-600" />}
          </button>
        </div>

        <div className="md:hidden flex items-center gap-3">
          <button onClick={() => setDarkMode(!darkMode)} className="text-xl p-2">
            {darkMode ? <FaSun className="text-amber-400" /> : <FaMoon className="text-gray-600" />}
          </button>
          <button className="text-2xl text-gray-800 dark:text-white p-2" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-white dark:bg-black flex flex-col p-6 gap-6 border-b border-gray-200 dark:border-gray-800 shadow-2xl">
           {!user ? (
            <>
              <Link to="/" onClick={()=>setMenuOpen(false)} className="font-bold text-lg">Home</Link>
              <Link to="/consumer-login" onClick={()=>setMenuOpen(false)} className="font-bold text-lg">Consumer Portal</Link>
              <Link to="/brand-login" onClick={()=>setMenuOpen(false)} className="font-bold text-lg text-amber-500">Brand Access</Link>
            </>
          ) : (
            <button onClick={logout} className="text-red-500 font-bold text-lg text-left">Secure Logout</button>
          )}
        </div>
      )}
    </nav>
  );
}

// ==========================================
// 1. PREMIUM LANDING PAGE
// ==========================================
function LandingView() {
  const navigate = useNavigate();
  return (
    <div className="flex-grow flex flex-col relative bg-white dark:bg-black overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[60vw] md:w-[40vw] h-[60vw] md:h-[40vw] bg-amber-400/20 dark:bg-amber-600/20 rounded-full blur-[80px] md:blur-[100px] animate-float pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] md:w-[30vw] h-[50vw] md:h-[30vw] bg-orange-400/20 dark:bg-orange-600/20 rounded-full blur-[80px] md:blur-[100px] animate-float pointer-events-none" style={{animationDelay: '3s'}}></div>

      <div className="relative flex-grow flex items-center justify-center min-h-[90vh] z-10 py-12">
        <div className="text-center px-6 max-w-5xl">
          <div className="inline-flex items-center justify-center p-4 md:p-5 rounded-2xl md:rounded-3xl bg-white/50 dark:bg-white/5 backdrop-blur-xl border border-gray-200 dark:border-gray-800 mb-6 md:mb-8 shadow-xl animate-pulse-gold">
            <FaGem className="text-4xl md:text-5xl text-amber-500" />
          </div>
          <h1 className="text-4xl sm:text-6xl md:text-8xl font-black tracking-tight mb-4 md:mb-6 text-gray-900 dark:text-white">
            Absolute <br className="sm:hidden" /><span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-400 via-yellow-500 to-orange-500">Authenticity.</span>
          </h1>
          <p className="text-base sm:text-xl md:text-2xl text-gray-600 dark:text-gray-400 mb-10 md:mb-12 max-w-3xl mx-auto font-light leading-relaxed">
            The gold standard in supply chain security. Verify premium goods instantly using AI-driven visual matrices and immutable cryptographic QR registries.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-center px-4 sm:px-0">
            <button onClick={() => navigate('/consumer-login')} className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white px-8 py-4 md:px-10 md:py-5 rounded-2xl font-bold text-lg transition-transform hover:scale-105 shadow-[0_10px_30px_rgba(245,158,11,0.3)] border border-amber-400/50">
              Verify a Product
            </button>
            <button onClick={() => navigate('/brand-login')} className="w-full sm:w-auto bg-white dark:bg-black border-2 border-gray-200 dark:border-gray-800 hover:border-amber-500 dark:hover:border-amber-500 text-gray-900 dark:text-white px-8 py-4 md:px-10 md:py-5 rounded-2xl font-bold text-lg transition-colors shadow-lg">
              Enterprise Suite
            </button>
          </div>
        </div>
      </div>

      <div className="py-20 md:py-32 relative z-10 bg-gray-50/50 dark:bg-black/50 backdrop-blur-lg border-y border-gray-200 dark:border-gray-900">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-5xl font-black mb-12 md:mb-20 text-gray-900 dark:text-white">
            <FaShieldAlt className="inline mr-2 md:mr-4 text-amber-500" /> The Verification Protocol
          </h2>
          <div className="grid md:grid-cols-3 gap-8 md:gap-12">
            <div className="p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 hover:border-amber-500/50 transition-all hover:shadow-[0_10px_40px_rgba(245,158,11,0.1)] group">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center text-2xl md:text-3xl mx-auto mb-6 md:mb-8 font-black group-hover:scale-110 transition-transform">1</div>
              <h3 className="text-xl md:text-2xl font-extrabold mb-3 md:mb-4 text-gray-900 dark:text-white">Secure Issue</h3>
              <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 leading-relaxed font-light">Brands generate mathematically unique, blockchain-ready QR codes tied to an exact visual master-file.</p>
            </div>
            <div className="p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 hover:border-amber-500/50 transition-all hover:shadow-[0_10px_40px_rgba(245,158,11,0.1)] group">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center text-2xl md:text-3xl mx-auto mb-6 md:mb-8 font-black group-hover:scale-110 transition-transform">2</div>
              <h3 className="text-xl md:text-2xl font-extrabold mb-3 md:mb-4 text-gray-900 dark:text-white">Matrix Scan</h3>
              <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 leading-relaxed font-light">Consumers scan the physical QR and capture the product logo. Our system isolates the visual data structure.</p>
            </div>
            <div className="p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 hover:border-amber-500/50 transition-all hover:shadow-[0_10px_40px_rgba(245,158,11,0.1)] group">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center text-2xl md:text-3xl mx-auto mb-6 md:mb-8 font-black group-hover:scale-110 transition-transform">3</div>
              <h3 className="text-xl md:text-2xl font-extrabold mb-3 md:mb-4 text-gray-900 dark:text-white">AI Analysis</h3>
              <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 leading-relaxed font-light">A Deep Convolutional Network compares the visual DNA against the master file, neutralizing high-tier counterfeits instantly.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="py-20 md:py-32 relative z-10 bg-white dark:bg-black">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center justify-center p-4 rounded-full bg-amber-100 dark:bg-amber-900/20 mb-6 md:mb-8">
            <FaInfoCircle className="text-2xl md:text-3xl text-amber-600 dark:text-amber-400" />
          </div>
          <h2 className="text-3xl md:text-5xl font-black mb-6 md:mb-8 text-gray-900 dark:text-white">Why Counterfeit Detector?</h2>
          <p className="text-base md:text-xl text-gray-600 dark:text-gray-400 leading-relaxed md:leading-loose font-light">
            Traditional QR codes are easily cloned. Holograms can be faked. <strong>Counterfeit Detector</strong> merges dual-factor physical authentication (Unique ID + QR) with cutting-edge Deep Learning. By scoring the structural similarity of the logo's physical print, we ensure the item in your hand is exactly what left the manufacturer's vault.
          </p>
        </div>
      </div>

      <footer className="bg-gray-100 dark:bg-gray-950 py-12 md:py-16 border-t border-gray-200 dark:border-gray-900 text-center relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-center gap-2 md:gap-3 text-2xl md:text-3xl font-black text-gray-900 dark:text-white mb-6 md:mb-8">
            <FaFingerprint className="text-amber-500" /> Counterfeit Detector
          </div>
          <p className="mb-8 md:mb-10 text-gray-500 dark:text-gray-400 font-light text-base md:text-lg">The apex of global supply chain integrity.</p>
          <div className="flex flex-wrap justify-center gap-6 md:gap-8 mb-8 md:mb-10 text-xs md:text-sm font-bold uppercase tracking-widest text-gray-400 dark:text-gray-600">
            <Link to="/admin" className="hover:text-amber-500 transition-colors">Admin Gateway</Link>
            <a href="#" className="hover:text-amber-500 transition-colors">Privacy</a>
            <a href="#" className="hover:text-amber-500 transition-colors">Terms</a>
          </div>
          <p className="text-xs md:text-sm text-gray-400 dark:text-gray-700">&copy; 2026 Counterfeit Detector. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

// ==========================================
// 2. LUXURY AUTH COMPONENTS
// ==========================================
function UserLoginView() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleEmailAuth = async (isSignUp) => {
    try {
      if (isSignUp) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
      navigate('/verify', { replace: true });
    } catch (e) { alert(e.message); }
  };

  const handleGoogle = async () => {
    try { 
      await signInWithPopup(auth, provider); 
      navigate('/verify', { replace: true }); 
    } catch (e) { alert(e.message); }
  };

  return (
    <div className="flex-grow flex items-center justify-center p-4 md:p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-orange-500/5 dark:from-amber-500/10 dark:to-orange-500/5 z-0"></div>
      
      <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-2xl p-6 md:p-10 rounded-[2rem] shadow-2xl w-full max-w-md border border-white/50 dark:border-gray-700/50 z-10 mx-2">
        <h2 className="text-2xl md:text-3xl font-black mb-2 md:mb-3 text-center text-gray-900 dark:text-white">Consumer Vault</h2>
        <p className="text-sm md:text-base text-gray-500 dark:text-gray-400 text-center mb-8 md:mb-10 font-light">Access your personal verification history.</p>
        
        <button onClick={handleGoogle} className="w-full flex items-center justify-center gap-3 bg-white dark:bg-black border border-gray-200 dark:border-gray-800 py-3 md:py-4 rounded-xl md:rounded-2xl font-bold text-gray-700 dark:text-gray-200 hover:border-amber-500 transition-all mb-6 md:mb-8 shadow-sm text-sm md:text-base">
          <FaGoogle className="text-amber-500 text-lg md:text-xl" /> Authenticate with Google
        </button>
        
        <div className="relative flex py-3 md:py-4 items-center mb-3 md:mb-4">
          <div className="flex-grow border-t border-gray-200 dark:border-gray-800"></div>
          <span className="flex-shrink-0 mx-3 md:mx-4 text-gray-400 text-[10px] md:text-xs font-bold uppercase tracking-widest">Or Use Email</span>
          <div className="flex-grow border-t border-gray-200 dark:border-gray-800"></div>
        </div>

        <input type="email" placeholder="Email Address" className="w-full p-3 md:p-4 mb-3 md:mb-4 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all text-gray-900 dark:text-white text-sm md:text-base" onChange={e=>setEmail(e.target.value)} />
        <input type="password" placeholder="Password" className="w-full p-3 md:p-4 mb-6 md:mb-10 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all text-gray-900 dark:text-white text-sm md:text-base" onChange={e=>setPassword(e.target.value)} />
        
        <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
          <button onClick={() => handleEmailAuth(false)} className="w-full sm:flex-1 bg-gray-900 dark:bg-white hover:bg-black dark:hover:bg-gray-200 text-white dark:text-black py-3 md:py-4 rounded-xl md:rounded-2xl font-bold transition-colors text-sm md:text-base">Log In</button>
          <button onClick={() => handleEmailAuth(true)} className="w-full sm:flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white py-3 md:py-4 rounded-xl md:rounded-2xl font-bold transition-colors shadow-lg shadow-amber-500/30 text-sm md:text-base">Sign Up</button>
        </div>
      </div>
    </div>
  );
}

function BrandLoginView() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async () => {
    try { 
      await signInWithEmailAndPassword(auth, email, password); 
      navigate('/dashboard', { replace: true }); 
    } catch (e) { alert("Invalid Brand Credentials."); }
  };

  return (
    <div className="flex-grow flex items-center justify-center p-4 md:p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-orange-500/5 dark:from-amber-500/10 dark:to-orange-500/5 z-0"></div>
      
      <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-2xl p-6 md:p-10 rounded-[2rem] shadow-2xl w-full max-w-md border-t-[8px] md:border-t-[10px] border-amber-500 z-10 border-x border-b border-x-white/50 border-b-white/50 dark:border-x-gray-800 dark:border-b-gray-800 mx-2">
        <div className="text-center mb-8 md:mb-10">
          <div className="inline-flex items-center justify-center p-4 md:p-5 rounded-full bg-amber-100 dark:bg-amber-900/30 mb-4 md:mb-6">
            <FaUserShield className="text-4xl md:text-5xl text-amber-600 dark:text-amber-500" />
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white">Enterprise Portal</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2 md:mt-3 font-light text-xs md:text-sm">Strictly authorized access. Credentials issued by Super Admin.</p>
        </div>
        <input type="email" placeholder="Corporate Email" className="w-full p-3 md:p-4 mb-4 md:mb-5 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all text-gray-900 dark:text-white text-sm md:text-base" onChange={e=>setEmail(e.target.value)} />
        <input type="password" placeholder="Assigned Password" className="w-full p-3 md:p-4 mb-6 md:mb-10 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all text-gray-900 dark:text-white text-sm md:text-base" onChange={e=>setPassword(e.target.value)} />
        <button onClick={handleLogin} className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-extrabold text-base md:text-lg shadow-lg shadow-amber-500/30 transition-colors">Initiate Secure Login</button>
      </div>
    </div>
  );
}

// ==========================================
// 3. SUPER ADMIN
// ==========================================
function SuperAdminView() {
  const [form, setForm] = useState({ brand_name: '', email: '', password: '', admin_secret: '' });
  const navigate = useNavigate();

  const createBrand = async () => {
    try {
      const res = await axios.post('http://localhost:5000/super-admin/create-brand', form);
      alert(res.data.message || res.data.error);
      navigate('/brand-login', { replace: true });
    } catch (e) { alert("Failed. Bad Admin Secret?"); }
  };

  return (
    <div className="flex-grow flex items-center justify-center p-4 md:p-6 bg-black relative">
       <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-500 via-black to-black"></div>

      <div className="bg-gray-900 p-6 md:p-10 rounded-[2rem] shadow-2xl w-full max-w-md border border-amber-500/30 z-10 relative mx-2">
        <div className="text-center mb-8 md:mb-10">
          <h2 className="text-2xl md:text-3xl font-black text-white mb-2 uppercase tracking-widest text-amber-500">System Core</h2>
          <p className="text-gray-400 text-xs md:text-sm font-light tracking-wide">Provision Enterprise Master Accounts.</p>
        </div>
        <div className="space-y-4 md:space-y-5">
          <input type="text" placeholder="Brand Name (e.g. Rolex)" className="w-full p-3 md:p-4 bg-black text-white border border-gray-800 rounded-xl outline-none focus:border-amber-500 transition-colors text-sm md:text-base" onChange={e=>setForm({...form, brand_name: e.target.value})} />
          <input type="email" placeholder="Brand Email" className="w-full p-3 md:p-4 bg-black text-white border border-gray-800 rounded-xl outline-none focus:border-amber-500 transition-colors text-sm md:text-base" onChange={e=>setForm({...form, email: e.target.value})} />
          <input type="password" placeholder="Brand Password" className="w-full p-3 md:p-4 bg-black text-white border border-gray-800 rounded-xl outline-none focus:border-amber-500 transition-colors text-sm md:text-base" onChange={e=>setForm({...form, password: e.target.value})} />
          <div className="pt-5 md:pt-6 mt-5 md:mt-6 border-t border-gray-800">
            <input type="password" placeholder="MASTER SECRET KEY" className="w-full p-3 md:p-4 bg-black text-amber-500 font-mono tracking-[0.2em] md:tracking-widest border border-amber-900/50 rounded-xl outline-none focus:border-amber-500 text-center text-xs md:text-base" onChange={e=>setForm({...form, admin_secret: e.target.value})} />
          </div>
        </div>
        <button onClick={createBrand} className="w-full mt-8 md:mt-10 bg-amber-600 hover:bg-amber-500 text-white py-4 md:py-5 rounded-xl font-black text-base md:text-lg tracking-widest shadow-[0_0_20px_rgba(217,119,6,0.4)] transition-all uppercase">Provision Brand</button>
      </div>
    </div>
  );
}

// ==========================================
// 4. BRAND DASHBOARD
// ==========================================
const colorOptions = [{ value: 'Red', label: 'Red' }, { value: 'Blue', label: 'Blue' }, { value: 'Gold', label: 'Gold' }, { value: 'Black', label: 'Black' }];
const reactSelectStyles = {
  control: (base) => ({ ...base, background: 'transparent', borderColor: 'currentColor', padding: '2px md:4px', borderRadius: '1rem', opacity: 0.8 }),
  menu: (base) => ({ ...base, background: '#111', color: 'white', borderRadius: '1rem', overflow: 'hidden' }),
  option: (base, state) => ({ ...base, background: state.isFocused ? '#333' : 'transparent', color: 'white' }),
  multiValue: (base) => ({ ...base, background: '#F59E0B', borderRadius: '0.5rem' }),
  multiValueLabel: (base) => ({ ...base, color: 'white', fontWeight: 'bold' }),
  multiValueRemove: (base) => ({ ...base, color: 'white', ':hover': { backgroundColor: '#D97706', color: 'white' } })
};

function BrandDashboard({ user }) {
  const brandName = user?.displayName || 'Brand';
  const [adminForm, setAdminForm] = useState({ name: '', price: '', mfg_date: new Date(), colors: [], quantity: 1 });
  const [masterFile, setMasterFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchHistory = async () => {
    if (!user) return;
    const q = query(collection(db, "products"), where("brand", "==", brandName));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach(doc => items.push(doc.data()));
    items.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
    setHistory(items);
  };
  useEffect(() => { fetchHistory(); }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append('name', adminForm.name); data.append('brand', brandName);
    data.append('price', adminForm.price); data.append('mfg_date', adminForm.mfg_date.toISOString().split('T')[0]);
    data.append('quantity', adminForm.quantity); data.append('colors', adminForm.colors.map(c => c.value).join(', '));
    data.append('logo', masterFile);

    try {
      const res = await axios.post('http://localhost:5000/admin/add-product', data);
      alert(res.data.message); fetchHistory(); setSearchTerm(''); 
    } catch (err) { alert("Registration Failed."); }
    setLoading(false);
  };

  const filteredHistory = history.filter(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()) || i.id.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="max-w-[1400px] mx-auto w-full p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 mt-2 md:mt-4">
      <div className="lg:col-span-1 bg-white dark:bg-gray-900/50 p-6 md:p-8 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 h-fit backdrop-blur-md">
        <h3 className="text-xl md:text-2xl font-black border-b border-gray-200 dark:border-gray-800 pb-4 md:pb-6 mb-6 md:mb-8 text-gray-900 dark:text-white"><FaBoxOpen className="inline mr-2 md:mr-3 text-amber-500" /> Create Batch</h3>
        <form onSubmit={handleSubmit} className="space-y-5 md:space-y-6">
          <div><label className="block text-[10px] md:text-xs font-bold uppercase tracking-widest mb-2 text-gray-500 dark:text-gray-400">Product Name</label><input type="text" className="w-full p-3 md:p-4 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl outline-none focus:border-amber-500 transition-colors text-sm md:text-base text-gray-900 dark:text-white" onChange={e => setAdminForm({...adminForm, name: e.target.value})} required /></div>
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <div><label className="block text-[10px] md:text-xs font-bold uppercase tracking-widest mb-2 text-gray-500 dark:text-gray-400">Brand</label><input type="text" value={brandName} className="w-full p-3 md:p-4 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl md:rounded-2xl cursor-not-allowed text-gray-400 text-sm md:text-base" disabled /></div>
            <div><label className="block text-[10px] md:text-xs font-bold uppercase tracking-widest mb-2 text-gray-500 dark:text-gray-400">Price</label><input type="number" className="w-full p-3 md:p-4 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl outline-none focus:border-amber-500 transition-colors text-sm md:text-base text-gray-900 dark:text-white" onChange={e => setAdminForm({...adminForm, price: e.target.value})} required /></div>
          </div>
          <div className="text-gray-900 dark:text-white"><label className="block text-[10px] md:text-xs font-bold uppercase tracking-widest mb-2 text-gray-500 dark:text-gray-400">Colors</label><Select isMulti options={colorOptions} styles={reactSelectStyles} onChange={val => setAdminForm({...adminForm, colors: val})} required /></div>
          <div><label className="block text-[10px] md:text-xs font-bold uppercase tracking-widest mb-2 text-gray-500 dark:text-gray-400">Mfg Date</label><DatePicker selected={adminForm.mfg_date} onChange={d => setAdminForm({...adminForm, mfg_date: d})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl outline-none focus:border-amber-500 transition-colors text-sm md:text-base text-gray-900 dark:text-white" /></div>
          <div className="bg-amber-50 dark:bg-amber-500/10 p-4 md:p-6 rounded-xl md:rounded-2xl border border-amber-200 dark:border-amber-500/30">
            <label className="block text-[10px] md:text-xs font-bold uppercase tracking-widest text-amber-800 dark:text-amber-400 mb-2 md:mb-3">Batch Quantity</label>
            <input type="number" min="1" className="w-full p-3 md:p-4 bg-white dark:bg-black border border-amber-200 dark:border-amber-500/50 rounded-lg md:rounded-xl outline-none text-xl md:text-2xl font-black text-center text-gray-900 dark:text-white" value={adminForm.quantity} onChange={e => setAdminForm({...adminForm, quantity: e.target.value})} required />
          </div>
          <div><label className="block text-[10px] md:text-xs font-bold uppercase tracking-widest mb-2 text-gray-500 dark:text-gray-400">Master Logo (PNG/JPG)</label><input type="file" className="w-full p-2 md:p-3 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl text-xs md:text-sm text-gray-900 dark:text-white" onChange={e => setMasterFile(e.target.files[0])} required /></div>
          <button className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-base md:text-lg transition-colors mt-4 md:mt-6 shadow-lg shadow-amber-500/30" disabled={loading}>{loading ? "Generating Secure Hash..." : "Generate Cryptographic QRs"}</button>
        </form>
      </div>

      <div className="lg:col-span-2 bg-white dark:bg-gray-900/50 p-6 md:p-8 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 flex flex-col h-[700px] md:h-[900px] backdrop-blur-md">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200 dark:border-gray-800 pb-6 md:pb-8 mb-6 md:mb-8 gap-4 md:gap-6">
          <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white"><FaQrcode className="inline mr-2 md:mr-3 text-amber-500" /> Label Database</h3>
          <div className="relative w-full sm:w-1/2">
            <FaSearch className="absolute left-4 md:left-5 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search ID or Name..." className="w-full pl-12 md:pl-14 p-3 md:p-4 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-full outline-none focus:border-amber-500 transition-colors text-sm md:text-base text-gray-900 dark:text-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
        
        {filteredHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-grow text-gray-400 dark:text-gray-600">
            <FaHistory className="text-5xl md:text-7xl mb-4 md:mb-6 opacity-30" />
            <p className="text-lg md:text-xl font-light text-center">{searchTerm ? "No labels found." : "Vault is empty. Generate your first batch."}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 overflow-y-auto pr-2 pb-4">
            {filteredHistory.map((item, idx) => (
              <div key={idx} className="bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 p-4 md:p-5 rounded-2xl md:rounded-3xl text-center hover:shadow-2xl transition-all hover:-translate-y-1 group">
                <p className="text-xs md:text-sm font-black text-gray-900 dark:text-white mb-3 md:mb-4 truncate" title={item.name}>{item.name}</p>
                <div className="bg-white p-2 md:p-3 rounded-xl md:rounded-2xl mb-3 md:mb-4 border border-gray-100 dark:border-gray-800 shadow-sm"><img src={item.qr_url} alt="QR" className="w-full aspect-square" /></div>
                <p className="text-xs md:text-sm font-mono font-black text-amber-600 dark:text-amber-500 mb-4 md:mb-5 tracking-widest">{item.id}</p>
                <a href={item.qr_url} download={`${item.name}_${item.id}.png`} className="bg-gray-900 dark:bg-gray-800 hover:bg-black dark:hover:bg-gray-700 text-white text-xs md:text-sm py-2 md:py-3 px-3 md:px-4 rounded-lg md:rounded-xl block w-full transition-colors font-bold group-hover:bg-amber-500 group-hover:text-black">Download Label</a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 5. CONSUMER VERIFIER & DASHBOARD
// ==========================================
function VerifierView({ user }) {
  const [viewState, setViewState] = useState('dashboard');
  const [step, setStep] = useState(1);
  const [typedId, setTypedId] = useState('');
  const [productOptions, setProductOptions] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedPixels, setCroppedPixels] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const webcamRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      const snap = await getDocs(collection(db, "products"));
      const uniqueProducts = []; const map = new Map();
      snap.docs.forEach(doc => {
        const name = doc.data().name;
        if(!map.has(name)) { map.set(name, true); uniqueProducts.push({ value: name, label: `${doc.data().brand} - ${name}` }); }
      });
      setProductOptions(uniqueProducts);
      if(uniqueProducts.length > 0) setSelectedProduct(uniqueProducts[0]);

      if(user) {
        const hSnap = await getDocs(query(collection(db, "consumer_history"), where("uid", "==", user.uid)));
        const hItems = []; hSnap.forEach(d => hItems.push(d.data()));
        hItems.sort((a,b) => b.timestamp - a.timestamp);
        setHistory(hItems);
      }
    };
    fetchData();
  }, [user, viewState]); 

  const getCroppedImg = async () => {
    const canvas = document.createElement('canvas'); const image = new Image(); image.src = capturedImage;
    await new Promise(r => image.onload = r);
    canvas.width = croppedPixels.width; canvas.height = croppedPixels.height;
    canvas.getContext('2d').drawImage(image, croppedPixels.x, croppedPixels.y, croppedPixels.width, croppedPixels.height, 0, 0, croppedPixels.width, croppedPixels.height);
    return new Promise(res => canvas.toBlob(b => res(URL.createObjectURL(b)), 'image/jpeg'));
  };

  const finalVerify = async (scannedQR) => {
    const qrText = typeof scannedQR === 'object' ? scannedQR[0]?.rawValue : scannedQR;
    setLoading(true); setStep(5);
    try {
      const res = await fetch(capturedImage); const blob = await res.blob();
      const fd = new FormData();
      fd.append('image', new File([blob], "logo.jpg")); fd.append('qr_data', qrText); fd.append('expected_id', typedId);
      const response = await axios.post('http://localhost:5000/verify', fd);
      setResult(response.data);

      if(user) {
        await addDoc(collection(db, "consumer_history"), {
          uid: user.uid,
          product_name: response.data.product_details?.name || selectedProduct.value,
          id: typedId,
          result: response.data.final_result,
          color: response.data.color,
          score: response.data.visual_matching_score,
          timestamp: new Date().getTime()
        });
      }
    } catch (e) { setResult({ final_result: "Verification Error", color: "danger" }); }
    setLoading(false);
  };

  const filteredHistory = history.filter(i => i.product_name.toLowerCase().includes(searchTerm.toLowerCase()) || i.id.toLowerCase().includes(searchTerm.toLowerCase()));

  // CONSUMER DASHBOARD
  if (viewState === 'dashboard') {
    return (
      <div className="max-w-[1200px] mx-auto w-full p-4 md:p-6 mt-2 md:mt-4">
        <div className="flex flex-col md:flex-row justify-between items-center bg-gradient-to-r from-gray-900 to-black rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-10 shadow-2xl mb-6 md:mb-10 text-white overflow-hidden relative border border-gray-800">
          <div className="absolute top-[-50%] right-[-10%] w-64 md:w-96 h-64 md:h-96 bg-amber-500/20 rounded-full blur-[60px] md:blur-[100px] pointer-events-none"></div>
          <div className="z-10 text-center md:text-left mb-6 md:mb-0 w-full md:w-auto">
            <h1 className="text-3xl md:text-4xl font-black mb-2 md:mb-3 text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-600">Consumer Vault</h1>
            <p className="text-gray-400 font-light text-sm md:text-lg">Verify products & track your immutable history.</p>
          </div>
          <button onClick={() => setViewState('scanning')} className="w-full md:w-auto z-10 bg-amber-500 hover:bg-amber-400 text-black px-6 md:px-10 py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-base md:text-lg shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-transform hover:scale-105 flex justify-center items-center gap-2 md:gap-3">
            <FaCamera className="text-lg md:text-xl" /> Start Verification
          </button>
        </div>

        <div className="bg-white dark:bg-gray-900/50 p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-gray-800 min-h-[400px] md:min-h-[500px] backdrop-blur-md">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 md:mb-10 gap-4 md:gap-6">
            <h3 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white"><FaHistory className="inline mr-2 md:mr-3 text-amber-500" /> Scan History</h3>
            <div className="relative w-full sm:w-64 md:w-80">
              <FaSearch className="absolute left-4 md:left-5 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input type="text" placeholder="Search past scans..." className="w-full pl-12 md:pl-14 p-3 md:p-4 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-full outline-none focus:border-amber-500 transition-colors text-sm md:text-base text-gray-900 dark:text-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 md:py-24 text-gray-400 dark:text-gray-600">
              <FaShieldAlt className="text-6xl md:text-8xl mb-4 md:mb-6 opacity-20" />
              <p className="text-base md:text-xl font-light text-center">No verifications found. Your vault is empty.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
              {filteredHistory.map((item, idx) => (
                <div key={idx} className={`p-5 md:p-8 rounded-2xl md:rounded-3xl border-l-[6px] md:border-l-[10px] shadow-lg bg-white dark:bg-black flex flex-col justify-between transition-transform hover:-translate-y-1 ${item.color === 'success' ? 'border-green-500' : item.color === 'warning' ? 'border-yellow-500' : 'border-red-600'}`}>
                   <div>
                     <h4 className="font-black text-xl md:text-2xl text-gray-900 dark:text-white mb-2">{item.product_name}</h4>
                     <p className="text-xs md:text-sm font-mono font-bold text-gray-400 mb-4 md:mb-6 bg-gray-100 dark:bg-gray-900 inline-block px-2 md:px-3 py-1 rounded-md md:rounded-lg">ID: {item.id}</p>
                   </div>
                   <div>
                     <p className={`font-black text-lg md:text-xl mb-1 ${item.color === 'success' ? 'text-green-500' : item.color === 'warning' ? 'text-yellow-500' : 'text-red-500'}`}>{item.result}</p>
                     <p className="text-[10px] md:text-xs font-semibold text-gray-400 dark:text-gray-500">{new Date(item.timestamp).toLocaleString()}</p>
                   </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // SCANNER PROCESS
  return (
    <div className="flex-grow flex items-center justify-center p-4 md:p-6 relative">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent z-0 pointer-events-none"></div>

      <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-2xl p-6 md:p-14 rounded-[2rem] md:rounded-[3rem] shadow-2xl w-full max-w-2xl border border-gray-200 dark:border-gray-800 relative z-10 mx-2 md:mx-0">
        
        {step < 5 && <button onClick={() => setViewState('dashboard')} className="absolute top-4 right-4 md:top-8 md:right-8 text-gray-400 hover:text-gray-800 dark:hover:text-white text-xl md:text-2xl bg-gray-100 dark:bg-gray-800 p-2 md:p-3 rounded-full transition-colors"><FaTimes /></button>}

        {step === 1 && (
          <div className="text-center animate-pulse-gold pt-6 md:pt-0" style={{animationIterationCount: 1}}>
            <div className="w-16 h-16 md:w-20 md:h-20 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-500 rounded-full flex items-center justify-center text-3xl md:text-4xl mx-auto mb-6 md:mb-8"><FaBoxOpen /></div>
            <h2 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white mb-2 md:mb-3">Select Product</h2>
            <p className="text-sm md:text-lg text-gray-500 dark:text-gray-400 mb-6 md:mb-10 font-light">Choose the model you are authenticating.</p>
            <div className="text-left mb-6 md:mb-10 text-gray-900 dark:text-white"><Select options={productOptions} value={selectedProduct} onChange={setSelectedProduct} styles={reactSelectStyles} /></div>
            <button className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-lg md:text-xl shadow-lg shadow-amber-500/30 transition-transform hover:scale-[1.02]" disabled={!selectedProduct} onClick={() => setStep(2)}>Next Phase</button>
          </div>
        )}

        {step === 2 && (
          <div className="text-center animate-pulse-gold pt-6 md:pt-0" style={{animationIterationCount: 1}}>
             <div className="w-16 h-16 md:w-20 md:h-20 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-500 rounded-full flex items-center justify-center text-3xl md:text-4xl mx-auto mb-6 md:mb-8 font-black">#</div>
            <h2 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white mb-2 md:mb-3">Unique ID</h2>
            <p className="text-sm md:text-lg text-gray-500 dark:text-gray-400 mb-6 md:mb-10 font-light">Enter the 8-character ID printed on the label.</p>
            <input type="text" className="w-full p-4 md:p-5 mb-6 md:mb-10 bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-800 rounded-xl md:rounded-2xl text-center text-2xl md:text-4xl font-mono tracking-[0.2em] md:tracking-[0.5em] focus:border-amber-500 outline-none uppercase text-gray-900 dark:text-white shadow-inner" placeholder="ABC123XY" maxLength={8} value={typedId} onChange={e=>setTypedId(e.target.value.toUpperCase())} />
            <button className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-lg md:text-xl shadow-lg shadow-amber-500/30 transition-transform hover:scale-[1.02]" disabled={typedId.length < 8} onClick={() => setStep(3)}>Next Phase</button>
          </div>
        )}

        {step === 3 && (
          <div className="text-center animate-pulse-gold pt-6 md:pt-0" style={{animationIterationCount: 1}}>
            <h2 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white mb-2 md:mb-3">Capture Logo</h2>
            <p className="text-sm md:text-lg text-gray-500 dark:text-gray-400 mb-6 md:mb-8 font-light">Center the logo. Ensure optimal lighting.</p>
            {!capturedImage ? (
              <>
                <div className="rounded-2xl md:rounded-3xl overflow-hidden border-[4px] md:border-[8px] border-amber-500/50 bg-black mb-6 md:mb-8 relative aspect-video shadow-[0_0_30px_rgba(245,158,11,0.3)]">
                   <div className="absolute inset-0 border-[2px] md:border-[4px] border-white/30 m-4 md:m-6 rounded-lg md:rounded-xl pointer-events-none z-10 border-dashed"></div>
                   <Webcam ref={webcamRef} screenshotFormat="image/jpeg" width="100%" className="w-full h-full object-cover opacity-90" />
                </div>
                <button className="w-full bg-gray-900 dark:bg-black border border-gray-800 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-lg md:text-xl flex items-center justify-center gap-2 md:gap-3 shadow-xl hover:scale-[1.02] transition-transform hover:bg-gray-800 dark:hover:bg-gray-900" onClick={() => setCapturedImage(webcamRef.current.getScreenshot())}><FaCamera /> Snap Photo</button>
              </>
            ) : (
              <>
                <div className="h-[250px] md:h-[350px] mb-6 md:mb-8 relative rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl border-[4px] md:border-[8px] border-amber-500/50"><Cropper image={capturedImage} crop={crop} zoom={zoom} aspect={1} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, p)=>setCroppedPixels(p)} /></div>
                <button className="w-full bg-green-500 hover:bg-green-400 text-black py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-lg md:text-xl shadow-lg shadow-green-500/30 hover:scale-[1.02] transition-transform" onClick={async ()=>{const url=await getCroppedImg(); setCapturedImage(url); setStep(4);}}>Confirm Isolation</button>
              </>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="text-center animate-pulse-gold pt-6 md:pt-0" style={{animationIterationCount: 1}}>
            <h2 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white mb-2 md:mb-3">Scan QR</h2>
            <p className="text-sm md:text-lg text-gray-500 dark:text-gray-400 mb-6 md:mb-8 font-light">Present the cryptographic QR code to the scanner.</p>
            <div className="rounded-2xl md:rounded-3xl overflow-hidden border-[4px] md:border-[8px] border-amber-500/50 bg-black aspect-square relative shadow-[0_0_40px_rgba(245,158,11,0.4)]">
              <div className="absolute w-full h-[2px] md:h-[3px] bg-amber-400 z-20 shadow-[0_0_20px_rgba(251,191,36,1)] animate-scan-line"></div>
              <div className="absolute inset-0 bg-amber-500/5 z-10 pointer-events-none"></div>
              <Scanner onScan={(r) => r && r.length > 0 && finalVerify(r)} />
            </div>
          </div>
        )}

        {/* STEP 5: SUPERB VISUAL RESULT CARDS (FULLY MOBILE RESPONSIVE) */}
        {step === 5 && (
          <div className="text-center">
            {loading ? (
              <div className="py-12 md:py-20">
                <div className="w-20 h-20 md:w-28 md:h-28 border-[6px] md:border-[8px] border-gray-100 dark:border-gray-800 border-t-amber-500 rounded-full animate-spin mx-auto mb-6 md:mb-10 shadow-[0_0_30px_rgba(245,158,11,0.3)]"></div>
                <h3 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white">AI Matrix Active</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-2 md:mt-3 text-sm md:text-lg">Extracting visual DNA & querying registry...</p>
              </div>
            ) : result && (
              <div className={`p-6 md:p-12 rounded-[2rem] md:rounded-[2.5rem] text-white shadow-2xl transform transition-all w-full max-w-full ${
                result.color === 'success' ? 'bg-gradient-to-br from-emerald-400 via-green-500 to-green-800 shadow-[0_0_50px_rgba(16,185,129,0.4)]' : 
                result.color === 'warning' ? 'bg-gradient-to-br from-yellow-400 via-orange-500 to-red-600 shadow-[0_0_50px_rgba(245,158,11,0.4)]' : 
                'bg-gradient-to-br from-rose-500 via-red-600 to-red-950 shadow-[0_0_50px_rgba(220,38,38,0.4)]'
              }`}>
                <div className="text-6xl md:text-8xl mb-6 md:mb-8 flex justify-center drop-shadow-2xl">
                  {result.color === 'success' && <FaCheckCircle />}
                  {result.color === 'warning' && <FaExclamationTriangle />}
                  {result.color === 'danger' && <FaTimesCircle />}
                </div>
                <h2 className="text-3xl md:text-5xl font-black mb-8 md:mb-12 leading-tight drop-shadow-md break-words">{result.final_result}</h2>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 mb-8 md:mb-12">
                  <div className="bg-black/20 backdrop-blur-md p-4 md:p-6 rounded-2xl md:rounded-3xl border border-white/20 flex flex-col justify-center">
                    <span className="block text-[10px] md:text-sm uppercase tracking-widest opacity-90 mb-1 md:mb-2 font-bold">Registry</span>
                    <strong className="text-xl md:text-2xl break-words">{result.qr_matching}</strong>
                  </div>
                  <div className="bg-black/20 backdrop-blur-md p-4 md:p-6 rounded-2xl md:rounded-3xl border border-white/20 flex flex-col justify-center">
                    <span className="block text-[10px] md:text-sm uppercase tracking-widest opacity-90 mb-1 md:mb-2 font-bold">AI Matrix</span>
                    <strong className="text-2xl md:text-3xl break-words">{result.visual_matching_score}</strong>
                  </div>
                </div>

                {result.product_details !== "Unavailable" && (
                  <div className="bg-white/10 backdrop-blur-xl text-white text-left p-5 md:p-8 rounded-2xl md:rounded-3xl mb-8 md:mb-10 border border-white/30 shadow-inner w-full">
                    <h4 className="font-black text-lg md:text-xl border-b border-white/20 pb-3 md:pb-4 mb-4 md:mb-5 tracking-widest uppercase text-amber-300">Decrypted File</h4>
                    <div className="space-y-3 md:space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-base md:text-lg border-b border-white/10 pb-2 sm:pb-0 sm:border-none"><span className="opacity-70 font-light text-sm sm:text-base">Model</span> <span className="font-black sm:text-right break-words mt-1 sm:mt-0">{result.product_details.name}</span></div>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-base md:text-lg border-b border-white/10 pb-2 sm:pb-0 sm:border-none"><span className="opacity-70 font-light text-sm sm:text-base">Brand</span> <span className="font-black sm:text-right break-words mt-1 sm:mt-0">{result.product_details.brand}</span></div>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-base md:text-lg border-b border-white/10 pb-2 sm:pb-0 sm:border-none"><span className="opacity-70 font-light text-sm sm:text-base">Colorway</span> <span className="font-black sm:text-right break-words mt-1 sm:mt-0">{result.product_details.colors}</span></div>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-base md:text-lg"><span className="opacity-70 font-light text-sm sm:text-base">Mfg Date</span> <span className="font-black sm:text-right break-words mt-1 sm:mt-0">{result.product_details.mfg_date}</span></div>
                    </div>
                  </div>
                )}
                <button className="w-full bg-white/20 hover:bg-white/30 text-white py-4 md:py-6 rounded-xl md:rounded-2xl font-black text-lg md:text-xl transition-colors border border-white/40 shadow-lg" onClick={() => {setStep(1); setTypedId(''); setCapturedImage(null); setResult(null); setViewState('dashboard');}}>
                  Return to Vault
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}