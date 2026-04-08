/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mic, MicOff, Power, Globe, Sparkles } from "lucide-react";
import { LiveSession, SessionState } from "../lib/live-session";

export default function VoiceAssistant() {
  const [state, setState] = useState<SessionState>("disconnected");
  const [isInterrupted, setIsInterrupted] = useState(false);
  const sessionRef = useRef<LiveSession | null>(null);

  const toggleConnection = async () => {
    if (state === "disconnected") {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        alert("GEMINI_API_KEY is missing!");
        return;
      }

      sessionRef.current = new LiveSession(
        apiKey,
        (newState) => setState(newState),
        () => {
          setIsInterrupted(true);
          setTimeout(() => setIsInterrupted(false), 1000);
        }
      );
      await sessionRef.current.connect();
    } else {
      sessionRef.current?.disconnect();
    }
  };

  useEffect(() => {
    return () => {
      sessionRef.current?.disconnect();
    };
  }, []);

  const getStatusColor = () => {
    switch (state) {
      case "connecting": return "text-yellow-400 shadow-yellow-500/50";
      case "listening": return "text-cyan-400 shadow-cyan-500/50";
      case "speaking": return "text-pink-500 shadow-pink-500/50";
      default: return "text-gray-500 shadow-transparent";
    }
  };

  const getStatusText = () => {
    switch (state) {
      case "connecting": return "Connecting...";
      case "listening": return "I'm listening, babe...";
      case "speaking": return "Hold on, I'm talking!";
      default: return "Tap to wake me up";
    }
  };

  return (
    <div className="fixed inset-0 bg-[#050505] text-white flex flex-col items-center justify-center overflow-hidden font-sans">
      {/* Background Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full blur-[120px] transition-colors duration-1000 opacity-20 ${
          state === "speaking" ? "bg-pink-500" : state === "listening" ? "bg-cyan-500" : "bg-purple-500"
        }`} />
      </div>

      {/* Header */}
      <div className="absolute top-8 left-0 right-0 px-8 flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-pink-500" />
          <span className="text-xs font-mono tracking-[0.2em] uppercase opacity-60">Jumma AI v1.0</span>
        </div>
        <div className="flex items-center gap-4">
          <div className={`w-2 h-2 rounded-full ${state !== "disconnected" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
          <span className="text-[10px] font-mono uppercase opacity-40">{state}</span>
        </div>
      </div>

      {/* Main Interaction Area */}
      <div className="relative flex flex-col items-center gap-12 z-10">
        {/* Status Text */}
        <motion.div
          key={getStatusText()}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h2 className={`text-xl font-medium tracking-tight transition-colors duration-500 ${getStatusColor()}`}>
            {getStatusText()}
          </h2>
          <p className="text-xs font-mono mt-2 opacity-30 uppercase tracking-widest">
            {state === "disconnected" ? "Ready for some attitude?" : "Real-time Voice Session"}
          </p>
        </motion.div>

        {/* Central Button */}
        <div className="relative">
          {/* Waveform Rings */}
          <AnimatePresence>
            {state === "speaking" && (
              <>
                {[1, 2, 3].map((i) => (
                  <motion.div
                    key={`ring-${i}`}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1.5 + i * 0.2, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 2, delay: i * 0.4 }}
                    className="absolute inset-0 border border-pink-500/30 rounded-full"
                  />
                ))}
              </>
            )}
            {state === "listening" && (
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute -inset-4 border border-cyan-500/20 rounded-full"
              />
            )}
          </AnimatePresence>

          {/* Main Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleConnection}
            className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl ${
              state === "disconnected" 
                ? "bg-white/5 border border-white/10 hover:bg-white/10" 
                : state === "speaking"
                ? "bg-pink-500 shadow-pink-500/40"
                : "bg-cyan-500 shadow-cyan-500/40"
            }`}
          >
            {state === "disconnected" ? (
              <Power className="w-10 h-10 text-white/40" />
            ) : state === "speaking" ? (
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
              >
                <Mic className="w-10 h-10 text-white" />
              </motion.div>
            ) : (
              <Mic className="w-10 h-10 text-white" />
            )}
          </motion.button>
        </div>

        {/* Visualizer / Waveform (Mock) */}
        <div className="flex items-end gap-1 h-12">
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                height: state === "speaking" 
                  ? [10, Math.random() * 40 + 10, 10] 
                  : state === "listening" 
                  ? [4, Math.random() * 15 + 4, 4]
                  : 4
              }}
              transition={{
                repeat: Infinity,
                duration: 0.5 + Math.random() * 0.5,
                ease: "easeInOut"
              }}
              className={`w-1 rounded-full transition-colors duration-500 ${
                state === "speaking" ? "bg-pink-500" : state === "listening" ? "bg-cyan-500" : "bg-white/10"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Footer Info */}
      <div className="absolute bottom-12 left-0 right-0 px-12 flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-6 opacity-40">
          <div className="flex flex-col items-center gap-1">
            <Globe className="w-4 h-4" />
            <span className="text-[8px] font-mono uppercase tracking-tighter">Web Access</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Mic className="w-4 h-4" />
            <span className="text-[8px] font-mono uppercase tracking-tighter">16kHz PCM</span>
          </div>
        </div>
        <p className="text-[10px] font-mono opacity-20 uppercase tracking-[0.3em]">
          No text chat. Just vibes.
        </p>
      </div>

      {/* Interruption Overlay */}
      <AnimatePresence>
        {isInterrupted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-pink-500/10 pointer-events-none z-50 flex items-center justify-center"
          >
            <span className="text-pink-500 font-mono text-sm uppercase tracking-widest">Interrupted</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
