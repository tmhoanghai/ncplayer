export interface Song {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
}

export type RepeatMode = 'none' | 'one' | 'all';

export interface PlayerState {
  currentSong: Song | null;
  playlist: Song[];
  isPlaying: boolean;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  volume: number;
  currentTime: number;
  duration: number;
}
