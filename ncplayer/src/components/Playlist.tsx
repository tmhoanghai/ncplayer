import React from 'react';
import { Reorder, motion, AnimatePresence } from 'motion/react';
import { Song } from '../types';
import { GripVertical, Play, Trash2, X } from 'lucide-react';
import { cleanTitle } from '../lib/utils';

interface PlaylistProps {
  songs: Song[];
  currentSong: Song | null;
  onReorder: (newSongs: Song[]) => void;
  onSelect: (song: Song) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
  isOpen: boolean;
}

export default function Playlist({
  songs,
  currentSong,
  onReorder,
  onSelect,
  onRemove,
  onClose,
  isOpen
}: PlaylistProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Mobile Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
          
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="h-full w-full max-w-[350px] lg:max-w-none bg-zinc-950 flex flex-col overflow-hidden fixed lg:relative inset-y-0 right-0 z-50 lg:z-0 border-l border-zinc-900 shadow-2xl lg:shadow-none"
          >
          <div className="p-5 border-b border-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="text-sm font-black text-zinc-100 uppercase tracking-widest">Thư viện của bạn</h2>
              {songs.length > 0 && (
                <button 
                  onClick={() => onReorder([])} 
                  className="text-[9px] font-black text-red-500/50 hover:text-red-500 uppercase tracking-widest transition-colors"
                >
                  Xóa tất cả
                </button>
              )}
            </div>
            <button onClick={onClose} className="p-1.5 hover:bg-zinc-900 rounded text-zinc-500 transition-colors lg:hidden">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {songs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                <p className="text-zinc-600 mb-2 text-[10px] uppercase tracking-widest font-black opacity-30">Danh sách trống</p>
                <p className="text-zinc-700 text-[10px] font-medium opacity-50">Tìm kiếm và thêm nhạc để bắt đầu</p>
              </div>
            ) : (
              <Reorder.Group axis="y" values={songs} onReorder={onReorder} className="p-2 space-y-0.5">
                {songs.map((song) => (
                  <Reorder.Item
                    key={song.id}
                    value={song}
                    className={`group flex items-center gap-3 p-2 rounded transition-all cursor-grab active:cursor-grabbing border-l-2 ${
                      currentSong?.id === song.id
                        ? 'bg-zinc-900 border-green-500'
                        : 'bg-transparent border-transparent hover:bg-zinc-900/30'
                    }`}
                  >
                    <div className="flex-shrink-0 opacity-20 group-hover:opacity-50 transition-opacity">
                       <GripVertical className="w-3 h-3 text-zinc-500" />
                    </div>

                    <div className="flex-shrink-0 w-10 h-10 rounded bg-zinc-900 overflow-hidden border border-zinc-800 relative group/thumb">
                      <img src={song.thumbnail} alt="" className="w-full h-full object-cover group-hover/thumb:scale-110 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity">
                        <Play className="w-3 h-3 text-white fill-current" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className={`text-[12px] font-bold truncate transition-colors ${
                        currentSong?.id === song.id ? 'text-green-500' : 'text-zinc-300 group-hover:text-white'
                      }`}>
                        {cleanTitle(song.title)}
                      </h4>
                      <p className="text-[10px] text-zinc-500 truncate font-black uppercase tracking-wider opacity-60">{song.channelTitle}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(song);
                        }}
                        className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest transition-all ${
                          currentSong?.id === song.id 
                            ? 'bg-green-500 text-black shadow-[0_0_10px_rgba(34,197,94,0.4)]' 
                            : 'text-zinc-600 hover:text-zinc-200 hover:bg-zinc-800'
                        }`}
                      >
                        {currentSong?.id === song.id ? 'ĐANG PHÁT' : 'PHÁT'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemove(song.id);
                        }}
                        className={`p-1 text-zinc-800 hover:text-red-500 hover:bg-red-500/10 rounded transition-all`}
                        title="Xóa khỏi danh sách"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </Reorder.Item>
                ))}
              </Reorder.Group>
            )}
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
);
}
