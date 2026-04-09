import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion, query, collection, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../App';
import { db } from '../firebase';
import { getPersonalizedLearningPath } from '../services/gemini';
import { Sparkles, CheckCircle2, Clock, PlayCircle, FileText, ChevronRight, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';

export default function CourseDetail() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [course, setCourse] = useState<any>(null);
  const [learningPath, setLearningPath] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const checkEnrollment = async () => {
      if (!id || !profile) return;
      const q = query(collection(db, 'progress'), where('userId', '==', profile.uid), where('courseId', '==', id));
      const snap = await getDocs(q);
      setEnrolled(!snap.empty);
    };
    checkEnrollment();
  }, [id, profile]);

  const enroll = async () => {
    if (!id || !profile) return;
    setEnrolling(true);
    try {
      await addDoc(collection(db, 'progress'), {
        userId: profile.uid,
        courseId: id,
        completedLessons: [],
        lastAccessed: serverTimestamp()
      });
      setEnrolled(true);
    } catch (error) {
      console.error('Enroll error:', error);
    }
    setEnrolling(false);
  };

  useEffect(() => {
    const fetchCourse = async () => {
      if (!id) return;
      const docRef = doc(db, 'courses', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setCourse({ id: docSnap.id, ...docSnap.data() });
      }
      setLoading(false);
    };
    fetchCourse();
  }, [id]);

  const generatePath = async () => {
    if (!course || !profile) return;
    setGenerating(true);
    const path = await getPersonalizedLearningPath(profile, course.title);
    setLearningPath(path);
    setGenerating(false);
  };

  if (loading) return <div className="p-8 text-center">Loading course...</div>;
  if (!course) return <div className="p-8 text-center">Course not found.</div>;

  return (
    <div className="p-4 md:p-8">
      <Link to="/courses" className="inline-flex items-center gap-2 text-gray-500 hover:text-indigo-600 mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Back to Courses
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm mb-8">
            <div className="h-64 md:h-96 relative">
              <img src={`https://picsum.photos/seed/${course.id}/1200/800`} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-8">
                <div className="flex gap-2 mb-4">
                  <span className="px-3 py-1 bg-indigo-600 text-white rounded-full text-xs font-bold uppercase tracking-wider">
                    {course.category || 'Technology'}
                  </span>
                </div>
                <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-2">{course.title}</h1>
                <p className="text-gray-200 text-lg max-w-2xl mb-6">{course.description}</p>
                
                <div className="flex gap-4">
                  {enrolled ? (
                    <div className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white rounded-2xl font-bold">
                      <CheckCircle2 className="w-5 h-5" />
                      Enrolled
                    </div>
                  ) : (
                    <button
                      onClick={enroll}
                      disabled={enrolling}
                      className="px-8 py-3 bg-white text-indigo-600 rounded-2xl font-bold hover:bg-indigo-50 transition-all active:scale-95 disabled:opacity-50"
                    >
                      {enrolling ? 'Enrolling...' : 'Enroll Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-6">Course Content</h2>
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                        {i}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">Module {i}: Introduction to the Core Concepts</h4>
                        <p className="text-sm text-gray-500 flex items-center gap-2">
                          <Clock className="w-3 h-3" /> 45 mins
                        </p>
                      </div>
                    </div>
                    <PlayCircle className="w-6 h-6 text-gray-300 group-hover:text-indigo-600 transition-colors" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200">
            <div className="flex items-center gap-3 mb-6">
              <Sparkles className="w-6 h-6 text-amber-300" />
              <h3 className="text-xl font-bold">AI Learning Path</h3>
            </div>
            <p className="text-indigo-100 mb-8 leading-relaxed">
              Get a personalized roadmap tailored to your current skills and learning style.
            </p>
            
            {learningPath.length > 0 ? (
              <div className="space-y-6">
                {learningPath.map((step, i) => (
                  <div key={i} className="relative pl-8 border-l-2 border-indigo-400/30 last:border-0 pb-6 last:pb-0">
                    <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-indigo-400 border-4 border-indigo-600" />
                    <h4 className="font-bold text-white mb-1">{step.title}</h4>
                    <p className="text-sm text-indigo-100/80">{step.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <button
                onClick={generatePath}
                disabled={generating}
                className="w-full py-4 bg-white text-indigo-600 rounded-2xl font-bold hover:bg-indigo-50 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {generating ? (
                  <>
                    <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  'Generate My Path'
                )}
              </button>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-sm">
            <h3 className="text-xl font-bold mb-6">Instructor</h3>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gray-100 overflow-hidden">
                <img src={`https://picsum.photos/seed/prof/200/200`} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div>
                <h4 className="font-bold text-gray-900">Prof. Sarah Johnson</h4>
                <p className="text-sm text-gray-500">Senior Software Engineer</p>
              </div>
            </div>
            <button className="w-full py-3 border-2 border-gray-100 rounded-2xl font-bold text-gray-600 hover:border-indigo-100 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
              Contact Instructor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
