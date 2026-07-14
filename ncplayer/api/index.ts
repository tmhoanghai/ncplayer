import express from 'express';
import path from 'path';
import axios from 'axios';
import dotenv from 'dotenv';
import yts from 'yt-search';

dotenv.config();

const app = express();
const PORT = 3000;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY?.trim();
const ZENSERP_API_KEY = process.env.ZENSERP_API_KEY?.trim();

app.use(express.json());

// YouTube Search API Proxy
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query is required' });

  // 1. Ưu tiên sử dụng YouTube API chính thức nếu có Key
  const activeKey = process.env.YOUTUBE_API_KEY || YOUTUBE_API_KEY;
  
  if (activeKey && activeKey.length > 10) {
    console.log(`[YouTube API] Key detected (ends with: ...${activeKey.slice(-4)})`);
    try {
      console.log(`[YouTube API] Searching for: ${q}`);
      const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
        params: {
          part: 'snippet',
          maxResults: 20,
          q: q,
          type: 'video',
          key: activeKey,
          videoCategoryId: '10', // Music category
        },
        timeout: 5000,
      });

      if (response.data.items && response.data.items.length > 0) {
        const items = response.data.items.map((item: any) => ({
          id: item.id.videoId,
          title: item.snippet.title,
          thumbnail: item.snippet.thumbnails.high.url,
          channelTitle: item.snippet.channelTitle,
        }));
        console.log(`[YouTube API] Found ${items.length} results`);
        return res.json(items);
      }
    } catch (error: any) {
      const apiError = error.response?.data?.error?.message || error.message;
      const apiStatusCode = error.response?.status;
      const apiReason = error.response?.data?.error?.errors?.[0]?.reason;
      
      console.error(`[YouTube API Error] (${apiStatusCode}):`, apiError);
      
      if (apiStatusCode === 403 || apiStatusCode === 401) {
        let suggestion = 'API Key của bạn có thể bị sai hoặc chưa kích hoạt YouTube Data API v3.';
        if (apiReason === 'quotaExceeded') suggestion = 'API Key đã hết hạn mức (quota) hôm nay.';
        if (apiReason === 'accessNotConfigured') suggestion = 'Bạn cần bật "YouTube Data API v3" trong Google Cloud Console.';

        return res.status(apiStatusCode).json({
          error: 'Lỗi YouTube API',
          details: apiError,
          suggestion: suggestion
        });
      }
    }
  } else {
    console.warn('[Warning] YOUTUBE_API_KEY is missing in Environment Variables.');
  }

  try {
    console.log(`[Search] Searching with yt-search: ${q}`);
    
    // Thêm timeout cho yt-search để tránh treo Serverless Function
    const searchPromise = yts(q as string);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Search timeout')), 8000)
    );

    const r = await Promise.race([searchPromise, timeoutPromise]) as any;
    const videos = r.videos?.slice(0, 20) || [];
    
    if (videos && videos.length > 0) {
      const items = videos.map((v: any) => ({
        id: v.videoId,
        title: v.title,
        thumbnail: v.thumbnail || v.image,
        channelTitle: v.author?.name || 'YouTube',
      }));
      console.log(`[Search] Found ${items.length} results`);
      return res.json(items);
    }
    
    console.log(`[Search] No results for: ${q}`);
    res.json([]);
  } catch (error: any) {
    console.error('[Search Error]:', error.message);
    // Trả về lỗi 500 kèm thông tin để debug
    res.status(500).json({ 
      error: 'Lỗi tìm kiếm', 
      details: error.message,
      suggestion: 'YouTube có thể đang chặn yêu cầu từ Server. Hãy thử lại sau hoặc cấu hình API Key.'
    });
  }
});

// YouTube Suggestions API Proxy
app.get('/api/suggestions', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query is required' });

  try {
    // This is a common public endpoint for YouTube suggestions
    const response = await axios.get(`https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&client=firefox&ie=utf-8&oe=utf-8&q=${encodeURIComponent(q as string)}`);
    // Response format: ["query", ["suggestion1", "suggestion2", ...]]
    res.json(response.data[1]);
  } catch (error: any) {
    console.error('Suggestions Error:', error.message);
    res.json([]);
  }
});

const isVercel = process.env.VERCEL === '1' || !!process.env.VERCEL;

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!isVercel) {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (!isVercel) {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  }
}

// Add debug endpoint
app.get('/api/debug', (req, res) => {
  res.json({
    env: process.env.NODE_ENV,
    isVercel: !!process.env.VERCEL,
    hasYoutubeKey: !!YOUTUBE_API_KEY && YOUTUBE_API_KEY.length > 5,
    youtubeKeyPrefix: YOUTUBE_API_KEY ? YOUTUBE_API_KEY.substring(0, 5) + '...' : 'none',
    hasZenserpKey: !!ZENSERP_API_KEY && ZENSERP_API_KEY.length > 5
  });
});

// Start server for local development or non-Vercel environments
if (process.env.NODE_ENV !== 'production' || !isVercel) {
  startServer().catch(err => {
    console.error('Failed to start server:', err);
  });
}

export default app;
