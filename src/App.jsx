import React, { useState, useEffect, useRef } from "react";
import {
  Briefcase,
  ChevronRight,
  Code,
  Cpu,
  CheckCircle,
  Circle,
  Award,
  BookOpen,
  Target,
  TrendingUp,
  Loader2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";

/**
 * ==========================================
 * CONFIGURATION & API HANDLING
 * ==========================================
 */

// ----------------------------------------------------------------------
// ENTER YOUR GEMINI API KEY HERE FOR THE APP TO WORK 
// ----------------------------------------------------------------------
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

const GeminiService = {
  async generateJSON(systemPrompt, userPrompt) {
    if (!apiKey)
      throw new Error("API Key is missing. Please add it to the code.");

    const payload = {
      contents: [{ parts: [{ text: userPrompt }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    };

    try {
      const response = await fetch(GEMINI_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error?.message || "Gemini API Error");
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) throw new Error("No content returned from Gemini");

      return JSON.parse(text);
    } catch (error) {
      console.error("Gemini Service Error:", error);
      throw error;
    }
  },

  async analyzeResume(resumeText) {
    const systemPrompt = `
      You are an expert Technical Recruiter and Career Coach. 
      Analyze the provided resume text.
      Extract:
      1. A list of hard and soft skills.
      2. Inferred experience level (Junior, Mid, Senior, Lead).
      3. Primary domain exposure (e.g., "Fintech", "E-commerce", "Embedded").
      4. A brief 2-sentence professional summary.
      
      Return ONLY raw JSON with this structure:
      {
        "skills": ["string", "string"],
        "experienceLevel": "string",
        "primaryDomain": "string",
        "summary": "string"
      }
    `;
    return this.generateJSON(systemPrompt, resumeText);
  },

  async detectGaps(currentProfile, targetRole) {
    const systemPrompt = `
      You are a Hiring Manager for the role: "${targetRole}".
      Compare the candidate's profile (skills, level) against the standard requirements for this role.
      
      Identify specific skill gaps. Categorize them as:
      - "Core": Absolutely required for the job.
      - "Supporting": Helpful adjacent skills or tools.
      - "Nice-to-have": Bonus skills.

      Return ONLY raw JSON with this structure:
      {
        "gaps": [
          { "skill": "string", "category": "Core" | "Supporting" | "Nice-to-have", "reason": "string" }
        ],
        "verdict": "string (e.g., 'Strong Match', 'Moderate Gap', 'Significant Pivot')"
      }
    `;
    const userPrompt = JSON.stringify({
      currentSkills: currentProfile.skills,
      currentLevel: currentProfile.experienceLevel,
      targetRole: targetRole,
    });
    return this.generateJSON(systemPrompt, userPrompt);
  },

  async generateRoadmap(gaps, targetRole, currentLevel) {
    const systemPrompt = `
      You are a Lead Mentor. Create a step-by-step upskilling roadmap for a ${currentLevel} professional transitioning to ${targetRole}.
      Focus SPECIFICALLY on closing these gaps: ${gaps
        .map((g) => g.skill)
        .join(", ")}.
      
      Break it down into 3-5 logical stages (e.g., Foundations, Advanced, Capstone).
      
      Return ONLY raw JSON with this structure:
      {
        "stages": [
          {
            "id": 1,
            "title": "string",
            "duration": "string (e.g. '2 Weeks')",
            "objective": "string",
            "tasks": ["string", "string"]
          }
        ]
      }
    `;
    return this.generateJSON(systemPrompt, "Generate roadmap now.");
  },
};

/**
 * ==========================================
 * VISUAL COMPONENTS
 * ==========================================
 */

const ParticleBackground = ({ darkMode }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animationFrameId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);
    resize();

    // Configuration based on mode
    const particleColor = darkMode ? "255, 255, 255" : "79, 70, 229"; // White or Indigo
    const connectionDistance = 150;

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      dx: (Math.random() - 0.5) * 0.7, // Slower movement for constellations
      dy: (Math.random() - 0.5) * 0.7,
      size: Math.random() * 2 + 1,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update and Draw Particles
      particles.forEach((p, i) => {
        p.x += p.dx;
        p.y += p.dy;

        // Bounce off walls
        if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.dy *= -1;

        // Draw Dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${particleColor}, ${darkMode ? 0.5 : 0.3})`;
        ctx.fill();

        // Draw Constellation Connections
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < connectionDistance) {
            ctx.beginPath();
            const opacity = 1 - distance / connectionDistance;
            ctx.strokeStyle = `rgba(${particleColor}, ${
              opacity * (darkMode ? 0.5 : 0.5)
            })`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [darkMode]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed top-0 left-0 w-full h-full pointer-events-none z-0 transition-colors duration-700"
    />
  );
};

const GlassCard = ({ children, className = "" }) => (
  <div
    className={`
    bg-white/70 dark:bg-slate-900/60 
    backdrop-blur-xl border border-white/40 dark:border-white/10 
    shadow-xl rounded-2xl p-6 md:p-8 
    text-slate-900 dark:text-slate-100
    transition-all duration-500
    ${className}
  `}>
    {children}
  </div>
);

const Button = ({
  onClick,
  children,
  variant = "primary",
  disabled = false,
  className = "",
}) => {
  const base =
    "px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 transform active:scale-95";
  const styles = {
    primary:
      "bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200/50 dark:shadow-indigo-900/30 disabled:bg-indigo-300 dark:disabled:bg-indigo-900/50",
    secondary:
      "bg-white dark:bg-slate-800 text-indigo-900 dark:text-indigo-300 border border-indigo-100 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-700 shadow-sm",
    outline:
      "border-2 border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-800",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${styles[variant]} ${className}`}>
      {disabled && <Loader2 className="w-5 h-5 animate-spin" />}
      {children}
    </button>
  );
};

const RevealTransition = ({ children, delay = 0 }) => (
  <div
    className="animate-slide-up opacity-0"
    style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}>
    {children}
  </div>
);

/**
 * ==========================================
 * MAIN APP LOGIC
 * ==========================================
 */

export default function ReSkillAI() {
  // --- State ---
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [showContent, setShowContent] = useState(false);

  // Data
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [profile, setProfile] = useState(null);
  const [gapAnalysis, setGapAnalysis] = useState(null);
  const [roadmap, setRoadmap] = useState(null);

  // Progress Persistence
  const [completedTasks, setCompletedTasks] = useState({});

  // --- Effects ---
  // Initial mount: reveal animation + load progress + infer initial theme
  useEffect(() => {
    setTimeout(() => setShowContent(true), 100);

    const savedProgress = localStorage.getItem("reskill_progress");
    if (savedProgress) setCompletedTasks(JSON.parse(savedProgress));

    const savedTheme = localStorage.getItem("reskill_theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setDarkMode(savedTheme === "dark");
    } else if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      setDarkMode(true);
    }
  }, []);

  // Persist progress
  useEffect(() => {
    localStorage.setItem("reskill_progress", JSON.stringify(completedTasks));
  }, [completedTasks]);

  // Sync dark mode with <html> and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("reskill_theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("reskill_theme", "light");
    }
  }, [darkMode]);

  // --- Handlers ---
  const handleAnalyzeResume = async () => {
    if (!resumeText.trim()) return setError("Please enter your resume text.");
    setLoading(true);
    setError(null);
    try {
      const result = await GeminiService.analyzeResume(resumeText);
      setProfile(result);
      setStep(2);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFullAnalysis = async () => {
    if (!targetRole.trim()) return setError("Please enter a target role.");
    setLoading(true);
    setError(null);
    try {
      const gaps = await GeminiService.detectGaps(profile, targetRole);
      setGapAnalysis(gaps);
      const map = await GeminiService.generateRoadmap(
        gaps.gaps,
        targetRole,
        profile.experienceLevel
      );
      setRoadmap(map);
      setStep(3);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = (stageId, taskIndex) => {
    const key = `${stageId}-${taskIndex}`;
    setCompletedTasks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const calculateProgress = () => {
    if (!roadmap) return 0;
    let total = 0;
    let done = 0;
    roadmap.stages.forEach((stage) => {
      stage.tasks.forEach((_, idx) => {
        total++;
        if (completedTasks[`${stage.id}-${idx}`]) done++;
      });
    });
    return total === 0 ? 0 : Math.round((done / total) * 100);
  };

  // --- Render Steps ---

  const renderIntro = () => (
    <RevealTransition>
      <div className="text-center max-w-2xl mx-auto py-12">
        <div className="inline-flex items-center justify-center p-4 bg-indigo-100 dark:bg-indigo-900/30 rounded-full mb-6 animate-bounce-slow">
          <Sparkles className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
        </div>
        <h1 className="text-5xl md:text-7xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight">
          ReSkill{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-500 dark:from-indigo-400 dark:to-purple-400">
            AI
          </span>
        </h1>
        <p className="text-xl text-slate-600 dark:text-slate-300 mb-10 leading-relaxed">
          Your AI-powered career coach. Upload your background, choose a target
          role, and get a personalized, gap-focused learning roadmap instantly.
        </p>
        <Button
          onClick={() => setStep(1)}
          className="mx-auto text-lg px-10 py-4 shadow-xl hover:shadow-2xl hover:-translate-y-1">
          Start Your Journey <ChevronRight />
        </Button>
        {!apiKey && (
          <div className="mt-8 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg text-sm">
            <AlertCircle className="w-4 h-4 inline mr-2" />
            <strong>Configuration Required:</strong> Please add your Gemini API
            Key in the code to proceed.
          </div>
        )}
      </div>
    </RevealTransition>
  );

  const renderResumeInput = () => (
    <RevealTransition>
      <div className="max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
          Tell us about yourself
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">
          Paste your resume, LinkedIn summary, or a list of your skills.
        </p>

        <GlassCard className="transition-all hover:border-indigo-300 dark:hover:border-indigo-700">
          <textarea
            className="w-full h-64 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none font-mono text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400"
            placeholder="e.g., Software Engineer with 3 years experience in React, Node.js..."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />
          <div className="mt-6 flex justify-end">
            <Button
              onClick={handleAnalyzeResume}
              disabled={loading || !resumeText}>
              {loading ? "Analyzing Profile..." : "Analyze Profile"}
            </Button>
          </div>
          {error && (
            <p className="mt-4 text-red-500 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded border border-red-100 dark:border-red-900">
              {error}
            </p>
          )}
        </GlassCard>
      </div>
    </RevealTransition>
  );

  const renderRoleSelection = () => (
    <RevealTransition>
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => setStep(1)}
          className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 mb-4 flex items-center gap-1 text-sm transition-colors">
          &larr; Back to Resume
        </button>
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
          Where do you want to go?
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">
          Enter your dream job title to generate a gap analysis.
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard>
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Your Profile
              </h3>
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-xs font-bold border border-indigo-200 dark:border-indigo-800">
                  {profile.experienceLevel}
                </span>
                <span className="bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-3 py-1 rounded-full text-xs font-bold border border-purple-200 dark:border-purple-800">
                  {profile.primaryDomain}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                {profile.summary}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Top Skills Detected
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.skills.slice(0, 8).map((s, i) => (
                  <span
                    key={i}
                    className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-1 rounded text-xs border border-slate-200 dark:border-slate-700">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </GlassCard>

          <GlassCard className="flex flex-col justify-center">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Target Job Role
            </label>
            <input
              type="text"
              className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-indigo-500 focus:outline-none mb-4 text-lg text-slate-900 dark:text-white placeholder-slate-400"
              placeholder="e.g. Senior Frontend Developer"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
            />
            <div className="flex flex-wrap gap-2 mb-6">
              {[
                "Product Manager",
                "Data Scientist",
                "Full Stack Dev",
                "UX Designer",
              ].map((role) => (
                <button
                  key={role}
                  onClick={() => setTargetRole(role)}
                  className="text-xs border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-full hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:border-indigo-200 dark:hover:border-indigo-700 transition-colors text-slate-500 dark:text-slate-400">
                  {role}
                </button>
              ))}
            </div>
            <Button onClick={handleFullAnalysis} disabled={loading}>
              {loading ? "Generating Roadmap..." : "Generate Roadmap"}
            </Button>
            {error && (
              <p className="mt-4 text-red-500 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded border border-red-100 dark:border-red-900">
                {error}
              </p>
            )}
          </GlassCard>
        </div>
      </div>
    </RevealTransition>
  );

  const renderDashboard = () => {
    const progress = calculateProgress();

    return (
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        {/* Header Stats */}
        <RevealTransition>
          <div className="flex flex-col md:flex-row justify-between items-end gap-4">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                {targetRole} Roadmap
              </h2>
              <p className="text-slate-500 dark:text-slate-400 mt-1">
                Transitioning from{" "}
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {profile.primaryDomain}
                </span>{" "}
                • {profile.experienceLevel}
              </p>
            </div>
            <div className="flex items-center gap-4 bg-white/60 dark:bg-slate-800/60 p-4 rounded-xl border border-white/40 dark:border-slate-700 shadow-sm backdrop-blur-sm">
              <div className="text-right">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase">
                  Progress
                </div>
                <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {progress}%
                </div>
              </div>
              <div className="w-16 h-16 relative flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke={darkMode ? "#334155" : "#e2e8f0"}
                    strokeWidth="6"
                    fill="none"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke={darkMode ? "#818cf8" : "#4f46e5"}
                    strokeWidth="6"
                    fill="none"
                    strokeDasharray={175}
                    strokeDashoffset={175 - (175 * progress) / 100}
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
              </div>
            </div>
          </div>
        </RevealTransition>

        {/* Gap Analysis */}
        <div className="grid md:grid-cols-3 gap-6">
          <div
            className="md:col-span-2 animate-slide-up"
            style={{
              animationDelay: "100ms",
              animationFillMode: "forwards",
              opacity: 0,
            }}>
            <GlassCard className="h-full">
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                <h3 className="font-bold text-slate-800 dark:text-white">
                  Skill Gap Analysis
                </h3>
              </div>
              <div className="space-y-3">
                {gapAnalysis.gaps.map((gap, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 p-3 rounded-lg bg-white/40 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/50 hover:border-indigo-100 dark:hover:border-indigo-900 transition-colors">
                    <div
                      className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                        gap.category === "Core"
                          ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"
                          : gap.category === "Supporting"
                          ? "bg-orange-400"
                          : "bg-green-400"
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {gap.skill}
                        </span>
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                            gap.category === "Core"
                              ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                              : gap.category === "Supporting"
                              ? "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300"
                              : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                          }`}>
                          {gap.category}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {gap.reason}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          <div
            className="animate-slide-up"
            style={{
              animationDelay: "200ms",
              animationFillMode: "forwards",
              opacity: 0,
            }}>
            <GlassCard className="h-full bg-gradient-to-br from-indigo-600 to-purple-700 dark:from-indigo-900 dark:to-purple-900 text-white border-none shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
              <h3 className="font-bold text-lg mb-2 opacity-90 relative z-10">
                AI Verdict
              </h3>
              <div className="text-3xl font-bold mb-4 relative z-10">
                {gapAnalysis.verdict}
              </div>
              <p className="text-indigo-100 dark:text-indigo-200 text-sm leading-relaxed mb-6 relative z-10">
                Based on your {profile.experienceLevel} experience in{" "}
                {profile.primaryDomain}, this path focuses on bridging specific{" "}
                {gapAnalysis.gaps.filter((g) => g.category === "Core").length}{" "}
                core gaps.
              </p>
              <div className="mt-auto pt-4 border-t border-white/20 relative z-10">
                <div className="text-xs uppercase tracking-wider opacity-70 mb-1">
                  Estimated Time
                </div>
                <div className="font-semibold text-lg">
                  {roadmap.stages.reduce(
                    (acc, curr) => acc + parseInt(curr.duration),
                    0
                  ) || "8-12"}{" "}
                  Weeks
                </div>
              </div>
            </GlassCard>
          </div>
        </div>

        {/* Roadmap Timeline */}
        <div
          className="animate-slide-up"
          style={{
            animationDelay: "300ms",
            animationFillMode: "forwards",
            opacity: 0,
          }}>
          <h3 className="text-xl font-bold text-slate-800 dark:text-white pl-2 mb-6">
            Personalized Learning Roadmap
          </h3>
          <div className="relative border-l-2 border-indigo-100 dark:border-slate-700 ml-4 md:ml-8 space-y-12">
            {roadmap.stages.map((stage, idx) => (
              <div key={stage.id} className="relative pl-8 md:pl-12 group">
                {/* Timeline Dot */}
                <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-white dark:bg-slate-900 border-4 border-indigo-500 dark:border-indigo-400 shadow-[0_0_0_4px_rgba(99,102,241,0.1)] group-hover:shadow-[0_0_0_6px_rgba(99,102,241,0.2)] transition-shadow duration-300" />

                <div className="mb-6">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded uppercase tracking-wide">
                      Stage {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded uppercase tracking-wide border border-slate-100 dark:border-slate-700">
                      {stage.duration}
                    </span>
                  </div>
                  <h4 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stage.title}
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 mt-1">
                    {stage.objective}
                  </p>
                </div>

                <div className="grid gap-3">
                  {stage.tasks.map((task, tIdx) => {
                    const isDone = completedTasks[`${stage.id}-${tIdx}`];
                    return (
                      <div
                        key={tIdx}
                        onClick={() => toggleTask(stage.id, tIdx)}
                        className={`
                          group/item flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-300
                          ${
                            isDone
                              ? "bg-indigo-50/50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800"
                              : "bg-white dark:bg-slate-800/50 border-slate-100 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-500/50 hover:shadow-lg hover:-translate-y-0.5"
                          }
                        `}>
                        <div
                          className={`
                          w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors
                          ${
                            isDone
                              ? "bg-indigo-600 border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500"
                              : "border-slate-300 dark:border-slate-600 group-hover/item:border-indigo-400"
                          }
                        `}>
                          {isDone && (
                            <CheckCircle className="w-4 h-4 text-white" />
                          )}
                        </div>
                        <span
                          className={`text-sm md:text-base transition-colors ${
                            isDone
                              ? "text-slate-400 dark:text-slate-500 line-through"
                              : "text-slate-700 dark:text-slate-200"
                          }`}>
                          {task}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center pt-12 border-t border-slate-200 dark:border-slate-700">
          <Button
            variant="secondary"
            onClick={() => {
              setStep(0);
              setResumeText("");
              setTargetRole("");
              setCompletedTasks({});
            }}>
            <RefreshCw className="w-4 h-4" /> Start New Path
          </Button>
          <p className="mt-6 text-xs text-slate-400 dark:text-slate-500 max-w-lg mx-auto">
            Disclaimer: ReSkill AI provides advisory guidance generated by
            artificial intelligence. Roadmaps do not guarantee employment.
            Always verify learning resources independently.
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="transition-colors duration-500">
      <style>{`
        @keyframes reveal {
          0% { clip-path: circle(0% at 50% 50%); }
          100% { clip-path: circle(150% at 50% 50%); }
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes bounceSlow {
          0%, 100% { transform: translateY(-5%); }
          50% { transform: translateY(5%); }
        }
        .reveal-anim {
          animation: reveal 1.5s cubic-bezier(0.77, 0, 0.175, 1) forwards;
        }
        .animate-slide-up {
          animation: slideUp 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        .animate-bounce-slow {
          animation: bounceSlow 3s infinite ease-in-out;
        }
      `}</style>

      <div
        className={`
        min-h-screen font-sans relative overflow-x-hidden selection:bg-indigo-100 dark:selection:bg-indigo-900 selection:text-indigo-900 dark:selection:text-white
        bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100
        transition-colors duration-700
        ${showContent ? "reveal-anim" : "opacity-0"}
      `}>
        <ParticleBackground darkMode={darkMode} />

        {/* Navbar */}
        <nav className="fixed top-0 w-full z-50 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-white/20 dark:border-slate-800 transition-colors duration-500">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
            <div
              className="flex items-center gap-2 font-bold text-xl tracking-tight cursor-pointer"
              onClick={() => setStep(0)}>
              <div className="w-8 h-8 bg-indigo-600 dark:bg-indigo-500 rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                <TrendingUp size={20} />
              </div>
              <span className="text-slate-900 dark:text-white">ReSkill AI</span>
            </div>

            <div className="flex items-center gap-6">
              {step > 0 && (
                <div className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-500 dark:text-slate-400">
                  <span
                    className={
                      step >= 1 ? "text-indigo-600 dark:text-indigo-400" : ""
                    }>
                    Profile
                  </span>
                  <ChevronRight size={14} />
                  <span
                    className={
                      step >= 2 ? "text-indigo-600 dark:text-indigo-400" : ""
                    }>
                    Target
                  </span>
                  <ChevronRight size={14} />
                  <span
                    className={
                      step >= 3 ? "text-indigo-600 dark:text-indigo-400" : ""
                    }>
                    Roadmap
                  </span>
                </div>
              )}

              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                aria-label="Toggle Dark Mode">
                {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="relative z-10 pt-32 px-6 pb-12 min-h-screen">
          <div className="max-w-6xl mx-auto">
            {step === 0 && renderIntro()}
            {step === 1 && renderResumeInput()}
            {step === 2 && renderRoleSelection()}
            {step === 3 && renderDashboard()}
          </div>
        </main>
      </div>
    </div>
  );
}
