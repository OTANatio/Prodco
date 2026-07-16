"use client";

import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, 
  Sparkles, 
  Video, 
  Layers, 
  Volume2, 
  Share2, 
  Loader2, 
  Download, 
  ChevronRight, 
  Check, 
  ArrowRight,
  Monitor,
  Smartphone,
  Square,
  RefreshCw,
  FileText
} from 'lucide-react';
import { useProjectStore, Project, CreativeDirection } from '../store/useProjectStore';

export default function Dashboard() {
  const { 
    projects, 
    currentProject, 
    loading, 
    error, 
    fetchProjects, 
    createProject, 
    applyDirection, 
    exportProject 
  } = useProjectStore();

  // Local UI States
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedDirection, setSelectedDirection] = useState<string | null>(null);
  const [removePauses, setRemovePauses] = useState(true);
  const [trimSilence, setTrimSilence] = useState(true);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(['16:9']);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Poll database status during jobs
  useEffect(() => {
    fetchProjects();
    const interval = setInterval(() => {
      if (currentProject && ['ANALYZING', 'COLORING', 'EDITING', 'EXPORTING'].includes(currentProject.status)) {
        useProjectStore.getState().fetchProject(currentProject.id);
      }
      fetchProjects();
    }, 4000);
    return () => clearInterval(interval);
  }, [currentProject?.id]);

  // Handle Drag & Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('video/')) {
        setSelectedFile(file);
        if (!name) setName(file.name.split('.')[0]);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!name) setName(file.name.split('.')[0]);
    }
  };

  // Submit Prompt & Upload Video
  const handleStartPipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !name || !prompt) return;
    try {
      await createProject(name, prompt, selectedFile);
      // Clear forms
      setName('');
      setPrompt('');
      setSelectedFile(null);
      setSelectedDirection(null);
    } catch (err) {
      console.error('Failed to create project:', err);
    }
  };

  // Trigger color & edit grading
  const handleApplyDirection = async (directionId: string) => {
    if (!currentProject) return;
    setSelectedDirection(directionId);
    await applyDirection(currentProject.id, directionId, { removePauses, trimSilence });
  };

  // Trigger export
  const handleExport = async () => {
    if (!currentProject) return;
    await exportProject(currentProject.id, selectedFormats);
  };

  // Handle slider movement for Before/After preview
  const handleSliderMove = (clientX: number) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingSlider) return;
    handleSliderMove(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingSlider) return;
    handleSliderMove(e.touches[0].clientX);
  };

  useEffect(() => {
    const handleMouseUp = () => setIsDraggingSlider(false);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, []);

  const toggleFormat = (format: string) => {
    if (selectedFormats.includes(format)) {
      if (selectedFormats.length > 1) {
        setSelectedFormats(selectedFormats.filter(f => f !== format));
      }
    } else {
      setSelectedFormats([...selectedFormats, format]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white pb-12">
      {/* Sleek Glassmorphism Header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/10">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            <span className="font-bold text-xl bg-gradient-to-r from-amber-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
              GradeFlow AI
            </span>
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full border border-slate-700">
              v1.1
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-xs text-slate-400 flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-ping"></span>
              Local Server Active
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Input & Upload (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-amber-500 via-pink-500 to-indigo-500"></div>
            
            <h2 className="text-lg font-semibold flex items-center text-slate-100 mb-4">
              <Video className="w-5 h-5 text-amber-400 mr-2" />
              New Video Pipeline
            </h2>

            <form onSubmit={handleStartPipeline} className="space-y-4">
              {/* Drag & Drop Area */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-6 transition-all duration-300 text-center flex flex-col items-center justify-center cursor-pointer relative overflow-hidden ${
                  dragOver 
                    ? 'border-indigo-500 bg-indigo-500/5' 
                    : selectedFile 
                      ? 'border-emerald-500/50 bg-emerald-500/5' 
                      : 'border-slate-800 hover:border-slate-700 bg-slate-950/40'
                }`}
              >
                <input
                  type="file"
                  id="video-upload"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                
                {selectedFile ? (
                  <>
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-3">
                      <Check className="w-6 h-6 text-emerald-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-200 line-clamp-1">{selectedFile.name}</p>
                    <p className="text-xs text-slate-500 mt-1">{(selectedFile.size / (1024 * 1024)).toFixed(1)} MB</p>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-3 group-hover:bg-slate-700 transition-colors">
                      <Upload className="w-5 h-5 text-slate-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-300">Drag & drop raw video here</p>
                    <p className="text-xs text-slate-500 mt-1">MP4, MOV or MKV (Max 2GB)</p>
                  </>
                )}
              </div>

              {/* Project Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Project Name</label>
                <input
                  type="text"
                  placeholder="Cinematic Vlogger Reel"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              {/* Creative Prompt */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">AI Creative Prompt</label>
                <textarea
                  rows={4}
                  placeholder="Describe your desired color, vibe, and cleanup style. (e.g., 'Make it look like a cinematic travel vlog with warm colors, clear audio, and cut out the long silences')"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                />
              </div>

              {/* Suggestions */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  'Cinematic warm sunset vlog',
                  'Moody cold blue interview',
                  'Teal and orange travel reel'
                ].map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => setPrompt(sug)}
                    className="text-2xs bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 px-2 py-1 rounded-md transition-colors"
                  >
                    {sug}
                  </button>
                ))}
              </div>

              {/* Launch Button */}
              <button
                type="submit"
                disabled={!selectedFile || !name || !prompt || loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-sm text-white py-2.5 rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg shadow-indigo-600/10"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Launching Workers...
                  </>
                ) : (
                  <>
                    Upload & Orchestrate
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Active Projects List */}
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm shadow-xl">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center">
              <FileText className="w-4 h-4 mr-2 text-slate-400" />
              Recent Projects
            </h3>
            {projects.length === 0 ? (
              <p className="text-xs text-slate-600 italic">No projects created yet</p>
            ) : (
              <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                {projects.map((proj) => (
                  <button
                    key={proj.id}
                    onClick={() => useProjectStore.getState().fetchProject(proj.id)}
                    className={`w-full text-left p-3 rounded-xl border flex items-center justify-between transition-all duration-200 ${
                      currentProject?.id === proj.id 
                        ? 'border-indigo-500/50 bg-indigo-500/5' 
                        : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-200 line-clamp-1">{proj.name}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{proj.prompt}</p>
                    </div>
                    <span className={`text-[10px] ml-2 px-2 py-0.5 rounded-full border ${
                      proj.status === 'COMPLETED' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : proj.status === 'FAILED'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse'
                    }`}>
                      {proj.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Video Player & Output controls (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          {currentProject ? (
            <div className="space-y-6">
              
              {/* STATUS BANNER */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl border border-slate-800 bg-slate-900/40 backdrop-blur-sm gap-4">
                <div>
                  <h1 className="text-lg font-bold text-slate-100">{currentProject.name}</h1>
                  <p className="text-xs text-slate-400 mt-0.5">Prompt: <span className="text-slate-300 italic">"{currentProject.prompt}"</span></p>
                </div>
                <div className="flex items-center space-x-3">
                  {currentProject.cameraProfile && (
                    <span className="text-2xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-1 rounded-md">
                      LOG Profile: {currentProject.cameraProfile}
                    </span>
                  )}
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                    currentProject.status === 'COMPLETED'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : currentProject.status === 'FAILED'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse'
                  }`}>
                    {currentProject.status}
                  </span>
                </div>
              </div>

              {/* BEFORE/AFTER COMPARISON SLIDER */}
              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center">
                  <Layers className="w-4 h-4 mr-2 text-indigo-400" />
                  AI Color Grading Preview
                </h3>

                <div 
                  ref={sliderRef}
                  onMouseMove={handleMouseMove}
                  onTouchMove={handleTouchMove}
                  className="relative h-[320px] rounded-xl overflow-hidden cursor-ew-resize select-none border border-slate-800 bg-slate-950"
                >
                  {/* BEFORE PREVIEW (Left Side) */}
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-zinc-900 flex flex-col items-center justify-center p-6">
                    {/* Simulated RAW log footage image */}
                    <div className="w-full h-full opacity-65 flex flex-col items-center justify-center bg-zinc-800/40 rounded-lg border border-zinc-700/30">
                      <span className="text-3xl font-extrabold tracking-widest text-slate-600 select-none">RAW VIDEO</span>
                      <span className="text-xs text-slate-600 mt-2">Flat, Desaturated LOG Profile</span>
                    </div>
                  </div>

                  {/* AFTER PREVIEW (Right Side - clipped) */}
                  <div 
                    className="absolute inset-y-0 right-0 left-0 bg-gradient-to-tr from-amber-950/40 via-purple-900/30 to-indigo-900/40 flex flex-col items-center justify-center p-6 transition-all"
                    style={{ clipPath: `polygon(${sliderPosition}% 0, 100% 0, 100% 100%, ${sliderPosition}% 100%)` }}
                  >
                    {/* Simulated Color Graded footage */}
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-tr from-amber-500/20 via-pink-500/20 to-indigo-600/30 rounded-lg border border-indigo-500/20 backdrop-brightness-110 shadow-inner">
                      <span className="text-3xl font-extrabold tracking-widest bg-gradient-to-r from-amber-400 via-pink-400 to-indigo-300 bg-clip-text text-transparent drop-shadow-md select-none">AI GRADED</span>
                      <span className="text-xs text-indigo-300 mt-2 font-medium">Applied LUT: Warm Cinematic</span>
                    </div>
                  </div>

                  {/* Drag Line Handle */}
                  <div 
                    className="absolute inset-y-0 w-1 bg-white cursor-ew-resize flex items-center justify-center"
                    style={{ left: `${sliderPosition}%` }}
                    onMouseDown={(e) => { e.preventDefault(); setIsDraggingSlider(true); }}
                    onTouchStart={(e) => { e.preventDefault(); setIsDraggingSlider(true); }}
                  >
                    <div className="w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                      <RefreshCw className="w-4 h-4 animate-spin-slow" />
                    </div>
                  </div>

                  {/* Before/After Labels */}
                  <span className="absolute bottom-4 left-4 bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-md text-2xs border border-slate-800 text-slate-400">
                    RAW (Before)
                  </span>
                  <span className="absolute bottom-4 right-4 bg-indigo-950/80 backdrop-blur-md px-3 py-1 rounded-md text-2xs border border-indigo-500/20 text-indigo-300">
                    Graded (After)
                  </span>
                </div>
              </div>

              {/* THREE CREATIVE DIRECTIONS */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center">
                  <Sparkles className="w-4 h-4 mr-2 text-pink-400" />
                  Select Creative Direction
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {currentProject.directions.map((dir) => {
                    const isSelected = selectedDirection === dir.id;
                    return (
                      <div 
                        key={dir.id}
                        onClick={() => handleApplyDirection(dir.id)}
                        className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 flex flex-col justify-between ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-500/5 shadow-lg shadow-indigo-500/5'
                            : 'border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/60'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-200">{dir.title}</span>
                            {isSelected && <span className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center"><Check className="w-2.5 h-2.5 text-white" /></span>}
                          </div>
                          <p className="text-2xs text-slate-400 line-clamp-3 leading-relaxed">{dir.description}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-850 flex items-center justify-between">
                          <span className="text-3xs text-slate-500 italic">Interpretation: {dir.mood.split(',')[0]}</span>
                          {/* Colored Swatches representing LUT palette */}
                          <div className="flex space-x-1">
                            <span className={`w-2.5 h-2.5 rounded-full ${dir.title.includes('Warm') ? 'bg-amber-500' : dir.title.includes('Moody') ? 'bg-cyan-500' : 'bg-green-600'}`}></span>
                            <span className={`w-2.5 h-2.5 rounded-full ${dir.title.includes('Warm') ? 'bg-pink-600' : dir.title.includes('Moody') ? 'bg-orange-500' : 'bg-stone-500'}`}></span>
                            <span className={`w-2.5 h-2.5 rounded-full bg-indigo-700`}></span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* POST-PROCESSING OPTIONS & SMART CLEANUP */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Clean Up Panel */}
                <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center">
                    <Volume2 className="w-4 h-4 mr-2 text-amber-400" />
                    Smart Audio & Cleanup
                  </h3>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex-1 pr-2">
                        <p className="text-xs font-semibold text-slate-200">Remove Awkward Pauses</p>
                        <p className="text-3xs text-slate-500">Auto-detects and trims silences over 1.5 seconds.</p>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={removePauses} 
                        onChange={() => setRemovePauses(!removePauses)}
                        className="w-4 h-4 accent-indigo-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex-1 pr-2">
                        <p className="text-xs font-semibold text-slate-200">Normalise Audio</p>
                        <p className="text-3xs text-slate-500">Filters hiss, hums and matches voice level to -14 LUFS.</p>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={trimSilence} 
                        onChange={() => setTrimSilence(!trimSilence)}
                        className="w-4 h-4 accent-indigo-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Repurpose & Multi-Platform Export */}
                <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center">
                    <Share2 className="w-4 h-4 mr-2 text-indigo-400" />
                    Multi-Platform Export
                  </h3>

                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { value: '16:9', label: 'YouTube', icon: Monitor },
                      { value: '9:16', label: 'Shorts/TikTok', icon: Smartphone },
                      { value: '1:1', label: 'Instagram', icon: Square },
                      { value: '4:5', label: 'LinkedIn', icon: Square }
                    ].map((fmt) => {
                      const isSelected = selectedFormats.includes(fmt.value);
                      const Icon = fmt.icon;
                      return (
                        <div 
                          key={fmt.value}
                          onClick={() => toggleFormat(fmt.value)}
                          className={`p-3 rounded-xl border cursor-pointer text-center transition-all duration-200 flex flex-col items-center justify-center ${
                            isSelected 
                              ? 'border-indigo-500 bg-indigo-500/10' 
                              : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                          <span className="text-[10px] font-semibold text-slate-200 mt-1">{fmt.value}</span>
                          <span className="text-3xs text-slate-500 mt-0.5 line-clamp-1">{fmt.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={handleExport}
                      disabled={loading || currentProject.status === 'EXPORTING'}
                      className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed font-medium text-xs py-2 rounded-lg border border-slate-700 flex items-center justify-center transition-colors"
                    >
                      {currentProject.status === 'EXPORTING' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                          Processing Export...
                        </>
                      ) : (
                        <>
                          Generate & Export Formats
                          <ChevronRight className="w-3.5 h-3.5 ml-1" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

              </div>

              {/* WORKER JOBS DIAGNOSTICS */}
              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center">
                  <Layers className="w-4 h-4 mr-2 text-slate-400" />
                  Worker Pipeline Logs
                </h3>

                <div className="bg-slate-950 rounded-xl p-4 border border-slate-850 h-36 overflow-y-auto font-mono text-[10px] text-slate-450 space-y-2">
                  <div className="text-indigo-400">--- Pipeline Job Sequence Logs ---</div>
                  {currentProject.jobs.length === 0 ? (
                    <div className="text-slate-600 italic">No job activity recorded yet. Upload a video to start.</div>
                  ) : (
                    currentProject.jobs.map((job) => (
                      <div key={job.id} className="flex justify-between border-b border-slate-900/50 pb-1">
                        <div>
                          <span className="text-indigo-400">[{job.step}]</span> {job.status === 'RUNNING' ? 'Executing worker task...' : job.status === 'COMPLETED' ? 'Task finished successfully.' : 'Waiting in queue...'}
                        </div>
                        <span className={job.status === 'COMPLETED' ? 'text-emerald-500' : job.status === 'FAILED' ? 'text-rose-500' : 'text-amber-500 animate-pulse'}>
                          {job.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          ) : (
            /* DEFAULT EMPTY STATE */
            <div className="h-[520px] rounded-2xl border border-slate-800 bg-slate-900/30 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4">
                <Video className="w-8 h-8 text-slate-500" />
              </div>
              <h2 className="text-lg font-bold text-slate-200">No Project Active</h2>
              <p className="text-xs text-slate-550 max-w-sm mt-1">
                Upload a video on the left panel and provide your creative prompt to start the automated AI orchestrator.
              </p>
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
