import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calculator, 
  GraduationCap, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Target, 
  FileText, 
  Presentation, 
  ClipboardCheck, 
  Users,
  Trophy,
  History,
  TrendingUp,
  Info,
  Mail,
  Github,
  Linkedin,
  ExternalLink,
  ChevronLeft,
  Home,
  X,
  Sun,
  Moon,
  RotateCcw,
  Plus,
  Trash2,
  FileDown,
  LayoutDashboard,
  BarChart3,
  Layers
} from 'lucide-react';
import { 
  MarksState, 
  MAX_MARKS, 
  DIU_GRADING_SCALE, 
  CalculationResult,
  Course,
  Semester
} from './constants';
import { Toaster, toast } from 'sonner';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import jsPDF from 'jspdf';
import { toCanvas } from 'html-to-image';

export default function App() {
  const [activeTab, setActiveTab] = useState<'course' | 'sgpa' | 'cgpa'>('course');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('diu-calc-theme');
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('diu-calc-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const contentRef = useRef<HTMLDivElement>(null);
  const courseReportRef = useRef<HTMLDivElement>(null);
  const sgpaReportRef = useRef<HTMLDivElement>(null);
  const cgpaReportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [courses, setCourses] = useState<Course[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('diu-calc-courses');
      return saved ? JSON.parse(saved) : [{ id: '1', name: '', credits: '3', gradePoint: '4.00' }];
    }
    return [{ id: '1', name: '', credits: '3', gradePoint: '4.00' }];
  });

  const [semesters, setSemesters] = useState<Semester[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('diu-calc-semesters');
      return saved ? JSON.parse(saved) : [{ id: '1', name: 'Semester 1', sgpa: '3.50', credits: '15' }];
    }
    return [{ id: '1', name: 'Semester 1', sgpa: '3.50', credits: '15' }];
  });

  useEffect(() => {
    localStorage.setItem('diu-calc-courses', JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem('diu-calc-semesters', JSON.stringify(semesters));
  }, [semesters]);

  const handleReset = () => {
    if (activeTab === 'course') {
      setMarks({
        attendance: '',
        assignment: '',
        presentation: '',
        quiz1: '',
        quiz2: '',
        quiz3: '',
        midTerm: '',
        finalExam: '',
      });
      setTargetGpa(3.5);
      toast.success('Course calculator reset');
    } else if (activeTab === 'sgpa') {
      setCourses([{ id: Math.random().toString(36).substr(2, 9), name: '', credits: '3', gradePoint: '4.00' }]);
      toast.success('SGPA calculator reset');
    } else {
      setSemesters([{ id: Math.random().toString(36).substr(2, 9), name: 'Semester 1', sgpa: '3.50', credits: '15' }]);
      toast.success('CGPA calculator reset');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [marks, setMarks] = useState<MarksState>({
    attendance: '',
    assignment: '',
    presentation: '',
    quiz1: '',
    quiz2: '',
    quiz3: '',
    midTerm: '',
    finalExam: '',
  });

  const [targetGpa, setTargetGpa] = useState<number>(3.5);

  const handleInputChange = (field: keyof MarksState, value: string) => {
    // Allow empty, numbers, and intermediate decimal states like "."
    if (value === '' || value === '.' || !isNaN(Number(value))) {
      setMarks(prev => ({ ...prev, [field]: value }));
    }
  };

  const results = useMemo((): CalculationResult => {
    const num = (val: string | number) => Number(val) || 0;

    // 1. Attendance Calculation (Percentage * 7 / 100)
    const attendanceMarks = (num(marks.attendance) * 7) / 100;

    // 2. Quiz Conversion ( (Q1+Q2+Q3) / 45 * 15 )
    const rawQuizTotal = num(marks.quiz1) + num(marks.quiz2) + num(marks.quiz3);
    const convertedQuizMarks = (rawQuizTotal / 45) * 15;

    // 3. Total Marks
    const totalMarks = 
      attendanceMarks + 
      num(marks.assignment) + 
      num(marks.presentation) + 
      convertedQuizMarks + 
      num(marks.midTerm) + 
      num(marks.finalExam);

    const roundedTotal = Math.round(totalMarks * 100) / 100;

    // 4. GPA/Grade
    const grading = DIU_GRADING_SCALE.find(g => roundedTotal >= g.min) || DIU_GRADING_SCALE[DIU_GRADING_SCALE.length - 1];

    // 5. Warnings & Fail Check
    const warnings: string[] = [];
    if (num(marks.midTerm) === 0) warnings.push("Mid Term Exam was not attended.");
    if (num(marks.finalExam) === 0) warnings.push("Final Exam was not attended.");
    if (num(marks.assignment) === 0) warnings.push("Assignment was not submitted.");
    if (num(marks.presentation) === 0) warnings.push("Presentation was not completed.");
    if (!marks.quiz1 || !marks.quiz2 || !marks.quiz3) warnings.push("One or more quizzes missed.");

    return {
      totalMarks: roundedTotal,
      attendanceMarks: Math.round(attendanceMarks * 100) / 100,
      convertedQuizMarks: Math.round(convertedQuizMarks * 100) / 100,
      grade: grading.grade,
      gpa: grading.gpa,
      status: roundedTotal >= 40 ? 'PASS' : 'FAIL',
      warnings
    };
  }, [marks]);

  const targetPrediction = useMemo(() => {
    const scale = DIU_GRADING_SCALE.find(s => s.gpa === targetGpa);
    if (!scale) return null;

    const remaining = Math.max(0, scale.min - results.totalMarks);
    return {
      targetMin: scale.min,
      needed: Math.round(remaining * 100) / 100
    };
  }, [results.totalMarks, targetGpa]);

  const sgpaResults = useMemo(() => {
    const totalCredits = courses.reduce((acc, curr) => acc + Number(curr.credits), 0);
    const totalEarnedPoints = courses.reduce((acc, curr) => acc + (Number(curr.credits) * Number(curr.gradePoint)), 0);
    const sgpa = totalCredits > 0 ? totalEarnedPoints / totalCredits : 0;
    
    return {
      sgpa: Math.round(sgpa * 100) / 100,
      totalCredits,
      totalEarnedPoints: Math.round(totalEarnedPoints * 100) / 100
    };
  }, [courses]);

  const cgpaResults = useMemo(() => {
    const totalCredits = semesters.reduce((acc, curr) => acc + Number(curr.credits), 0);
    const totalEarnedPoints = semesters.reduce((acc, curr) => acc + (Number(curr.sgpa) * Number(curr.credits)), 0);
    const cgpa = totalCredits > 0 ? totalEarnedPoints / totalCredits : 0;

    return {
      cgpa: Math.round(cgpa * 100) / 100,
      totalCredits,
      totalEarnedPoints: Math.round(totalEarnedPoints * 100) / 100
    };
  }, [semesters]);

  const handleAddCourse = () => {
    setCourses([...courses, { id: Math.random().toString(36).substr(2, 9), name: '', credits: '3', gradePoint: '4.00' }]);
  };

  const handleRemoveCourse = (id: string) => {
    if (courses.length > 1) {
      setCourses(courses.filter(c => c.id !== id));
    } else {
      toast.error('At least one course is required');
    }
  };

  const handleCourseChange = (id: string, field: keyof Course, value: string | number) => {
    setCourses(courses.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const handleAddSemester = () => {
    setSemesters([...semesters, { id: Math.random().toString(36).substr(2, 9), name: `Semester ${semesters.length + 1}`, sgpa: '3.50', credits: '15' }]);
  };

  const handleRemoveSemester = (id: string) => {
    if (semesters.length > 1) {
      setSemesters(semesters.filter(s => s.id !== id));
    } else {
      toast.error('At least one semester is required');
    }
  };

  const handleSemesterChange = (id: string, field: keyof Semester, value: string | number) => {
    setSemesters(semesters.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const exportIndividualReport = async (reportType: 'course' | 'sgpa' | 'cgpa') => {
    if (isExporting) return;
    
    let ref;
    let fileName = '';
    
    if (reportType === 'course') {
      ref = courseReportRef;
      fileName = `DIU_Course_Grade_Report_${new Date().toISOString().split('T')[0]}.pdf`;
    } else if (reportType === 'sgpa') {
      ref = sgpaReportRef;
      fileName = `DIU_SGPA_Transcript_${new Date().toISOString().split('T')[0]}.pdf`;
    } else {
      ref = cgpaReportRef;
      fileName = `DIU_CGPA_Transcript_${new Date().toISOString().split('T')[0]}.pdf`;
    }

    const loadingToast = toast.loading(`Preparing Professional ${reportType.toUpperCase()} report...`);
    setIsExporting(true);

    try {
      const element = ref?.current;
      if (!element) {
        throw new Error('Export template not found');
      }
      
      // 1. Prepare element for capture
      const originalStyle = {
        position: element.style.position,
        top: element.style.top,
        left: element.style.left,
        width: element.style.width,
        zIndex: element.style.zIndex,
        display: element.style.display,
        visibility: element.style.visibility,
        opacity: element.style.opacity,
        backgroundColor: element.style.backgroundColor
      };

      // Force viewable but off-screen
      element.style.display = 'block';
      element.style.visibility = 'visible';
      element.style.opacity = '1';
      element.style.position = 'fixed';
      element.style.top = '0';
      element.style.left = '0';
      element.style.width = '794px'; // Fixed A4 width in px for consistency
      element.style.zIndex = '9999';
      element.style.backgroundColor = '#ffffff';
      
      // 2. Wait for layout and rendering
      await new Promise(resolve => setTimeout(resolve, 800));

      // 3. Detect device for scaling
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const captureScale = isMobile ? 1.5 : 2;

      toast.loading(`Capturing high-resolution data...`, { id: loadingToast });

      // 4. Generate Canvas using html-to-image (better support for modern CSS/oklch)
      const canvas = await toCanvas(element, {
        width: 794,
        pixelRatio: captureScale,
        backgroundColor: '#ffffff',
        cacheBust: true,
        style: {
          visibility: 'visible',
          display: 'block',
          opacity: '1',
          left: '0',
          top: '0',
          transform: 'none'
        }
      });

      // 5. Restore original style
      Object.assign(element.style, originalStyle);

      if (!canvas) {
        throw new Error('Canvas generation failed');
      }

      toast.loading(`Finalizing PDF document...`, { id: loadingToast });

      // 6. Fix jsPDF image sizing for A4
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pageWidth = 210;
      const pageHeight = 297;
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      
      // Calculate height maintaining aspect ratio
      const imgHeight = (canvasHeight * pageWidth) / canvasWidth;
      
      // Handle multi-page if content is too long for one A4 page
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      pdf.save(fileName);
      
      toast.dismiss(loadingToast);
      toast.success(`${reportType.toUpperCase()} Report generated!`);
    } catch (err) {
      toast.dismiss(loadingToast);
      console.error('PDF Export Error:', err);
      toast.error('Export failed. Please try again or use a desktop browser.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportPDF = async () => {
    // Reuse individual report logic for consistency
    await exportIndividualReport(activeTab);
  };

  const isInvalid = (field: keyof typeof MAX_MARKS | 'quiz1' | 'quiz2' | 'quiz3', val: any) => {
    const numVal = Number(val);
    if (field === 'quiz1' || field === 'quiz2' || field === 'quiz3') return numVal > 15;
    return numVal > MAX_MARKS[field as keyof typeof MAX_MARKS];
  };

  return (
    <div className={`min-h-screen ${theme} bg-slate-50 dark:bg-slate-950 transition-colors duration-500 pb-20 selection:bg-indigo-100 dark:selection:bg-indigo-900/30 font-sans`}>
      <Toaster position="top-center" richColors />
      
      {/* Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 transition-all duration-500">
        <div className="max-w-6xl mx-auto px-4 h-16 sm:h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-600 dark:bg-indigo-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 dark:shadow-none active:scale-95 transition-all">
              <Calculator size={24} className="sm:w-7 sm:h-7" />
            </div>
            <div className="hidden sm:block">
              <h1 className="font-bold text-slate-900 dark:text-slate-100 leading-tight text-base sm:text-lg tracking-tight">DIU ACADEMIC</h1>
              <p className="text-[9px] uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400 font-black">Management System</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
            <TabButton 
              active={activeTab === 'course'} 
              onClick={() => setActiveTab('course')} 
              icon={<LayoutDashboard size={16} />}
              label="Course"
            />
            <TabButton 
              active={activeTab === 'sgpa'} 
              onClick={() => setActiveTab('sgpa')} 
              icon={<BarChart3 size={16} />}
              label="SGPA"
            />
            <TabButton 
              active={activeTab === 'cgpa'} 
              onClick={() => setActiveTab('cgpa')} 
              icon={<Layers size={16} />}
              label="CGPA"
            />
          </nav>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => exportIndividualReport(activeTab)}
              disabled={isExporting}
              className={`flex items-center gap-2 px-4 h-10 sm:h-11 rounded-2xl text-white transition-all shadow-lg active:scale-95 ${
                isExporting 
                  ? 'bg-indigo-400 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100 dark:shadow-none'
              }`}
              title="Export Current Report"
            >
              {isExporting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <FileDown size={18} />
              )}
              <span className="text-[10px] font-black uppercase tracking-widest hidden sm:block">
                {isExporting ? 'Exporting...' : 'Export PDF'}
              </span>
            </button>
            <button 
              onClick={toggleTheme}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-100 dark:hover:border-indigo-800 transition-all active:scale-90 shadow-sm"
              aria-label="Toggle Theme"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
          </div>
        </div>
      </header>

      <div ref={contentRef}>
        <AnimatePresence mode="wait">
          {activeTab === 'course' && (
            <motion.main 
              key="course"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto px-4 mt-6 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-11 pb-20"
            >
        
        {/* Input Column (Sections 1, 2, 3) */}
        <div className="lg:col-span-12 xl:col-span-7 flex flex-col gap-8 sm:gap-10 order-1">
          
          {/* 1. Basic Assessments */}
          <section className="dashboard-card group pdf-avoid-break">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm transition-colors">
                <Users size={22} />
              </div>
              <h2 className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest text-[11px]">Basic Assessments</h2>
            </div>
            <div className="p-6 sm:p-10 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10">
              <InputGroup 
                label="Attendance (%)" 
                value={marks.attendance} 
                onChange={(v) => handleInputChange('attendance', v)}
                max={100}
                placeholder="90"
                icon={<Users size={16} />}
              />
              <InputGroup 
                label="Assignment (Max 5)" 
                value={marks.assignment} 
                onChange={(v) => handleInputChange('assignment', v)}
                max={5}
                placeholder="4.5"
                icon={<FileText size={16} />}
              />
              <div className="sm:col-span-2">
                <InputGroup 
                  label="Presentation (Max 8)" 
                  value={marks.presentation} 
                  onChange={(v) => handleInputChange('presentation', v)}
                  max={8}
                  placeholder="7"
                  icon={<Presentation size={16} />}
                />
              </div>
            </div>
          </section>

          {/* 2. Quiz Records */}
          <section className="dashboard-card pdf-avoid-break">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm transition-colors">
                <ClipboardCheck size={22} />
              </div>
              <h2 className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest text-[11px]">Quiz Records</h2>
            </div>
            <div className="p-6 sm:p-10 space-y-8 sm:space-y-10">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
                <InputGroup label="Quiz 1" value={marks.quiz1} onChange={(v) => handleInputChange('quiz1', v)} max={15} />
                <InputGroup label="Quiz 2" value={marks.quiz2} onChange={(v) => handleInputChange('quiz2', v)} max={15} />
                <InputGroup label="Quiz 3" value={marks.quiz3} onChange={(v) => handleInputChange('quiz3', v)} max={15} />
              </div>
              
              <div className="bg-indigo-50/50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-3xl p-6 flex items-start gap-5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-100 dark:shadow-none shrink-0 transition-all">
                  <Info size={20} />
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-indigo-900 dark:text-indigo-200 leading-relaxed font-medium">
                    DIU converts total quiz marks to 15 using the formula: <br />
                    <span className="font-bold text-indigo-700 dark:text-indigo-300">((Q1 + Q2 + Q3) / 45) × 15</span>. Weightage is automatically adjusted.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Exam Performance */}
          <section className="dashboard-card pdf-avoid-break">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm transition-colors">
                <Trophy size={22} />
              </div>
              <h2 className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest text-[11px]">Exam Performance</h2>
            </div>
            <div className="p-6 sm:p-10 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10">
              <InputGroup 
                label="Mid Term Exam (25)" 
                value={marks.midTerm} 
                onChange={(v) => handleInputChange('midTerm', v)} 
                max={25}
                icon={<TrendingUp size={16} />}
              />
              <InputGroup 
                label="Final Exam (40)" 
                value={marks.finalExam} 
                onChange={(v) => handleInputChange('finalExam', v)} 
                max={40}
                icon={<GraduationCap size={16} />}
              />
            </div>
          </section>
        </div>

        {/* Output Column (Sections 4, 5, 6) */}
        <div className="lg:col-span-12 xl:col-span-5 flex flex-col gap-8 sm:gap-10 order-2">
          
          {/* 4. Current Evaluation Dashboard */}
          <motion.div 
            initial={false}
            animate={{ 
              backgroundColor: theme === 'light' 
                ? (results.status === 'PASS' ? '#F0FDF4' : '#FFF1F2')
                : (results.status === 'PASS' ? 'rgba(5, 46, 27, 0.6)' : 'rgba(69, 10, 10, 0.6)'),
              borderColor: theme === 'light'
                ? (results.status === 'PASS' ? '#BBF7D0' : '#FECACA')
                : (results.status === 'PASS' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)')
            }}
            className="rounded-[3rem] border-2 p-6 sm:p-12 shadow-2xl shadow-indigo-500/5 dark:shadow-black/60 overflow-hidden relative group transition-colors duration-500 backdrop-blur-sm pdf-avoid-break"
          >
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-full flex justify-between items-start mb-6">
                <span className={`inline-block text-[10px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-full border transition-all ${
                  results.status === 'PASS' 
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20' 
                    : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/20'
                }`}>
                  Current Evaluation
                </span>
                <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-90 ${
                  results.status === 'PASS' 
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shadow-emerald-200/50 dark:shadow-none' 
                    : 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 shadow-rose-200/50 dark:shadow-none'
                }`}>
                  {results.status === 'PASS' ? <CheckCircle2 size={32} /> : <XCircle size={32} />}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center">
                <motion.div 
                  key={results.grade}
                  initial={{ scale: 0.9, opacity: 0, y: 10 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  className={`text-[7rem] sm:text-[14rem] font-black tracking-tighter leading-none transition-colors duration-500 ${
                    results.status === 'PASS' 
                      ? 'text-emerald-800 dark:text-emerald-200' 
                      : 'text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {results.grade}
                </motion.div>
                <div className="text-[13px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-[0.4em] mt-2 italic">Letter Grade</div>
              </div>

              <div className="w-full mt-8 sm:mt-14 grid grid-cols-2 gap-3 sm:gap-6">
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-3.5 sm:p-7 flex flex-col shadow-sm border border-slate-200 dark:border-slate-800 transition-all backdrop-blur-md">
                  <div className="text-[9px] sm:text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 sm:mb-3">CGPA</div>
                  <div className="text-xl sm:text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-none">{results.gpa.toFixed(2)}</div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-3.5 sm:p-7 flex flex-col shadow-sm border border-slate-200 dark:border-slate-800 transition-all backdrop-blur-md">
                  <div className="text-[9px] sm:text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 sm:mb-3">Total Marks</div>
                  <div className="text-xl sm:text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-none">{results.totalMarks.toFixed(2)}</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 5. System Alerts */}
          <AnimatePresence mode="wait">
            {results.warnings.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-[2.5rem] p-10 shadow-sm dark:shadow-black/20 pdf-avoid-break"
              >
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0 shadow-sm">
                    <AlertCircle size={24} />
                  </div>
                  <h3 className="font-bold text-2xl text-amber-900 dark:text-amber-200 italic tracking-tight">System Alerts</h3>
                </div>
                <div className="space-y-4">
                  {results.warnings.map((w, idx) => (
                    <motion.div 
                      key={idx} 
                      className="flex items-center gap-5 text-sm text-amber-900 dark:text-amber-100 p-5 bg-white dark:bg-slate-900/50 rounded-2xl border border-amber-100 dark:border-amber-900/20 font-medium shadow-sm transition-all"
                    >
                      <div className="w-2.5 h-2.5 bg-amber-400 rounded-full shrink-0 shadow-sm" />
                      {w}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 6. Target GPA Predictor */}
          <section className="dashboard-card p-6 sm:p-12 pdf-avoid-break">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center text-orange-600 dark:text-orange-400 shadow-sm transition-colors">
                  <Target size={24} />
                </div>
                <h3 className="font-black text-2xl text-slate-800 dark:text-slate-100 uppercase tracking-tight">Target Predictor</h3>
              </div>
            </div>
            
            <div className="space-y-10">
              <div>
                <label className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest mb-6 block">Target Grade Goal</label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-3">
                  {[4.0, 3.75, 3.5, 3.25, 3.0, 2.5, 2.0].map(gpa => (
                    <button
                      key={gpa}
                      onClick={() => setTargetGpa(gpa)}
                      className={`h-12 text-[11px] font-black rounded-xl transition-all border-2 ${
                        targetGpa === gpa 
                        ? 'bg-indigo-600 dark:bg-indigo-500 border-indigo-600 dark:border-indigo-500 text-white shadow-xl shadow-indigo-200 dark:shadow-none scale-110 active:scale-95' 
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-white dark:hover:bg-slate-700 active:scale-95'
                      }`}
                    >
                      {gpa.toFixed(2)}
                    </button>
                  ))}
                </div>
              </div>

              {targetPrediction && (
                <div className="bg-slate-100/50 dark:bg-slate-800/30 rounded-[2.5rem] p-10 space-y-10 border border-slate-200 dark:border-slate-800 shadow-inner">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest leading-none">Min Marks Required</span>
                    <div className="px-6 py-3 rounded-full bg-slate-900 dark:bg-slate-700 text-white text-base font-black tracking-tight">{targetPrediction.targetMin}</div>
                  </div>
                  
                  {targetPrediction.needed > 0 ? (
                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Additional Marks Needed</span>
                        <span className="text-5xl font-black text-orange-600 dark:text-orange-400 leading-none tracking-tight">{targetPrediction.needed}</span>
                      </div>
                      <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden p-0.5 shadow-inner">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, (results.totalMarks / targetPrediction.targetMin) * 100)}%` }}
                          className="h-full bg-orange-500 dark:bg-orange-600 rounded-full shadow-[0_0_15px_rgba(249,115,22,0.4)] dark:shadow-none"
                        />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-bold leading-relaxed text-center px-8 italic opacity-80">
                        🎯 Plan ahead! To reach <span className="text-indigo-600 dark:text-indigo-400 font-black">{targetGpa.toFixed(2)}</span>, you need {targetPrediction.needed} more marks.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-emerald-500 dark:bg-emerald-600 border-4 border-emerald-600 dark:border-emerald-700 rounded-[2rem] p-8 text-white font-black text-base flex flex-col items-center justify-center gap-4 uppercase tracking-widest shadow-2xl shadow-emerald-200 dark:shadow-none">
                      <CheckCircle2 size={44} className="animate-bounce" />
                      Goal Accomplished!
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </motion.main>
          )}

          {activeTab === 'sgpa' && (
            <motion.main 
              key="sgpa"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto px-4 mt-6 sm:mt-10 grid grid-cols-1 xl:grid-cols-12 gap-8 lg:gap-11 pb-20"
            >
              <div className="xl:col-span-8 flex flex-col gap-8 sm:gap-10">
                <section className="dashboard-card pdf-avoid-break">
                  <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm">
                        <BarChart3 size={22} />
                      </div>
                      <h2 className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest text-[11px]">Semester Course Manager</h2>
                    </div>
                    <button 
                      onClick={handleAddCourse}
                      className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 dark:shadow-none active:scale-95"
                    >
                      <Plus size={14} />
                      Add Course
                    </button>
                  </div>
                  
                  <div className="p-6 sm:p-10 space-y-6">
                    <div className="hidden sm:grid grid-cols-12 gap-4 px-4 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                      <div className="col-span-12 sm:col-span-5">Course Name</div>
                      <div className="col-span-6 sm:col-span-3 text-center">Credits</div>
                      <div className="col-span-6 sm:col-span-3 text-center">Grade Point</div>
                    </div>

                    <div className="space-y-4">
                      {courses.map((course) => (
                        <motion.div 
                          key={course.id}
                          layout
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-white dark:bg-slate-900 p-4 sm:p-3 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm"
                        >
                          <div className="col-span-1 sm:col-span-5">
                            <input 
                              type="text" 
                              placeholder="e.g. Mathematics" 
                              value={course.name}
                              onChange={(e) => handleCourseChange(course.id, 'name', e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl h-12 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-3">
                            <input 
                              type="text" 
                              inputMode="decimal"
                              placeholder="Credits" 
                              value={course.credits}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '' || val === '.' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                                  handleCourseChange(course.id, 'credits', val);
                                }
                              }}
                              className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl h-12 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 text-center focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-3">
                            <input 
                              type="text" 
                              inputMode="decimal"
                              placeholder="Point" 
                              value={course.gradePoint}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '' || val === '.' || (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 4)) {
                                  handleCourseChange(course.id, 'gradePoint', val);
                                }
                              }}
                              className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl h-12 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 text-center focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-1 flex justify-center">
                            <button 
                              onClick={() => handleRemoveCourse(course.id)}
                              className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              <div className="xl:col-span-4 space-y-8">
                <div className="rounded-[3rem] border-2 border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/40 p-10 sm:p-12 shadow-2xl shadow-emerald-500/5 transition-all overflow-hidden relative group pdf-avoid-break">
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="inline-block text-[10px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-full border bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20 mb-10">
                      Calculated SGPA
                    </span>
                    <div className="text-[7rem] sm:text-[9rem] font-black tracking-tighter leading-none text-emerald-800 dark:text-emerald-200">
                      {sgpaResults.sgpa.toFixed(2)}
                    </div>
                    <div className="text-[13px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-[0.4em] mt-2 italic">Semester Average</div>
                    
                    <div className="w-full mt-14 space-y-4">
                      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total Credits</span>
                        <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{sgpaResults.totalCredits}</span>
                      </div>
                      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Earned Points</span>
                        <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{sgpaResults.totalEarnedPoints}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.main>
          )}

          {activeTab === 'cgpa' && (
            <motion.main 
              key="cgpa"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto px-4 mt-6 sm:mt-10 grid grid-cols-1 xl:grid-cols-12 gap-8 lg:gap-11 pb-20"
            >
              <div className="xl:col-span-8 flex flex-col gap-8 sm:gap-10">
                <section className="dashboard-card pdf-avoid-break">
                  <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm transition-colors">
                        <Layers size={22} />
                      </div>
                      <h2 className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest text-[11px]">Cumulative Records</h2>
                    </div>
                    <button 
                      onClick={handleAddSemester}
                      className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 dark:shadow-none active:scale-95"
                    >
                      <Plus size={14} />
                      Add Semester
                    </button>
                  </div>
                  
                  <div className="p-6 sm:p-10 space-y-6">
                    {semesters.map((sem) => (
                        <motion.div 
                          key={sem.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex flex-col sm:flex-row gap-6 p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm items-center pdf-avoid-break"
                        >
                        <div className="flex-1 w-full">
                          <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 block">Semester Identification</label>
                          <input 
                            type="text" 
                            value={sem.name}
                            onChange={(e) => handleSemesterChange(sem.id, 'name', e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl h-14 px-5 text-sm font-bold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="w-full sm:w-32">
                          <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 block text-center">SGPA</label>
                          <input 
                            type="text" 
                            inputMode="decimal"
                            value={sem.sgpa}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '' || val === '.' || (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 4)) {
                                handleSemesterChange(sem.id, 'sgpa', val);
                              }
                            }}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl h-14 px-5 text-sm font-bold text-slate-700 dark:text-slate-200 text-center focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="w-full sm:w-32">
                          <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 block text-center">Credits</label>
                          <input 
                            type="text" 
                            inputMode="decimal"
                            value={sem.credits}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '' || val === '.' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                                handleSemesterChange(sem.id, 'credits', val);
                              }
                            }}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl h-14 px-5 text-sm font-bold text-slate-700 dark:text-slate-200 text-center focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <button 
                          onClick={() => handleRemoveSemester(sem.id)}
                          className="sm:mt-6 w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center shadow-sm"
                        >
                          <Trash2 size={20} />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </section>

                <section className="dashboard-card overflow-hidden pdf-avoid-break">
                  <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm transition-colors">
                      <TrendingUp size={22} />
                    </div>
                    <h2 className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest text-[11px]">Academic Progress Visualization</h2>
                  </div>
                  <div className="p-8 h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={semesters.map((s, i) => ({ name: s.name || `S${i+1}`, sgpa: s.sgpa }))}>
                        <defs>
                          <linearGradient id="colorGpa" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'} />
                        <XAxis 
                          dataKey="name" 
                          stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false}
                          tick={{ fontWeight: 900 }}
                        />
                        <YAxis 
                          domain={[0, 4.0]} 
                          stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false}
                          ticks={[0, 1, 2, 3, 4]}
                          tick={{ fontWeight: 900 }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
                            borderRadius: '16px',
                            border: 'none',
                            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                            fontWeight: 900,
                            fontSize: '12px'
                          }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="sgpa" 
                          stroke="#4f46e5" 
                          strokeWidth={4}
                          fillOpacity={1} 
                          fill="url(#colorGpa)" 
                          animationDuration={2000}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              <div className="xl:col-span-4 space-y-8">
                <div className="rounded-[3rem] border-2 border-indigo-200 dark:border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-950/40 p-10 sm:p-12 shadow-2xl shadow-indigo-500/5 transition-all overflow-hidden relative group">
                  <div className="relative z-10 flex flex-col items-center text-center">
                    <span className="inline-block text-[10px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-full border bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20 mb-10">
                      Overall CGPA
                    </span>
                    <div className="text-[7rem] sm:text-[9rem] font-black tracking-tighter leading-none text-indigo-800 dark:text-indigo-200">
                      {cgpaResults.cgpa.toFixed(2)}
                    </div>
                    <div className="text-[13px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-[0.4em] mt-2 italic">Cumulative Average</div>
                    
                    <div className="w-full mt-14 space-y-4">
                      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 flex justify-between items-center transition-all">
                        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total Degree Credits</span>
                        <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{cgpaResults.totalCredits}</span>
                      </div>
                      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 flex justify-between items-center transition-all">
                        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Cumulative Points</span>
                        <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{cgpaResults.totalEarnedPoints}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.main>
          )}
        </AnimatePresence>
      </div>

      {/* Reset Action Area */}
      <div className="flex justify-center px-4 mb-2">
        <button 
          onClick={handleReset}
          className="flex items-center gap-2.5 px-8 py-4 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-[0.2em] hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-all active:scale-95 shadow-xl shadow-indigo-500/5 dark:shadow-none group"
        >
          <RotateCcw size={16} className="group-hover:rotate-[-45deg] transition-transform duration-500" />
          {activeTab === 'course' ? 'Reset Calculator Inputs' : activeTab === 'sgpa' ? 'Reset Semester Data' : 'Reset CGPA Records'}
        </button>
      </div>

      <footer className="max-w-6xl mx-auto px-4 mt-16 sm:mt-24 pb-16 border-t border-slate-200 dark:border-slate-800 pt-16 flex flex-col md:flex-row items-center justify-between gap-10 transition-colors">
        <div className="flex flex-col items-center md:items-start gap-4 text-center md:text-left">
          <p className="text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em] leading-relaxed transition-colors">
            © 2026 DIU CGPA Calculator <span className="mx-2 text-slate-300 dark:text-slate-700">|</span> Developed by <span className="text-indigo-600 dark:text-indigo-400">Riyad Hasan</span>
          </p>
        </div>
        <div className="flex items-center gap-8">
          <DeveloperInfo />
        </div>
      </footer>

      {/* Hidden PDF Templates - Rendered Off-screen for Sharp Capture */}
      <div style={{ position: 'fixed', top: '-10000px', left: '-10000px', width: '794px', pointerEvents: 'none', opacity: 0, zIndex: -9999 }}>
        {/* PDF 1: Course Grade Report */}
        <div 
          ref={courseReportRef} 
          data-pdf-content
          className="bg-white text-black font-sans p-[50px] flex flex-col" 
          style={{ width: '794px', minHeight: '1123px', backgroundColor: '#ffffff' }}
        >
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-[32px] font-bold tracking-tight uppercase mb-6 leading-tight">DAFFODIL INTERNATIONAL UNIVERSITY</h1>
            <div className="space-y-2 text-[15px] font-medium text-slate-800">
              <p className="uppercase tracking-[0.3em] font-bold text-[16px] mb-4">Course Grade Report</p>
              <div className="flex justify-center gap-12 font-semibold">
                <p>Date: {new Date().toLocaleDateString()}</p>
                <p>Time: {new Date().toLocaleTimeString()}</p>
              </div>
            </div>
          </div>

          <div className="h-[2px] bg-black w-full mb-12" />

          {/* Section 1: Assessment Breakdown */}
          <div className="mb-12">
            <h2 className="text-[18px] font-bold uppercase tracking-wider mb-6">Assessment Breakdown</h2>
            <div className="border-[1.5px] border-black">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="border-b-[1.5px] border-black bg-white">
                    <th className="p-4 text-[15px] font-bold uppercase border-r border-black w-1/3">Assessment</th>
                    <th className="p-4 text-[15px] font-bold uppercase text-center border-r border-black">Obtained</th>
                    <th className="p-4 text-[15px] font-bold uppercase text-center border-r border-black">Max Marks</th>
                    <th className="p-4 text-[15px] font-bold uppercase text-center border-r border-black">Weight</th>
                    <th className="p-4 text-[15px] font-bold uppercase text-center">Weighted</th>
                  </tr>
                </thead>
                <tbody className="text-[14px] font-medium">
                  <tr className="border-b border-black">
                    <td className="p-4 border-r border-black">Attendance Participation</td>
                    <td className="p-4 text-center border-r border-black font-bold">{results.attendanceMarks}</td>
                    <td className="p-4 text-center border-r border-black">100</td>
                    <td className="p-4 text-center border-r border-black">7%</td>
                    <td className="p-4 text-center font-bold">{results.attendanceMarks}</td>
                  </tr>
                  <tr className="border-b border-black bg-slate-50/50">
                    <td className="p-4 border-r border-black">Quizzes (Aggregated)</td>
                    <td className="p-4 text-center border-r border-black font-bold">{results.convertedQuizMarks}</td>
                    <td className="p-4 text-center border-r border-black">45</td>
                    <td className="p-4 text-center border-r border-black">15%</td>
                    <td className="p-4 text-center font-bold">{results.convertedQuizMarks}</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-4 border-r border-black">Practical Assignment</td>
                    <td className="p-4 text-center border-r border-black font-bold">{marks.assignment || 0}</td>
                    <td className="p-4 text-center border-r border-black">5</td>
                    <td className="p-4 text-center border-r border-black">5%</td>
                    <td className="p-4 text-center font-bold">{marks.assignment || 0}</td>
                  </tr>
                  <tr className="border-b border-black bg-slate-50/50">
                    <td className="p-4 border-r border-black">Academic Presentation</td>
                    <td className="p-4 text-center border-r border-black font-bold">{marks.presentation || 0}</td>
                    <td className="p-4 text-center border-r border-black">8</td>
                    <td className="p-4 text-center border-r border-black">8%</td>
                    <td className="p-4 text-center font-bold">{marks.presentation || 0}</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-4 border-r border-black">Mid Term Examination</td>
                    <td className="p-4 text-center border-r border-black font-bold">{marks.midTerm || 0}</td>
                    <td className="p-4 text-center border-r border-black">25</td>
                    <td className="p-4 text-center border-r border-black">25%</td>
                    <td className="p-4 text-center font-bold">{marks.midTerm || 0}</td>
                  </tr>
                  <tr className="border-b border-black bg-slate-50/50">
                    <td className="p-4 border-r border-black">Final Examination</td>
                    <td className="p-4 text-center border-r border-black font-bold">{marks.finalExam || 0}</td>
                    <td className="p-4 text-center border-r border-black">40</td>
                    <td className="p-4 text-center border-r border-black">40%</td>
                    <td className="p-4 text-center font-bold">{marks.finalExam || 0}</td>
                  </tr>
                  <tr className="font-bold bg-white text-[15px] border-b border-black">
                    <td className="p-5 uppercase border-r border-black">Aggregate Total</td>
                    <td className="p-5 text-center border-r border-black text-[18px]">{results.totalMarks.toFixed(2)}</td>
                    <td className="p-5 text-center border-r border-black">100</td>
                    <td className="p-5 text-center border-r border-black">100%</td>
                    <td className="p-5 text-center text-[18px]">{results.totalMarks.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Summary Section */}
          <div className="mb-14">
            <h2 className="text-[18px] font-bold uppercase tracking-wider mb-8">Performance Summary</h2>
            <div className="grid grid-cols-3 gap-10">
              <div className="border-[1.5px] border-black p-8 flex flex-col items-center justify-center text-center">
                <div className="text-[12px] font-bold uppercase tracking-widest text-slate-500 mb-3">Total Marks</div>
                <div className="text-[24px] font-bold text-black">{results.totalMarks.toFixed(2)}</div>
              </div>
              <div className="border-[1.5px] border-black p-8 flex flex-col items-center justify-center text-center">
                <div className="text-[12px] font-bold uppercase tracking-widest text-slate-500 mb-3">Grade</div>
                <div className="text-[24px] font-bold text-black">{results.grade}</div>
              </div>
              <div className="border-[1.5px] border-black p-8 flex flex-col items-center justify-center text-center">
                <div className="text-[12px] font-bold uppercase tracking-widest text-slate-500 mb-3">GPA</div>
                <div className="text-[24px] font-bold text-black">{results.gpa.toFixed(2)}</div>
              </div>
            </div>
          </div>

<div className="mt-auto" />
        </div>

        {/* PDF 2: SGPA Report */}
        <div 
          ref={sgpaReportRef} 
          data-pdf-content
          className="bg-white text-black font-sans p-[50px] flex flex-col" 
          style={{ width: '794px', minHeight: '1123px', backgroundColor: '#ffffff' }}
        >
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-[32px] font-bold tracking-tight uppercase mb-6 leading-tight">DAFFODIL INTERNATIONAL UNIVERSITY</h1>
            <div className="space-y-2 text-[15px] font-medium text-slate-800">
              <p className="uppercase tracking-[0.3em] font-bold text-[16px] mb-4">Academic Transcript (SGPA)</p>
              <p className="font-semibold">Date: {new Date().toLocaleDateString()}</p>
            </div>
          </div>

          <div className="h-[2px] bg-black w-full mb-12" />

          {/* Transcript Content */}
          <div className="mb-12">
            <h2 className="text-[18px] font-bold uppercase tracking-wider mb-6">Academic Performance Summary</h2>
            <div className="border-[1.5px] border-black">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="border-b-[1.5px] border-black bg-slate-50">
                    <th className="p-4 text-[14px] font-bold uppercase text-center w-20 border-r border-black">SL</th>
                    <th className="p-4 text-[14px] font-bold uppercase border-r border-black w-2/5">Course Name</th>
                    <th className="p-4 text-[14px] font-bold uppercase text-center border-r border-black">Credits</th>
                    <th className="p-4 text-[14px] font-bold uppercase text-center border-r border-black">Grade Point</th>
                    <th className="p-4 text-[14px] font-bold uppercase text-center">Earned</th>
                  </tr>
                </thead>
                <tbody className="text-[14px] font-medium">
                  {courses.map((course, idx) => (
                    <tr key={course.id} className="border-b border-slate-300">
                      <td className="p-4 text-center border-r border-slate-300 font-semibold">{String(idx + 1).padStart(2, '0')}</td>
                      <td className="p-4 uppercase border-r border-slate-300 leading-relaxed font-bold">{course.name || `Course Component ${idx + 1}`}</td>
                      <td className="p-4 text-center border-r border-slate-300">{course.credits}</td>
                      <td className="p-4 text-center border-r border-slate-300 font-bold">{Number(course.gradePoint).toFixed(2)}</td>
                      <td className="p-4 text-center font-bold">{(Number(course.credits) * Number(course.gradePoint)).toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold bg-white text-[15px] border-t border-black">
                    <td colSpan={2} className="p-5 uppercase border-r border-black">Semester Aggregate</td>
                    <td className="p-5 text-center border-r border-black">{sgpaResults.totalCredits}</td>
                    <td className="p-5 text-center border-r border-black">-</td>
                    <td className="p-5 text-center">{sgpaResults.totalEarnedPoints.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-center mt-12 mb-16">
            <div className="border-[2px] border-black p-12 flex flex-col items-center justify-center min-w-[350px]">
              <div className="text-[14px] font-bold uppercase tracking-[0.4em] text-slate-600 mb-4">Calculated SGPA</div>
              <div className="text-[85px] font-bold tracking-tighter text-black leading-none mb-4">{sgpaResults.sgpa.toFixed(2)}</div>
              <div className="text-[12px] font-bold uppercase tracking-widest text-slate-400 border-t border-slate-200 pt-6 w-full text-center">
                Academic Standing Verified
              </div>
            </div>
          </div>
          
          <div className="mt-auto" />
        </div>

        {/* PDF 3: CGPA Report */}
        <div 
          ref={cgpaReportRef} 
          data-pdf-content
          className="bg-white text-black font-sans p-[50px] flex flex-col" 
          style={{ width: '794px', minHeight: '1123px', backgroundColor: '#ffffff' }}
        >
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-[32px] font-bold tracking-tight uppercase mb-6 leading-tight">DAFFODIL INTERNATIONAL UNIVERSITY</h1>
            <div className="space-y-2 text-[15px] font-medium text-slate-800">
              <p className="uppercase tracking-[0.3em] font-bold text-[16px] mb-4">Cumulative Transcript (CGPA)</p>
              <p className="font-semibold">Authentication Date: {new Date().toLocaleDateString()}</p>
            </div>
          </div>

          <div className="h-[2px] bg-black w-full mb-12" />

          {/* Transcript Content */}
          <div className="mb-12">
            <h2 className="text-[18px] font-bold uppercase tracking-wider mb-6">Academic Progression Summary</h2>
            <div className="border-[1.5px] border-black">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="border-b-[1.5px] border-black bg-slate-50">
                    <th className="p-4 text-[14px] font-bold uppercase border-r border-black w-2/5">Academic Semester</th>
                    <th className="p-4 text-[14px] font-bold uppercase text-center border-r border-black">SGPA</th>
                    <th className="p-4 text-[14px] font-bold uppercase text-center border-r border-black">Credits</th>
                    <th className="p-4 text-[14px] font-bold uppercase text-center">Semester Points</th>
                  </tr>
                </thead>
                <tbody className="text-[14px] font-medium">
                  {semesters.map((sem, idx) => (
                    <tr key={sem.id} className="border-b border-black">
                      <td className="p-4 border-r border-black uppercase font-bold tracking-tight">{sem.name}</td>
                      <td className="p-4 text-center border-r border-black font-bold">{Number(sem.sgpa).toFixed(2)}</td>
                      <td className="p-4 text-center border-r border-black">{sem.credits}</td>
                      <td className="p-4 text-center font-bold">{(Number(sem.sgpa) * Number(sem.credits)).toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold bg-white text-[15px] border-t border-black">
                    <td className="p-5 uppercase border-r border-black">Degree Totals</td>
                    <td className="p-5 text-center border-r border-black">-</td>
                    <td className="p-5 text-center border-r border-black">{cgpaResults.totalCredits}</td>
                    <td className="p-5 text-center">{cgpaResults.totalEarnedPoints.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-center mt-12 mb-16">
            <div className="border-[3px] border-black p-16 flex flex-col items-center justify-center min-w-[380px]">
              <div className="text-[16px] font-bold uppercase tracking-[0.5em] text-slate-500 mb-6 italic">Final Cumulative GPA</div>
              <div className="text-[110px] font-bold tracking-tighter leading-none mb-8">{cgpaResults.cgpa.toFixed(2)}</div>
              <div className="px-12 py-4 border-2 border-black text-[13px] font-bold uppercase tracking-[0.3em] font-mono">
                Academic Standing: {cgpaResults.cgpa >= 2.0 ? 'EXCELLENT' : 'PROBATION'}
              </div>
            </div>
          </div>

          <div className="mt-auto" />
        </div>
      </div>
    </div>
  );
}

function DeveloperInfo() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="px-6 py-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-indigo-700 dark:hover:text-indigo-300 transition-all flex items-center gap-2 shadow-sm active:scale-95 border-b-2 border-b-indigo-100/50 dark:border-b-indigo-900/50"
      >
        <Users size={14} />
        Developer Info
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-[280px] bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl dark:shadow-black/80 overflow-hidden border border-slate-100 dark:border-slate-800 transition-all duration-500"
            >
              {/* Sleek Minimal Header */}
              <div className="h-16 bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-600 relative overflow-hidden shadow-lg">
                <div className="absolute top-4 right-4 z-20">
                  <button 
                    onClick={() => setIsOpen(false)}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-all active:scale-90"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
              </div>

              {/* Profile Body */}
              <div className="px-6 pb-8 -mt-10 relative z-10 flex flex-col items-center">
                <div className="w-20 h-20 bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-3xl font-black border-[6px] border-white dark:border-slate-900 mb-4 transition-all">
                  RH
                </div>
                
                <div className="text-center mb-6">
                  <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Riyad Hasan</h3>
                  <div className="flex items-center justify-center mt-1">
                    <span className="text-[8px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-400/10 px-3 py-1 rounded-full border border-indigo-100 dark:border-indigo-400/20">Software Engineering Student</span>
                  </div>
                </div>

                <div className="w-full space-y-2.5">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 transition-colors">
                    <GraduationCap size={16} className="text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <span className="text-[9px] font-bold text-slate-700 dark:text-slate-300 truncate">Daffodil International University</span>
                  </div>

                  <a href="mailto:riyadhasantawhid@gmail.com" className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-200 dark:hover:border-indigo-500/50 transition-all group">
                    <Mail size={16} className="text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 transition-colors" />
                    <span className="text-[9px] font-bold text-slate-700 dark:text-slate-300 truncate">riyadhasantawhid@gmail.com</span>
                  </a>

                  <div className="grid grid-cols-2 gap-2.5">
                    <a 
                      href="https://github.com/Riyad-Hasan-Tawhid" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 p-3 bg-slate-900 dark:bg-black rounded-2xl hover:bg-black dark:hover:bg-slate-950 transition-all active:scale-95 group border border-slate-800 dark:border-slate-700"
                    >
                      <Github size={14} className="text-white" />
                      <span className="text-[8px] font-black text-white uppercase tracking-widest">Github</span>
                    </a>
                    <a 
                      href="https://www.linkedin.com/in/riyad-hasan-tawhid/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 p-3 bg-[#0077b5] rounded-2xl hover:opacity-90 transition-all active:scale-95 group shadow-sm"
                    >
                      <Linkedin size={14} className="text-white" />
                      <span className="text-[8px] font-black text-white uppercase tracking-widest">LinkedIn</span>
                    </a>
                  </div>

                  <a 
                    href="https://riyad-hasan-tawhid.com/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full p-4 bg-indigo-600 dark:bg-indigo-500 text-white rounded-2xl hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-all active:scale-[0.98] group shadow-xl shadow-indigo-100 dark:shadow-none border-b-4 border-indigo-800 dark:border-indigo-700"
                  >
                    <ExternalLink size={14} className="group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">View Portfolio</span>
                  </a>
                </div>

                <button 
                  onClick={() => setIsOpen(false)}
                  className="mt-6 flex items-center gap-2 text-[8px] font-black text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 uppercase tracking-[0.15em] transition-colors"
                >
                  <Home size={11} />
                  Home
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}


interface InputGroupProps {
  label: string;
  value: string | number;
  onChange: (val: string) => void;
  max: number;
  placeholder?: string;
  icon?: React.ReactNode;
}

function InputGroup({ label, value, onChange, max, placeholder, icon }: InputGroupProps) {
  const isError = Number(value) > max;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <label className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2 transition-colors">
          <span className="shrink-0 accent-purple">{icon}</span>
          <span>{label}</span>
        </label>
        {isError && (
          <motion.span 
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[9px] text-rose-500 font-black bg-rose-500/10 dark:bg-rose-500/20 px-3 py-1 rounded-full leading-none shrink-0 border border-rose-500/20 dark:border-rose-500/40 uppercase transition-colors"
          >
            Over Limit
          </motion.span>
        )}
      </div>
      <div className="relative group">
        <input
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || "0"}
          className={`premium-input w-full h-16 px-6 text-lg font-black ${
            isError 
            ? 'border-rose-500/50 bg-rose-50/50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400' 
            : ''
          }`}
        />
        <div className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 dark:text-slate-500 pointer-events-none transition-colors uppercase tracking-widest">
          MAX: {max}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
        active 
          ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm scale-105 border border-slate-200 dark:border-slate-700' 
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

