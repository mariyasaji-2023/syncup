import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { getSocket } from '../lib/socket';
import FeedCard from '../components/FeedCard';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

export default function Home() {
  const [feeds, setFeeds] = useState([]);
  const [newIds, setNewIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  const seenIds = useRef(new Set());

  useEffect(() => {
    const fetchFeeds = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/feed`);
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const json = await res.json();
        setFeeds(json.data);
        json.data.forEach((f) => seenIds.current.add(f._id));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFeeds();

    const socket = getSocket();
    if (!socket) return;

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const onNewFeed = (feed) => {
      if (seenIds.current.has(feed._id)) return;
      seenIds.current.add(feed._id);

      setFeeds((prev) => [feed, ...prev]);
      setNewIds((prev) => new Set(prev).add(feed._id));

      setTimeout(() => {
        setNewIds((prev) => {
          const next = new Set(prev);
          next.delete(feed._id);
          return next;
        });
      }, 5000);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('new_feed', onNewFeed);

    if (socket.connected) setConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('new_feed', onNewFeed);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">SyncUp</h1>
            <p className="text-xs text-gray-400">Coaching Feed</p>
          </div>
          <div className="flex items-center gap-4">
            <span
              className={`flex items-center gap-1.5 text-xs font-medium ${
                connected ? 'text-green-600' : 'text-gray-400'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  connected ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                }`}
              />
              {connected ? 'Live' : 'Connecting...'}
            </span>
            <Link
              href="/admin"
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors"
            >
              + Post
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {loading && (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-100 p-5 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
                <div className="h-3 bg-gray-100 rounded w-full mb-2" />
                <div className="h-3 bg-gray-100 rounded w-5/6" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-5 py-4 text-sm">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && !error && feeds.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg">No feeds yet.</p>
            <p className="text-sm mt-1">
              <Link href="/admin" className="text-indigo-500 hover:underline">
                Post the first one
              </Link>
            </p>
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-4">
            {feeds.map((feed) => (
              <FeedCard key={feed._id} feed={feed} isNew={newIds.has(feed._id)} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
