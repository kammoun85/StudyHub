import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, query, limit, serverTimestamp, orderBy, where, addDoc } from 'firebase/firestore';
import { auth, db, googleProvider, FirebaseUser } from './firebase';
import { LogIn, LogOut, BookOpen, MessageSquare, LayoutDashboard, User, Search, Menu, X, Sparkles, CheckCircle2, Clock, ChevronRight, PlayCircle, FileText, ArrowLeft, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import CourseDetail from './pages/CourseDetail';
import { ChatList, ChatRoom } from './pages/Chat';

// Utility for tailwind classes
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Contexts ---
interface AuthContextType {
  user: FirebaseUser | null;
  profile: any | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

// --- Components ---

const OnboardingModal = ({ onComplete }: { onComplete: (major: string) => void }) => {
  const [major, setMajor] = useState('');
  const majors = ['Computer Science', 'Mathematics', 'Physics', 'Biology', 'Literature', 'Business'];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
      >
        <h2 className="text-2xl font-bold mb-2">Welcome to StudyHub!</h2>
        <p className="text-gray-500 mb-6">Tell us what you're studying so we can personalize your experience.</p>
        
        <div className="grid grid-cols-2 gap-3 mb-8">
          {majors.map((m) => (
            <button
              key={m}
              onClick={() => setMajor(m)}
              className={cn(
                "px-4 py-3 rounded-xl border-2 text-sm font-bold transition-all",
                major === m 
                  ? "border-indigo-600 bg-indigo-50 text-indigo-600" 
                  : "border-gray-100 hover:border-indigo-100 text-gray-600"
              )}
            >
              {m}
            </button>
          ))}
        </div>

        <button
          disabled={!major}
          onClick={() => onComplete(major)}
          className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50"
        >
          Start Learning
        </button>
      </motion.div>
    </div>
  );
};

const UploadModal = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const { user, profile } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'course' | 'summary'>('course');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'courses'), {
        title,
        description,
        type,
        category,
        authorId: user.uid,
        authorName: profile?.name || user.displayName,
        createdAt: serverTimestamp()
      });
      onClose();
    } catch (error) {
      console.error('Upload error:', error);
    }
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Upload Material</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full"><X /></button>
        </div>

        <form onSubmit={handleUpload} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-indigo-500 outline-none"
              placeholder="e.g. Intro to Quantum Physics"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Type</label>
            <div className="flex gap-4">
              {['course', 'summary'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t as any)}
                  className={cn(
                    "flex-1 py-3 rounded-xl border-2 font-bold capitalize transition-all",
                    type === t ? "border-indigo-600 bg-indigo-50 text-indigo-600" : "border-gray-100 text-gray-500"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-indigo-500 outline-none"
              placeholder="e.g. Physics"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-indigo-500 outline-none resize-none"
              placeholder="What is this material about?"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50"
          >
            {loading ? 'Uploading...' : 'Publish Material'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const Navbar = () => {
  const { user, profile, signIn, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="bg-indigo-600 p-1.5 rounded-lg group-hover:rotate-12 transition-transform">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
                StudyHub
              </span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <Link to="/courses" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Courses</Link>
            {user && (
              <>
                <Link to="/dashboard" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Dashboard</Link>
                <Link to="/chats" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Messages</Link>
              </>
            )}
            {user ? (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-100">
                  <img src={user.photoURL || ''} alt="" className="w-6 h-6 rounded-full" />
                  <span className="text-sm font-medium text-gray-700">{profile?.name || user.displayName}</span>
                </div>
                <button onClick={logout} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={signIn}
                className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-full font-medium hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg active:scale-95"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-600 p-2">
              {isOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-gray-100 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-2">
              <Link to="/courses" className="block px-3 py-2 text-gray-600 hover:bg-indigo-50 rounded-lg">Courses</Link>
              {user && (
                <>
                  <Link to="/dashboard" className="block px-3 py-2 text-gray-600 hover:bg-indigo-50 rounded-lg">Dashboard</Link>
                  <Link to="/chats" className="block px-3 py-2 text-gray-600 hover:bg-indigo-50 rounded-lg">Messages</Link>
                </>
              )}
              {!user && (
                <button onClick={signIn} className="w-full text-left px-3 py-2 text-indigo-600 font-bold">Sign In</button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

// --- Pages ---

const LandingPage = () => {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();

  if (user) return <Navigate to="/dashboard" />;

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-600 text-sm font-bold mb-8 border border-indigo-100">
          <Sparkles className="w-4 h-4" />
          AI-Powered Learning Experience
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 mb-6 tracking-tight">
          Master Any Subject with <span className="text-indigo-600">StudyHub</span>
        </h1>
        <p className="text-xl text-gray-600 mb-10 leading-relaxed">
          The all-in-one platform for students and teachers. Personalized learning paths, real-time collaboration, and AI-driven support to help you achieve your goals.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={signIn}
            className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl hover:shadow-indigo-200 active:scale-95"
          >
            Get Started for Free
          </button>
          <Link
            to="/courses"
            className="px-8 py-4 bg-white text-gray-700 border-2 border-gray-100 rounded-2xl font-bold text-lg hover:border-indigo-100 hover:bg-indigo-50 transition-all active:scale-95"
          >
            Explore Courses
          </Link>
        </div>
      </motion.div>

      <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full">
        {[
          { icon: <Sparkles className="text-amber-500" />, title: "AI Learning Paths", desc: "Personalized roadmaps generated by Gemini based on your goals." },
          { icon: <MessageSquare className="text-indigo-500" />, title: "Real-time Chat", desc: "Instant communication between students and teachers." },
          { icon: <LayoutDashboard className="text-emerald-500" />, title: "Progress Tracking", desc: "Visualize your journey and stay motivated with detailed analytics." }
        ].map((feature, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.1 }}
            className="p-8 bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mb-6">
              {feature.icon}
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
            <p className="text-gray-600 leading-relaxed">{feature.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// --- App Component ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const docRef = doc(db, 'users', firebaseUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data());
        } else {
          // Create default profile
          const newProfile = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'User',
            email: firebaseUser.email || '',
            role: 'student',
            avatar: firebaseUser.photoURL || '',
            bio: '',
            major: ''
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleOnboarding = async (major: string) => {
    if (!user) return;
    const updatedProfile = { ...profile, major };
    await setDoc(doc(db, 'users', user.uid), updatedProfile);
    setProfile(updatedProfile);
  };

  const signIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Sign in error:', error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 10, -10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="bg-indigo-600 p-4 rounded-3xl shadow-2xl"
        >
          <BookOpen className="w-12 h-12 text-white" />
        </motion.div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, logout }}>
      <Router>
        <div className="min-h-screen bg-[#FDFDFF] text-gray-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
          <Navbar />
          {user && profile && !profile.major && (
            <OnboardingModal onComplete={handleOnboarding} />
          )}
          <UploadModal isOpen={showUpload} onClose={() => setShowUpload(false)} />
          
          {user && (
            <button
              onClick={() => setShowUpload(true)}
              className="fixed bottom-8 right-8 w-16 h-16 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all z-40"
            >
              <LogIn className="w-8 h-8 rotate-90" />
            </button>
          )}

          <main className="max-w-7xl mx-auto">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/" />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/courses/:id" element={user ? <CourseDetail /> : <Navigate to="/" />} />
              <Route path="/chats" element={user ? <ChatList /> : <Navigate to="/" />} />
              <Route path="/chats/:id" element={user ? <ChatRoom /> : <Navigate to="/" />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthContext.Provider>
  );
}

// --- Placeholder Components for other pages ---

const Dashboard = () => {
  const { profile } = useAuth();
  const [myMaterials, setMyMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyMaterials = async () => {
      if (!profile?.major) return;
      const q = query(
        collection(db, 'courses'),
        where('category', '==', profile.major),
        limit(5)
      );
      const snap = await getDocs(q);
      setMyMaterials(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    };
    fetchMyMaterials();
  }, [profile]);

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
        <div>
          <h1 className="text-4xl font-extrabold mb-2">Welcome back, {profile?.name}!</h1>
          <p className="text-gray-500">Studying <span className="text-indigo-600 font-bold">{profile?.major}</span></p>
        </div>
        <div className="flex gap-3">
          <div className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold border border-indigo-100">
            {myMaterials.length} Materials Found
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Recommended for your Major
            </h3>
            {loading ? (
              <div className="animate-pulse space-y-4">
                {[1, 2].map(i => <div key={i} className="h-32 bg-gray-100 rounded-3xl" />)}
              </div>
            ) : myMaterials.length === 0 ? (
              <div className="p-12 bg-gray-50 rounded-3xl text-center border-2 border-dashed border-gray-200">
                <p className="text-gray-500">No materials found for {profile?.major} yet.</p>
                <Link to="/courses" className="text-indigo-600 font-bold mt-2 inline-block">Explore all courses</Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myMaterials.map((m) => (
                  <Link
                    key={m.id}
                    to={`/courses/${m.id}`}
                    className="flex items-center gap-4 p-4 bg-white rounded-3xl border border-gray-100 hover:border-indigo-100 transition-all shadow-sm"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                      {m.type === 'summary' ? <FileText /> : <PlayCircle />}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-gray-900">{m.title}</h4>
                      <p className="text-sm text-gray-500 line-clamp-1">{m.description}</p>
                    </div>
                    <ChevronRight className="text-gray-300" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-8">
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
              <LayoutDashboard className="w-5 h-5 text-indigo-500" />
              Quick Stats
            </h3>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Enrolled Courses</span>
                <span className="font-bold">0</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Materials Shared</span>
                <span className="font-bold">0</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 w-1/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CoursesPage = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'course' | 'summary'>('all');

  useEffect(() => {
    const fetchCourses = async () => {
      let q = query(collection(db, 'courses'), orderBy('createdAt', 'desc'), limit(20));
      const querySnapshot = await getDocs(q);
      setCourses(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    };
    fetchCourses();
  }, []);

  const filteredCourses = filter === 'all' 
    ? courses 
    : courses.filter(c => c.type === filter);

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
        <div>
          <h1 className="text-4xl font-extrabold mb-2">Study Materials</h1>
          <p className="text-gray-500">Explore courses and summaries shared by the community.</p>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-2xl">
          {['all', 'course', 'summary'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t as any)}
              className={cn(
                "px-6 py-2 rounded-xl text-sm font-bold capitalize transition-all",
                filter === t ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              {t}s
            </button>
          ))}
        </div>
      </div>
      
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[1, 2, 3].map(i => <div key={i} className="h-80 bg-gray-100 rounded-3xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {filteredCourses.map((course) => (
            <Link key={course.id} to={`/courses/${course.id}`} className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl transition-all group">
              <div className="h-48 bg-indigo-50 relative overflow-hidden">
                <img src={`https://picsum.photos/seed/${course.id}/800/600`} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className="bg-white/90 backdrop-blur px-3 py-1 rounded-full text-[10px] font-bold text-indigo-600 uppercase">
                    {course.category}
                  </span>
                  <span className="bg-indigo-600 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase">
                    {course.type}
                  </span>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold mb-2 truncate">{course.title}</h3>
                <p className="text-gray-500 text-sm mb-6 line-clamp-2">{course.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 text-[10px] font-bold">
                      {course.authorName?.slice(0, 1) || 'U'}
                    </div>
                    <span className="text-xs font-medium text-gray-600">{course.authorName || 'Anonymous'}</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 transition-all" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

// --- App Component ---
