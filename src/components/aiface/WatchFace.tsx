import { useEffect, useState } from "react";

export default function WatchFace() {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const interval = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(interval);
    }, []);

    const seconds = time.getSeconds();
    const minutes = time.getMinutes();
    const hours = time.getHours();

    const secDeg = seconds * 6;
    const minDeg = minutes * 6 + seconds * 0.1;
    const hourDeg = (hours % 12) * 30 + minutes * 0.5;

    return (
        <div className="w-[350px] h-[350px] sm:w-[500px] sm:h-[500px] rounded-full border border-white/20 bg-white/5 backdrop-blur-xl shadow-[0_0_60px_rgba(0,0,0,0.4)] flex items-center justify-center relative overflow-hidden ring-1 ring-inset ring-white/10">

            {/* Dial markings */}
            {[...Array(60)].map((_, i) => (
                <div
                    key={i}
                    className="absolute inset-0 flex p-4"
                    style={{ transform: `rotate(${i * 6}deg)` }}
                >
                    <div className={`mx-auto ${i % 5 === 0 ? 'w-[2px] h-6 bg-white/70' : 'w-[1px] h-3 bg-white/30'}`} />
                </div>
            ))}

            {/* Digital Time display with glow */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 text-white text-3xl sm:text-4xl font-mono tracking-widest font-light drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] z-0">
                {time.toLocaleTimeString('en-US', { hour12: false })}
            </div>

            {/* Date display */}
            <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 text-zinc-400 text-sm sm:text-base font-sans uppercase tracking-[0.2em] font-medium z-0">
                {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>

            {/* Analog Hands */}

            {/* Hour hand */}
            <div
                className="absolute w-[4px] sm:w-[6px] h-[100px] sm:h-[130px] bg-white rounded-full origin-bottom shadow-lg z-10 transition-transform duration-1000 ease-linear"
                style={{ bottom: '50%', transform: `rotate(${hourDeg}deg)` }}
            />

            {/* Minute hand */}
            <div
                className="absolute w-[3px] sm:w-[4px] h-[130px] sm:h-[180px] bg-white/80 rounded-full origin-bottom shadow-lg z-10 transition-transform duration-1000 ease-linear"
                style={{ bottom: '50%', transform: `rotate(${minDeg}deg)` }}
            />

            {/* Second hand */}
            <div
                className="absolute w-[2px] h-[150px] sm:h-[210px] bg-orange-500 rounded-full origin-[center_80%] shadow-lg z-20 transition-transform duration-100 ease-linear"
                style={{ bottom: 'calc(50% - 30px)', transform: `rotate(${secDeg}deg)` }}
            />

            {/* Center cap */}
            <div className="absolute w-4 h-4 rounded-full bg-zinc-900 border-[3px] border-orange-500 z-30 shadow-xl" />

        </div>
    );
}
