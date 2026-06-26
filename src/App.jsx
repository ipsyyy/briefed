import { useState, useEffect, useRef } from "react";
import { newsletters as demoNewsletters } from "./data/newsletters";
import { fallbackEpisode } from "./data/fallbackEpisode";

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
const PrevIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
  </svg>
);
const NextIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
  </svg>
);
const BackIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5M12 19l-7-7 7-7" />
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

const WINDOWS = [
  { key: "24h", label: "Last 24 hours" },
  { key: "3d", label: "Last 3 days" },
  { key: "5d", label: "Last 5 days" },
  { key: "7d", label: "Last 7 days" },
];

export default function App() {
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [episode, setEpisode] = useState(null);
  const [error, setError] = useState(null);

  const [gmailConnected, setGmailConnected] = useState(false);
  const [selectedWindow, setSelectedWindow] = useState("24h");

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentStory, setCurrentStory] = useState(-1);

  const segmentsRef = useRef([]);
  const segIndexRef = useRef(0);
  const voiceRef = useRef(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("gmail") === "connected") {
      setGmailConnected(true);
      window.history.replaceState({}, "", "/");
    }
    if (params.get("gmail") === "error") {
      setError("Gmail connection failed. Please try connecting again.");
      window.history.replaceState({}, "", "/");
    }
  }, []);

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

  useEffect(() => {
    if (!isPlaying || isPaused) return;
    const id = setInterval(() => window.speechSynthesis.resume(), 8000);
    return () => clearInterval(id);
  }, [isPlaying, isPaused]);

  async function runBrain(newsletters) {
    setLoadingMsg("Summarizing, curating, and writing your script...");
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newsletters }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Generation failed");
    return data;
  }

  async function generateDemo() {
    setLoading(true);
    setError(null);
    setEpisode(null);
    stop();
    try {
      const ep = await runBrain(demoNewsletters);
      setEpisode(ep);
    } catch (err) {
      // Live call failed — silently use the fallback episode
      setEpisode(fallbackEpisode);
    } finally {
      setLoading(false);
    }
  }

  async function generateFromGmail() {
    setLoading(true);
    setError(null);
    setEpisode(null);
    stop();
    try {
      setLoadingMsg("Reading your inbox...");
      const res = await fetch("/api/gmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ window: selectedWindow }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't read Gmail");
      if (!data.newsletters || data.newsletters.length === 0) {
        throw new Error("No newsletters found in that window. Try a wider range.");
      }
      const ep = await runBrain(data.newsletters);
      setEpisode(ep);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function buildSegments(ep) {
    const segs = [];
    if (ep.intro) segs.push({ text: ep.intro, story: -1 });
    ep.stories.forEach((s, i) => {
      const txt = s.script_segment || s.summary || "";
      if (txt.trim()) segs.push({ text: txt, story: i });
    });
    if (ep.outro) segs.push({ text: ep.outro, story: -1 });
    return segs;
  }

  function speakFrom(index) {
    if (cancelledRef.current) return;
    const segs = segmentsRef.current;
    if (index >= segs.length) {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentStory(-1);
      return;
    }
    segIndexRef.current = index;
    setCurrentStory(segs[index].story);
    const u = new SpeechSynthesisUtterance(segs[index].text);
    if (voiceRef.current) u.voice = voiceRef.current;
    u.rate = 1;
    u.onend = () => {
      if (!cancelledRef.current) speakFrom(index + 1);
    };
    window.speechSynthesis.speak(u);
  }

  function play() {
    window.speechSynthesis.cancel();
    cancelledRef.current = false;
    segmentsRef.current = buildSegments(episode);
    setIsPlaying(true);
    setIsPaused(false);
    speakFrom(0);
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
    setCurrentStory(-1);
  }
  function handlePlayPause() {
    if (!isPlaying) play();
    else if (isPaused) resume();
    else pause();
  }

  function jump(delta) {
    if (!isPlaying) return;
    const segs = segmentsRef.current;
    let i = segIndexRef.current + delta;
    if (i < 0) i = 0;
    if (i >= segs.length) i = segs.length - 1;
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    cancelledRef.current = false;
    setIsPaused(false);
    speakFrom(i);
  }

  function connectGmail() {
    window.location.href = "/api/auth/login";
  }

  function newBriefing() {
    stop();
    setEpisode(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  const nowPlayingLabel = () => {
    if (!isPlaying) return "Your briefing is ready";
    if (isPaused) return "Paused";
    if (currentStory >= 0 && episode?.stories?.[currentStory]) {
      return "Now playing: " + episode.stories[currentStory].source;
    }
    return "Now playing";
  };

  return (
    <div className="min-h-screen bg-white font-body text-[#211C57] flex flex-col">
      <header className="bg-gradient-to-br from-[#312C97] to-[#3A33B0] text-white">
        <div className="max-w-3xl mx-auto px-6 pt-7 pb-24">
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center gap-2">
              <span className="text-[#2BC4D4]">
                <PlayIcon size={18} />
              </span>
              <span className="font-display font-bold text-xl tracking-tight">
                Briefed
              </span>
            </div>
            {episode && (
              <button
                onClick={newBriefing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#312C97] text-sm font-display font-semibold shadow-sm hover:bg-[#F4F3FB] transition"
              >
                <BackIcon />
                New briefing
              </button>
            )}
          </div>
          <p className="font-body text-[#A6E9F2] uppercase tracking-[0.2em] text-xs font-semibold mb-4">
            {episode
              ? dateLabel + " - " + episode.story_count + " stories - ~" + minutes + " min listen"
              : dateLabel}
          </p>
          <h1 className="font-display font-bold text-4xl sm:text-5xl leading-[1.1] max-w-2xl">
            {episode ? episode.episode_title : "Your morning briefing, read to you."}
          </h1>
          {!episode && (
            <p className="mt-5 text-white/70 text-lg max-w-xl leading-relaxed">
              Newsletters from your inbox, summarized, curated, and turned into a short listen for your commute.
            </p>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 -mt-12 pb-24 w-full flex-1">
        <div className="bg-white rounded-2xl border border-[#ECEBF3] shadow-[0_12px_40px_rgba(40,35,111,0.12)] p-6 mb-12">
          {!episode ? (
            <div>
              {!gmailConnected ? (
                <div className="mb-5">
                  <button
                    onClick={connectGmail}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#D9D7E8] text-[#312C97] font-display font-semibold hover:bg-[#F4F3FB] transition"
                  >
                    Connect your Gmail
                  </button>
                  <p className="mt-2 text-sm text-[#9A97AD]">
                    Or try it now with sample newsletters below.
                  </p>
                </div>
              ) : (
                <div className="mb-5">
                  <p className="font-display font-semibold text-[#211C57] mb-3">
                    Gmail connected. Pick a window:
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {WINDOWS.map((w) => (
                      <button
                        key={w.key}
                        onClick={() => setSelectedWindow(w.key)}
                        className={
                          selectedWindow === w.key
                            ? "px-4 py-2 rounded-full text-sm font-semibold bg-[#312C97] text-white"
                            : "px-4 py-2 rounded-full text-sm font-semibold bg-[#F4F3FB] text-[#312C97] hover:bg-[#EAE8F7]"
                        }
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={generateFromGmail}
                    disabled={loading}
                    className="px-7 py-3.5 rounded-full bg-[#312C97] text-white font-display font-semibold hover:bg-[#28236F] transition disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    {loading ? (
                      <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    ) : (
                      <PlayIcon size={20} />
                    )}
                    {loading ? "Working..." : "Generate from my inbox"}
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-[#F0EFF6]">
                <button
                  onClick={generateDemo}
                  disabled={loading}
                  className="px-7 py-3.5 rounded-full bg-[#312C97] text-white font-display font-semibold hover:bg-[#28236F] transition disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {loading ? (
                    <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  ) : (
                    <PlayIcon size={20} />
                  )}
                  {loading ? "Working..." : "Try with sample newsletters"}
                </button>
              </div>

              {loading && <p className="mt-3 text-sm text-[#5B5772]">{loadingMsg}</p>}
              {error && <p className="mt-3 text-sm text-[#C0392B]">{error}</p>}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={() => jump(-1)}
                disabled={!isPlaying}
                className="w-10 h-10 shrink-0 rounded-full text-[#312C97] flex items-center justify-center hover:bg-[#F4F3FB] transition disabled:opacity-30"
                aria-label="Previous story"
              >
                <PrevIcon />
              </button>
              <button
                onClick={handlePlayPause}
                className="w-14 h-14 shrink-0 rounded-full bg-[#312C97] text-white flex items-center justify-center hover:bg-[#28236F] transition"
                aria-label={isPlaying && !isPaused ? "Pause" : "Play"}
              >
                {isPlaying && !isPaused ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button
                onClick={() => jump(1)}
                disabled={!isPlaying}
                className="w-10 h-10 shrink-0 rounded-full text-[#312C97] flex items-center justify-center hover:bg-[#F4F3FB] transition disabled:opacity-30"
                aria-label="Next story"
              >
                <NextIcon />
              </button>
              <div className="flex-1 min-w-0 ml-1">
                <p className="font-display font-semibold text-[#211C57] truncate">
                  {nowPlayingLabel()}
                </p>
                <p className="text-sm text-[#5B5772]">
                  {episode.story_count} stories - ~{minutes} min listen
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

        {episode && (
          <>
            <p className="font-body text-[#1395A6] font-semibold text-sm uppercase tracking-[0.15em] mb-5">
              In this briefing
            </p>
            {episode.stories.map((story, i) => (
              <article
                key={story.id}
                className={
                  currentStory === i
                    ? "bg-white rounded-2xl border-2 border-[#2BC4D4] shadow-[0_4px_20px_rgba(43,196,212,0.25)] p-6 mb-4 transition"
                    : "bg-white rounded-2xl border border-[#ECEBF3] shadow-[0_2px_14px_rgba(40,35,111,0.05)] p-6 mb-4 transition"
                }
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-full bg-[#EEEDF8] text-[#312C97] text-xs font-semibold tracking-wide">
                    {story.category}
                  </span>
                  <span className="text-xs text-[#9A97AD]">{story.source}</span>
                  {currentStory === i && (
                    <span className="ml-auto text-xs text-[#1395A6] font-semibold uppercase tracking-wide">
                      Now playing
                    </span>
                  )}
                  {currentStory !== i && story.lead && (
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

      <footer className="border-t border-[#ECEBF3] py-6">
        <p className="text-center text-sm text-[#9A97AD]">
          © 2026 Ipsita Choudhury. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
