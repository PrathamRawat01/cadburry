"use client";

import { Canvas } from "@react-three/fiber";
import ShaderOrb from "@/components/aiface/ShaderOrb";
import WatchFace from "@/components/aiface/WatchFace";
import { MousePointer2, RefreshCw, Watch } from "lucide-react";
import { useState } from "react";

export default function AIFacePage() {
    const [mode, setMode] = useState(0); // 0 = Liquid Default, 1 = Ring, 2 = Glow, 3 = Glitch, 4 = Star
    const [isWatchMode, setIsWatchMode] = useState(false);

    // Helper for active button styling
    const btnClass = (idx: number) =>
        `w-10 h-10 rounded-full bg-black border ${mode === idx
            ? 'border-white scale-110 shadow-[0_0_15px_rgba(255,255,255,0.3)]'
            : 'border-white/20 hover:scale-110 hover:border-white/50'
        } flex items-center justify-center overflow-hidden transition-all duration-300 cursor-pointer relative group`;

    return (
        <div className="min-h-screen w-full bg-black flex items-center justify-center relative overflow-hidden font-sans">

            {/* Top Header/Breadcrumb Bar */}
            <div className="absolute top-0 left-0 w-full p-4 flex items-center justify-between text-zinc-500 z-20 text-sm">
                <div className="flex items-center gap-2">
                    <span>Homy Make</span>
                    <span>/</span>
                    <span className="text-zinc-300">Shader Reminder</span>
                </div>
                <button className="bg-zinc-800 text-white px-4 py-1.5 rounded-md text-sm hover:bg-zinc-700 transition">
                    Remix
                </button>
            </div>

            {/* Dynamic Background / Orb Canvas */}
            <div
                className="fixed z-0 pointer-events-none transition-all duration-[1500ms] ease-[cubic-bezier(0.4,0,0.2,1)]"
                style={
                    isWatchMode
                        ? { top: 0, left: 0, width: '100vw', height: '100vh', transform: 'none', filter: 'blur(40px)', opacity: 0.6 }
                        : { top: '50%', left: '50%', width: '600px', height: '600px', transform: 'translate(-50%, -50%)', filter: 'blur(0px)', opacity: 1 }
                }
            >
                <Canvas orthographic camera={{ position: [0, 0, 1], zoom: 300 }}>
                    <ShaderOrb mode={mode} isWatchMode={isWatchMode} />
                </Canvas>
            </div>

            {/* Main Container - The UI Elements surrounding the orb */}
            <div className="w-full max-w-[1200px] aspect-video max-h-[85vh] relative rounded-xl overflow-hidden bg-transparent z-10 flex items-center justify-center">

                {/* The Watch component container */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className={`transition-all duration-[1500ms] ease-out flex items-center justify-center ${isWatchMode
                            ? 'opacity-100 scale-100 translate-y-0 filter-none pointer-events-auto'
                            : 'opacity-0 scale-50 translate-y-12 blur-md pointer-events-none'
                        }`}>
                        <WatchFace />
                    </div>
                </div>

                {/* Right Sidebar Presets */}
                <div className="absolute right-6 top-1/2 -translate-y-1/2 flex flex-col gap-4 z-20 pointer-events-auto">
                    {/* 1: Ring */}
                    <button onClick={() => setMode(1)} className={btnClass(1)}>
                        <div className="w-6 h-6 rounded-full border border-white/80" />
                    </button>
                    {/* 2: Glow */}
                    <button onClick={() => setMode(2)} className={btnClass(2)} style={mode === 2 ? { boxShadow: '0 0 10px rgba(99,102,241,0.5)' } : {}}>
                        <div className="w-6 h-6 rounded-full bg-indigo-500/30 blur-[2px] absolute" />
                        <div className="w-5 h-5 rounded-full border-r-2 border-b-2 border-indigo-200 rotate-45" />
                    </button>
                    {/* 3: Glitch */}
                    <button onClick={() => setMode(3)} className={btnClass(3)}>
                        <div className="flex flex-col gap-[2px]">
                            <div className="w-5 h-[1px] bg-orange-500 translate-x-1" />
                            <div className="w-6 h-[1px] bg-cyan-400 -translate-x-0.5" />
                            <div className="w-4 h-[1px] bg-white translate-x-0.5" />
                            <div className="w-5 h-[1px] bg-orange-400" />
                        </div>
                    </button>
                    {/* 4: Star Field */}
                    <button onClick={() => setMode(4)} className={btnClass(4)}>
                        <div className="w-full h-full relative opacity-50">
                            <div className="absolute top-2 left-3 w-[2px] h-[2px] rounded-full bg-white" />
                            <div className="absolute top-6 left-2 w-[1.5px] h-[1.5px] rounded-full bg-zinc-300" />
                            <div className="absolute top-4 left-6 w-[2px] h-[2px] rounded-full bg-white" />
                            <div className="absolute top-7 left-5 w-[1px] h-[1px] rounded-full bg-zinc-400" />
                        </div>
                    </button>
                    {/* 0: Liquid Metal Swirl */}
                    <button onClick={() => setMode(0)} className={btnClass(0)}>
                        <div className="w-5 h-5 rounded-full border border-zinc-500 border-t-zinc-200 border-r-zinc-200 rotate-[45deg]" />
                        <div className="absolute w-3 h-3 rounded-full border border-zinc-600 border-b-zinc-300 -rotate-12" />
                    </button>
                </div>

                {/* Bottom Left UI Elements & Watch Toggle */}
                <div className="absolute bottom-6 left-6 flex items-center gap-6 z-20 pointer-events-auto">
                    <div className="flex items-center gap-4 text-zinc-400">
                        <button className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition cursor-pointer">
                            <RefreshCw size={14} />
                        </button>
                        <div className="flex items-center gap-2">
                            <MousePointer2 size={16} />
                            <span className="text-xs tracking-wider uppercase font-medium">Scroll to scale</span>
                        </div>
                    </div>

                    <div className="w-px h-6 bg-white/20" /> {/* Divider */}

                    <button
                        onClick={() => setIsWatchMode(!isWatchMode)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-500 ${isWatchMode
                                ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.4)]'
                                : 'bg-black/50 text-white border-white/20 hover:border-white/50 hover:bg-white/5'
                            }`}
                    >
                        <Watch size={16} className={isWatchMode ? "text-rose-500" : "text-white"} />
                        <span className="text-xs tracking-wider uppercase font-medium">
                            {isWatchMode ? 'Hide Watch' : 'Watch Mode'}
                        </span>
                    </button>
                </div>

            </div>

        </div>
    );
}
