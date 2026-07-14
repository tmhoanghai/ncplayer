import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';
import { Song, RepeatMode } from './types';
import SearchBar from './components/SearchBar';
import SearchResultItem from './components/SearchResultItem';
import MusicPlayer from './components/MusicPlayer';
import Playlist from './components/Playlist';
import MusicVisualizer from './components/MusicVisualizer';
import { cleanTitle } from './lib/utils';
import { Music, Sun, Moon, SearchX } from 'lucide-react';

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
    YT: any;
  }
}

export default function App() {
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [isMidnight, setIsMidnight] = useState(() => {
    return localStorage.getItem('tm_midnight') === 'true';
  });
  const [playlist, setPlaylist] = useState<Song[]>(() => {
    const saved = localStorage.getItem('tm_playlist');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [isShuffle, setIsShuffle] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSearchQuery, setLastSearchQuery] = useState('');
  const [volume, setVolume] = useState(100);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const playerRef = useRef<any>(null);
  const fadeInterval = useRef<any>(null);
  const progressInterval = useRef<any>(null);
  const songEndHandlerRef = useRef<() => void>(() => {});

  // Progress polling
  useEffect(() => {
    if (isPlaying) {
      progressInterval.current = setInterval(() => {
        if (playerRef.current && playerRef.current.getCurrentTime) {
          setCurrentTime(playerRef.current.getCurrentTime());
          const dur = playerRef.current.getDuration();
          if (dur > 0) setDuration(dur);
        }
      }, 500);
    } else {
      clearInterval(progressInterval.current);
    }
    return () => clearInterval(progressInterval.current);
  }, [isPlaying]);

  // Load YouTube API
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        initPlayer();
      };
    } else {
      initPlayer();
    }

    return () => {
      clearInterval(fadeInterval.current);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('tm_playlist', JSON.stringify(playlist));
  }, [playlist]);

  useEffect(() => {
    localStorage.setItem('tm_midnight', isMidnight.toString());
  }, [isMidnight]);

  const initPlayer = () => {
    playerRef.current = new window.YT.Player('youtube-player', {
      height: '0',
      width: '0',
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        showinfo: 0,
        iv_load_policy: 3,
        cc_load_policy: 0,
        modestbranding: 1,
      },
      events: {
        onStateChange: (event: any) => {
          if (event.data === window.YT.PlayerState.ENDED) {
            songEndHandlerRef.current();
          }
        },
      },
    });
  };

  const fadeAudio = (direction: 'in' | 'out', onComplete?: () => void) => {
    clearInterval(fadeInterval.current);
    let volume = direction === 'in' ? 0 : 100;
    playerRef.current?.setVolume(volume);
    
    fadeInterval.current = setInterval(() => {
      if (direction === 'in') {
        volume += 10;
        if (volume >= 100) {
          playerRef.current?.setVolume(100);
          clearInterval(fadeInterval.current);
          onComplete?.();
        } else {
          playerRef.current?.setVolume(volume);
        }
      } else {
        volume -= 10;
        if (volume <= 0) {
          playerRef.current?.setVolume(0);
          clearInterval(fadeInterval.current);
          onComplete?.();
        } else {
          playerRef.current?.setVolume(volume);
        }
      }
    }, 50);
  };

  const playSong = useCallback((song: Song) => {
    if (currentSong?.id === song.id && playerRef.current) {
      if (isPlaying) {
        playerRef.current.pauseVideo();
        setIsPlaying(false);
      } else {
        playerRef.current.playVideo();
        setIsPlaying(true);
      }
      return;
    }

    setCurrentSong(song);
    setIsPlaying(true);

    if (playerRef.current) {
      playerRef.current.loadVideoById(song.id);
      fadeAudio('in');
    }
  }, [currentSong, isPlaying]);

  const playNext = useCallback(() => {
    if (playlist.length === 0) return;
    
    let nextIndex = 0;
    const currentIndex = playlist.findIndex(s => s.id === currentSong?.id);

    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * playlist.length);
    } else {
      nextIndex = (currentIndex + 1) % playlist.length;
      if (nextIndex === 0 && repeatMode === 'none') {
        setIsPlaying(false);
        return;
      }
    }
    
    playSong(playlist[nextIndex]);
  }, [playlist, currentSong, isShuffle, repeatMode, playSong]);

  const playPrev = useCallback(() => {
    if (playlist.length === 0) return;
    
    const currentIndex = playlist.findIndex(s => s.id === currentSong?.id);
    let prevIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    
    playSong(playlist[prevIndex]);
  }, [playlist, currentSong, playSong]);

  const handleSongEnd = useCallback(() => {
    if (repeatMode === 'one') {
      playerRef.current?.seekTo(0);
      playerRef.current?.playVideo();
    } else {
      playNext();
    }
  }, [repeatMode, playNext]);

  useEffect(() => {
    songEndHandlerRef.current = handleSongEnd;
  }, [handleSongEnd]);

  const handleSeek = (time: number) => {
    if (playerRef.current) {
      playerRef.current.seekTo(time);
      setCurrentTime(time);
    }
  };

  const handleSearch = async (query: string) => {
    setLoading(true);
    setHasSearched(true);
    setError(null);
    setLastSearchQuery(query);
    setSearchResults([]); 
    try {
      const res = await axios.get(`/api/search?q=${encodeURIComponent(query)}`);
      setSearchResults(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      console.error('Search failed:', err);
      const status = err.response?.status;
      const serverData = err.response?.data;
      
      let errorMsg = `Lỗi ${status || 'kết nối'}`;
      if (serverData?.error) errorMsg = serverData.error;
      if (serverData?.details) errorMsg += `: ${serverData.details}`;
      else if (err.message && !serverData) errorMsg += `: ${err.message}`;
      if (serverData?.suggestion) errorMsg += `. Gợi ý: ${serverData.suggestion}`;

      setError(errorMsg);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const addToPlaylist = (song: Song) => {
    if (!playlist.find(s => s.id === song.id)) {
      setPlaylist(prev => [...prev, song]);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (currentSong) {
          if (isPlaying) {
            playerRef.current?.pauseVideo();
            setIsPlaying(false);
          } else {
            playerRef.current?.playVideo();
            setIsPlaying(true);
          }
        }
      } else if (e.code === 'ArrowRight') {
        if (currentSong) playNext();
      } else if (e.code === 'ArrowLeft') {
        if (currentSong) playPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSong, isPlaying, playNext, playPrev]);

  return (
    <div className={`min-h-screen ${isMidnight ? 'bg-black' : 'bg-[#050505]'} text-zinc-100 flex items-center justify-center font-sans selection:bg-green-500/30 selection:text-green-500 transition-colors duration-500`}>
      <div id="youtube-player" className="hidden"></div>

      <div className="w-[400px] h-[550px] relative flex flex-col overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-zinc-800/50 rounded-2xl bg-[#0a0a0a]">
        <div className={`flex-1 ${isMidnight ? 'bg-black' : 'bg-[#0a0a0a]'} flex flex-col transition-all duration-500 overflow-hidden`}>
          
          <header className={`h-14 border-b ${isMidnight ? 'border-zinc-900' : 'border-zinc-800'} flex items-center px-4 justify-between flex-shrink-0 transition-colors`}>
            <div className="flex items-center gap-2">
               <div className="flex items-center">
                 <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden">
                    <img src="/assets/NC.jpg" alt="nc" className="w-full h-full object-cover" onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      if ((e.target as HTMLImageElement).parentElement) {
                        (e.target as HTMLImageElement).parentElement!.innerHTML = '<span class="text-green-500 font-bold text-sm">nc</span>';
                      }
                    }} />
                 </div>
               </div>
            </div>
            
            <div className="flex-1 mx-3">
              <SearchBar onSearch={handleSearch} />
            </div>

            <button 
              onClick={() => setIsMidnight(!isMidnight)}
              className={`p-1.5 rounded-full transition-colors ${isMidnight ? 'text-green-500 bg-green-500/10' : 'text-zinc-500 hover:text-zinc-300 bg-zinc-900'}`}
            >
              {isMidnight ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </header>

          <div className="flex-1 flex overflow-hidden relative">
            <main className="flex-1 flex flex-col overflow-y-auto custom-scrollbar bg-[#050505]/30">
              <div className="p-4 h-full">
                <AnimatePresence mode="wait">
                  {loading ? (
                    <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col items-center justify-center py-20">
                      <div className="w-10 h-10 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin" />
                    </motion.div>
                  ) : error ? (
                    <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center text-center py-20 space-y-4">
                      <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">
                        <SearchX className="w-6 h-6 text-red-500" />
                      </div>
                      <div className="space-y-1 px-4">
                        <h2 className="text-sm font-bold">Lỗi kết nối</h2>
                        <p className="text-zinc-500 text-[11px] leading-tight line-clamp-3">{error}</p>
                        <button onClick={() => handleSearch(lastSearchQuery)} className="mt-2 text-green-500 text-xs hover:underline">Thử lại</button>
                      </div>
                    </motion.div>
                  ) : searchResults.length > 0 ? (
                    <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-1 gap-2">
                      {searchResults.map((song: Song) => (
                        <SearchResultItem key={song.id} song={song} onPlay={playSong} onAdd={addToPlaylist} />
                      ))}
                    </motion.div>
                  ) : hasSearched ? (
                    <motion.div key="no-results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center text-center py-20">
                      <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center mx-auto mb-4">
                        <SearchX className="w-6 h-6 text-zinc-600" />
                      </div>
                      <h2 className="text-sm font-bold text-zinc-200">Không tìm thấy</h2>
                      <button onClick={() => setHasSearched(false)} className="mt-2 text-green-500 text-xs hover:underline">Quay lại</button>
                    </motion.div>
                  ) : currentSong ? (
                    <motion.div key="player-view" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-4 text-center">
                      <div className="relative mb-6">
                        {isPlaying && (
                          <motion.div
                            animate={{ opacity: [0.1, 0.2, 0.1], scale: [1, 1.1, 1] }}
                            transition={{ duration: 8, repeat: Infinity }}
                            className="absolute -inset-8 blur-[40px] rounded-full z-0 bg-green-500/20 pointer-events-none"
                          />
                        )}
                        <motion.div animate={{ borderRadius: isPlaying ? "20px" : "8px" }} className="relative w-48 h-48 bg-zinc-900 border border-zinc-800/50 flex items-center justify-center overflow-hidden z-10">
                          <img src={currentSong.thumbnail} alt="" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/20" />
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 scale-75">
                            <MusicVisualizer isPlaying={isPlaying} />
                          </div>
                        </motion.div>
                      </div>
                      <h2 className="text-lg font-bold mb-1 px-4 line-clamp-1">{cleanTitle(currentSong.title)}</h2>
                      <p className="text-zinc-500 text-xs">{currentSong.channelTitle}</p>
                    </motion.div>
                  ) : (
                    <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-[250px] flex flex-col items-center justify-center text-center space-y-4">
                      <div className="w-14 h-14 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
                        <Music className="w-6 h-6 text-zinc-700" />
                      </div>
                      <div className="space-y-1">
                        <h2 className="text-sm font-bold text-zinc-200">Tìm kiếm bài hát</h2>
                        <p className="text-zinc-500 text-[11px]">Nhập từ khóa phía trên</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </main>

            <Playlist
              isOpen={isPlaylistOpen}
              onClose={() => setIsPlaylistOpen(false)}
              songs={playlist}
              currentSong={currentSong}
              onReorder={setPlaylist}
              onSelect={playSong}
              onRemove={(id) => setPlaylist(prev => prev.filter(s => s.id !== id))}
            />
          </div>

          <MusicPlayer
            currentSong={currentSong}
            isPlaying={isPlaying}
            repeatMode={repeatMode}
            isShuffle={isShuffle}
            playerRef={playerRef}
            isMidnight={isMidnight}
            volume={volume}
            onVolume={(v) => {
              playerRef.current?.setVolume(v);
              setVolume(v);
            }}
            onPlayPause={() => {
              if (isPlaying) {
                playerRef.current?.pauseVideo();
                setIsPlaying(false);
              } else {
                playerRef.current?.playVideo();
                setIsPlaying(true);
              }
            }}
            onNext={playNext}
            onPrev={playPrev}
            onToggleRepeat={() => {
              const modes: RepeatMode[] = ['none', 'all', 'one'];
              setRepeatMode(prev => modes[(modes.indexOf(prev) + 1) % modes.length]);
            }}
            onToggleShuffle={() => setIsShuffle(!isShuffle)}
            onTogglePlaylist={() => setIsPlaylistOpen(!isPlaylistOpen)}
            onAdd={addToPlaylist}
            onSeek={handleSeek}
            currentTime={currentTime}
            duration={duration}
          />
        </div>
      </div>
    </div>
  );
}
