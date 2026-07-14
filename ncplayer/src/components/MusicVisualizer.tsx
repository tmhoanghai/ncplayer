import React from 'react';
import { motion } from 'motion/react';

interface MusicVisualizerProps {
  isPlaying: boolean;
}

export default function MusicVisualizer({ isPlaying }: MusicVisualizerProps) {
  const bars = Array.from({ length: 20 });

  return (
    <div className="flex items-end justify-center gap-[2px] h-12">
      {bars.map((_, i) => (
        <motion.div
          key={i}
          className="w-1 bg-green-500 rounded-full"
          animate={isPlaying ? {
            height: [
              Math.random() * 20 + 10,
              Math.random() * 40 + 20,
              Math.random() * 20 + 10
            ]
          } : {
            height: 4
          }}
          transition={{
            duration: 0.5 + Math.random() * 0.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.05
          }}
        />
      ))}
    </div>
  );
}
