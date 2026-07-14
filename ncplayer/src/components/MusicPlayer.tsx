import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, Volume2, VolumeX, ListMusic, Gauge, Plus, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Song, RepeatMode } from '../types';
import { cleanTitle } from '../lib/utils';

interface MusicPlayerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleRepeat: () => void;
  onToggleShuffle: () => void;
  onTogglePlaylist: () => void;
  onAdd?: (song: Song) => void;
  onVolume: (volume: number) => void;
  volume: number;
  playerRef: React.MutableRefObject<any>;
  isMidnight?: boolean;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
}

export default function MusicPlayer({
  currentSong,
  isPlaying,
  repeatMode,
  isShuffle,
  onPlayPause,
  onNext,
  onPrev,
  onToggleRepeat,
  onToggleShuffle,
  onTogglePlaylist,
  onAdd,
  onVolume,
  volume,
  playerRef,
  isMidnight,
  currentTime,
  duration,
  onSeek
}: MusicPlayerProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2];

  useEffect(() => {
    if (playerRef.current) {
      if (typeof playerRef.current.setVolume === 'function') {
        playerRef.current.setVolume(volume);
      }
      if (typeof playerRef.current.setPlaybackRate === 'function') {
        playerRef.current.setPlaybackRate(playbackRate);
      }
      if (typeof playerRef.current.mute === 'function') {
        if (isMuted) playerRef.current.mute();
        else playerRef.current.unMute();
      }
    }
  }, [playerRef.current, volume, playbackRate, isMuted]);

  const toggleMute = () => {
    if (playerRef.current) {
      if (isMuted) {
        playerRef.current.unMute();
        setIsMuted(false);
      } else {
        playerRef.current.mute();
        setIsMuted(true);
      }
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    onVolume(val);
    if (val > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (playerRef.current && playerRef.current.setPlaybackRate) {
      playerRef.current.setPlaybackRate(rate);
    }
    setShowSpeedMenu(false);
  };

  const handleAdd = () => {
    if (onAdd) {
      onAdd(currentSong);
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (!isNaN(time)) {
      onSeek(time);
    }
  };

  if (!currentSong) return null;

  return (
    <motion.div
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      className={`h-[130px] ${isMidnight ? 'bg-black border-zinc-900' : 'bg-[#0a0a0a] border-zinc-800'} border-t z-50 flex-shrink-0 transition-colors duration-500 relative overflow-hidden`}
    >
      <div className="flex flex-col h-full justify-between px-4 pt-3 pb-5">
        {/* Top Control Row: Info & Main Controls */}
        <div className="flex items-center justify-between gap-3 relative">
          <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
            <div className="w-10 h-10 rounded-lg bg-zinc-900 overflow-hidden border border-zinc-800 flex-shrink-0 z-10 shadow-lg shadow-black/40">
              <img src={currentSong.thumbnail} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0 flex-1 relative overflow-hidden flex flex-col justify-center">
              <div className="h-5 overflow-hidden relative flex items-center">
                <motion.div 
                  key={currentSong.id}
                  initial={{ x: 0 }}
                  animate={{ x: "-100%" }}
                  transition={{ 
                    duration: 15, 
                    repeat: Infinity, 
                    ease: "linear"
                  }}
                  className="flex whitespace-nowrap"
                >
                  <h3 className="text-zinc-100 font-semibold text-[13px] leading-tight pr-12">
                    {cleanTitle(currentSong.title)}
                  </h3>
                  <h3 className="text-zinc-100 font-semibold text-[13px] leading-tight pr-12">
                    {cleanTitle(currentSong.title)}
                  </h3>
                </motion.div>
              </div>
              
              <div className="flex items-center justify-between mt-0.5">
                <p className="text-zinc-500 text-[9px] truncate uppercase tracking-[0.15em] font-black opacity-40">
                  {currentSong.channelTitle}
                </p>
                <div className="flex items-center gap-1.5 text-zinc-500 font-mono">
                  <span className="text-[9px] tabular-nums tracking-tighter">
                    {formatTime(currentTime)}
                  </span>
                  <span className="text-[9px] opacity-20">/</span>
                  <span className="text-[9px] tabular-nums tracking-tighter">
                    {formatTime(duration)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 z-10">
            <button
              onClick={onPlayPause}
              className="w-10 h-10 rounded-full bg-green-500 text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg shadow-green-500/20"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 z-10">
             <button 
               onClick={onTogglePlaylist} 
               className="text-zinc-500 hover:text-green-500 p-2"
             >
               <ListMusic className="w-4 h-4" />
             </button>
          </div>
        </div>

        {/* Bottom Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-zinc-900 group/progress cursor-pointer">
          <motion.div 
            className="absolute inset-y-0 left-0 bg-green-500 z-10" 
            style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
          />
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime || 0}
            onChange={handleSeekChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-30"
          />
        </div>

        {/* Bottom Utility Row: Volume & More */}
        <div className="flex items-center justify-between px-2 py-1 bg-white/5 rounded-lg">
          <div className="flex items-center gap-2 flex-1 max-w-[120px]">
            <button onClick={toggleMute} className="text-zinc-500 hover:text-zinc-300">
              {isMuted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <div className="flex-1 h-1 bg-zinc-900 rounded-full relative overflow-hidden group/vol">
              <div 
                className="absolute inset-y-0 left-0 bg-zinc-600 group-hover/vol:bg-green-500 transition-colors" 
                style={{ width: `${volume}%` }}
              />
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={handleVolumeChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
             <div className="relative">
                <button 
                  onClick={() => setShowSpeedMenu(!showSpeedMenu)} 
                  className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300"
                >
                   <Gauge className="w-3.5 h-3.5" />
                   <span className="text-[10px] font-bold">{playbackRate}x</span>
                </button>
                <AnimatePresence>
                   {showSpeedMenu && (
                     <motion.div
                       initial={{ opacity: 0, y: 5 }}
                       animate={{ opacity: 1, y: 0 }}
                       exit={{ opacity: 0, y: 5 }}
                       className="absolute bottom-full right-0 mb-1 bg-zinc-950 border border-zinc-800 rounded p-1 z-50 min-w-[60px] shadow-2xl"
                     >
                       {playbackRates.map(r => (
                         <button
                           key={r}
                           onClick={() => handleRateChange(r)}
                           className={`w-full text-left px-2 py-1 text-[10px] font-bold rounded ${playbackRate === r ? 'text-green-500 bg-green-500/10' : 'text-zinc-400 hover:bg-zinc-900'}`}
                         >
                           {r}x
                         </button>
                       ))}
                     </motion.div>
                   )}
                </AnimatePresence>
             </div>

             <button 
               onClick={onToggleRepeat} 
               className={`transition-colors relative p-1 ${repeatMode !== 'none' ? 'text-green-500' : 'text-zinc-600'}`}
             >
               <Repeat className="w-3.5 h-3.5" />
               {repeatMode === 'one' && <span className="absolute -top-1 -right-1 text-[8px] font-bold">1</span>}
             </button>

             <button 
               onClick={onToggleShuffle} 
               className={`transition-colors p-1 ${isShuffle ? 'text-green-500' : 'text-zinc-600'}`}
             >
               <Shuffle className="w-3.5 h-3.5" />
             </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
