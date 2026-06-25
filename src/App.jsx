import { useState, useEffect, useRef } from "react";
import { newsletters } from "./data/newsletters";

// --- tiny inline icons (no dependency) ---
const PlayIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5v14l11-7z" />
  </svg>
);
const PauseIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

function Equalizer() {
  return (
    <div className="flex items-end gap-[3px] h-7">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="eq-bar w-[3px] h-full rounded-full bg-[#2BC4D4]"
          style={{ animationDelay: `${i * 0.13}s` }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [loading, setLoading] = useState(false);
  const [episode, setEpisode] = useState(null);
  const [error, setError] = useState(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const chunksRef = useRef([]);
  const voiceRef = useRef(null);
  const cancelledRef = useRef(false);

  // pick the most natural English voice available
  useEffect(() => {
    function loadVoices() {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      voiceRef.current =
        voices.find((v) => /Samantha/i.test(v.name)) ||
        voices.find((v) => /Google US English/i.test(v.name)) ||
        voices.find((v) => v.lang === "en-US") ||
        voices.find((v) => v.lang.startsWith("en")) ||
        voices[0];
    }
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  // Chrome keep-alive: long speech gets cut off without periodic resume
  useEffect(() => {
    if (!isPlaying || isPaused) return;
    const id = setInterval(() => window.speechSynthesis.resume(), 8000);
    return () => clearInterval(id);
  }, [isPlaying, isPaused]);

  async function generate() {
    setLoading(true);
    setError(null);
    setEpisode(null);
    stop();
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newsletters }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setEpisode(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function chunkText(text) {
    const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [text];
    const chunks = [];
    let buf = "";
    for (const s of sentences) {
      if ((buf + s).length > 200) {
        if (buf) chunks.push(buf.trim());
        buf = s;
      } else buf += s;
    }
    if (buf.trim()) chunks.push(buf.trim());
    return chunks;
  }

  function speakChunk(i) {
    if (cancelledRef.current) return;
    if (i >= chunksRef.current.length) {
      setIsPlaying(false);
      setIsPaused(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(chunksRef.current[i]);
    if (voiceRef.current) u.voice = voiceRef.current;
    u.rate = 1;
    u.pitch = 1;
    u.onend = () => {
      if (!cancelledRef.current) speakChunk(i + 1);
    };
    window.speechSynthesis.speak(u);
  }

  function play() {
    window.speechSynthesis.cancel();
    cancelledRef.current = false;
    chunksRef.current = chunkText(episode.fullScript);
    setIsPlaying(true);
    setIsPaused(false);
    speakChunk(0);
  }
  function pause() {
    window.speechSynthesis.pause();
    setIsPaused(true);
  }
  function resume() {
    window.speechSynthesis.resume();
    setIsPaused(false);
  }
  function stop() {
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  }
  function handlePlayPause() {
    if (!isPlaying) play();
    else if (isPaused) resume();
    else pause();
  }

  const dateLabel =
    episode?.date ||
    new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });

  const minutes = episode
    ? Math.max(1, Math.round(episode.fullScript.split(/\s+/).length / 160))
    : null;

  return (
    <div className="min-h-screen bg-white font-body text-[#211C57]">
      {/* HERO BAND */}
      <header className="bg-gradient-to-br from-[#312C97] to-[#3A33B0] text-white">
        <div className="max-w-3xl mx-auto px-6 pt-7 pb-24">
          <div className="flex items-center gap-2 mb-12">
            <span className="text-[#2BC4D4]">
              <PlayIcon size={18} />
            </span>
            <span className="font-display font-bold text-xl tracking-tight">
              Briefed
            </span>
          </div>

          <p className="font-body text-[#A6E9F2] uppercase tracking-[0.2em] text-xs font-semibold mb-4">
            {episode
              ? `${dateLabel} · ${episode.story_count} stories · ~${minutes} min listen`
              : dateLabel}
          </p>

          <h1 className="font-display font-bold text-4xl sm:text-5xl leading-[1.1] max-w-2xl">
            {episode ? episode.episode_title : "Your morning briefing, read to you."}
          </h1>

          {!episode && (
            <p className="mt-5 text-white/70 text-lg max-w-xl leading-relaxed">
              {newsletters.length} newsletters from this week — summarized,
              curated, and turned into a short listen for your commute.
            </p>
          )}
        </div>
      </header>

      {/* BODY */}
      <main className="max-w-3xl mx-auto px-6 -mt-12 pb-24">
        {/* GENERATE / PLAYER CARD */}
        <div className="bg-white rounded-2xl border border-[#ECEBF3] shadow-[0_12px_40px_rgba(40,35,111,0.12)] p-6 mb-12">
          {!episode ? (
            <div>
              <button
                onClick={generate}
                disabled={loading}
                className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#312C97] text-white font-display font-semibold text-base hover:bg-[#28236F] transition disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                ) : (
                  <PlayIcon size={20} />
                )}
                {loading
                  ? "Curating your briefing…"
                  : "Generate today's briefing"}
              </button>
              {loading && (
                <p className="mt-3 text-sm text-[#5B5772]">
                  Summarizing, curating, and writing your script. About 30
                  seconds.
                </p>
              )}
              {error && (
                <p className="mt-3 text-sm text-[#C0392B]">
                  Couldn't generate the briefing — {error}. Check your connection
                  and try again.
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <button
                onClick={handlePlayPause}
                className="w-14 h-14 shrink-0 rounded-full bg-[#312C97] text-white flex items-center justify-center hover:bg-[#28236F] transition"
                aria-label={isPlaying && !isPaused ? "Pause" : "Play"}
              >
                {isPlaying && !isPaused ? <PauseIcon /> : <PlayIcon />}
              </button>
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-[#211C57]">
                  {isPlaying
                    ? isPaused
                      ? "Paused"
                      : "Now playing"
                    : "Your briefing is ready"}
                </p>
                <p className="text-sm text-[#5B5772]">
                  {episode.story_count} stories · ~{minutes} min listen
                </p>
              </div>
              {isPlaying && !isPaused && <Equalizer />}
              {isPlaying && (
                <button
                  onClick={stop}
                  className="text-sm font-semibold text-[#5B5772] hover:text-[#211C57] transition px-2"
                >
                  Stop
                </button>
              )}
            </div>
          )}
        </div>

        {/* STORY CARDS */}
        {episode && (
          <>
            <p className="font-body text-[#1395A6] font-semibold text-sm uppercase tracking-[0.15em] mb-5">
              In this briefing
            </p>
            {episode.stories.map((story) => (
              <article
                key={story.id}
                className="bg-white rounded-2xl border border-[#ECEBF3] shadow-[0_2px_14px_rgba(40,35,111,0.05)] p-6 mb-4"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-full bg-[#EEEDF8] text-[#312C97] text-xs font-semibold tracking-wide">
                    {story.category}
                  </span>
                  <span className="text-xs text-[#9A97AD]">{story.source}</span>
                  {story.lead && (
                    <span className="ml-auto text-xs text-[#1395A6] font-semibold uppercase tracking-wide">
                      Lead story
                    </span>
                  )}
                </div>
                <p className="text-[#3D3960] leading-relaxed">{story.summary}</p>
                {story.best_quote && (
                  <blockquote className="mt-4 pl-4 border-l-2 border-[#2BC4D4] text-[#211C57] italic font-display text-lg leading-snug">
                    "{story.best_quote}"
                  </blockquote>
                )}
              </article>
            ))}
          </>
        )}
      </main>
    </div>
  );
}