import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, X, Filter, Film } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { movieService } from "../services/movieService";

const WHEEL_COLORS = [
  "#dc2626",
  "#2563eb",
  "#9333ea",
  "#059669",
  "#d97706",
  "#db2777",
  "#0891b2",
  "#4f46e5",
];

// TMDB genre IDs (Movie & TV)
const GENRE_ID_MAP = {
  action: [28, 10759],
  romantic: [10749],
  "sci-fi": [878, 10765],
  comedy: [35],
  drama: [18],
};

const GENRE_NAME_MAP = {
  action: ["action", "adventure"],
  romantic: ["romance", "romantic"],
  "sci-fi": ["sci-fi", "science fiction", "fantasy"],
  comedy: ["comedy"],
  drama: ["drama"],
};

const FALLBACK_TITLES = [
  {
    id: 76341,
    title: "Mad Max: Fury Road",
    isSeries: false,
    posterPath: "/8tZYtuWezp8JbcsvHYO0O46tFbo.jpg",
    language: "en",
    runtime: 120,
    genreIds: [28, 12],
    genreNames: ["action", "adventure"],
  },
  {
    id: 155,
    title: "The Dark Knight",
    isSeries: false,
    posterPath: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    language: "en",
    runtime: 152,
    genreIds: [28, 18],
    genreNames: ["action", "drama"],
  },
  {
    id: 27205,
    title: "Inception",
    isSeries: false,
    posterPath: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
    language: "en",
    runtime: 148,
    genreIds: [28, 878],
    genreNames: ["action", "sci-fi"],
  },
  {
    id: 438631,
    title: "Dune",
    isSeries: false,
    posterPath: "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg",
    language: "en",
    runtime: 155,
    genreIds: [878, 12],
    genreNames: ["sci-fi", "adventure"],
  },
  {
    id: 19995,
    title: "Avatar",
    isSeries: false,
    posterPath: "/kyeqWdyUXW608qlqRqosg6BbHN8.jpg",
    language: "en",
    runtime: 162,
    genreIds: [28, 12, 878],
    genreNames: ["action", "adventure", "sci-fi"],
  },
  {
    id: 313369,
    title: "La La Land",
    isSeries: false,
    posterPath: "/uDO8zWDhfWwoFdKS4f8uit3WH5e.jpg",
    language: "en",
    runtime: 128,
    genreIds: [35, 18, 10749],
    genreNames: ["comedy", "drama", "romance"],
  },
  {
    id: 1399,
    title: "Game of Thrones",
    isSeries: true,
    posterPath: "/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg",
    language: "en",
    runtime: 60,
    genreIds: [10765, 18, 10759],
    genreNames: ["sci-fi", "fantasy", "drama", "action"],
  },
  {
    id: 66732,
    title: "Stranger Things",
    isSeries: true,
    posterPath: "/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
    language: "en",
    runtime: 51,
    genreIds: [18, 10765],
    genreNames: ["drama", "sci-fi", "fantasy"],
  },
];

const extractGenreList = (item) => {
  const ids = new Set();
  const names = new Set();

  if (Array.isArray(item?.genre_ids)) {
    item.genre_ids.forEach((id) => ids.add(Number(id)));
  }
  if (Array.isArray(item?.genres)) {
    item.genres.forEach((g) => {
      if (g?.id) ids.add(Number(g.id));
      if (g?.name) names.add(String(g.name).toLowerCase());
    });
  }
  if (typeof item?.genre === "string" && item.genre.trim()) {
    item.genre
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .forEach((n) => n && names.add(n));
  }

  return { ids, names };
};

const matchesCategoryFilter = (item, categoryFilter) => {
  if (!categoryFilter || categoryFilter === "all") return true;
  if (categoryFilter === "movie") return !item.isSeries;
  if (categoryFilter === "series") return item.isSeries;

  const targetIds = GENRE_ID_MAP[categoryFilter] || [];
  const targetNames = GENRE_NAME_MAP[categoryFilter] || [];

  const hasMatchingId = targetIds.some((id) => item.genreIds.includes(id));
  if (hasMatchingId) return true;

  const hasMatchingName = targetNames.some((needle) =>
    item.genreNames.some((gName) => gName.includes(needle))
  );
  if (hasMatchingName) return true;

  const titleLower = item.title.toLowerCase();
  return targetNames.some((needle) => titleLower.includes(needle));
};

const normalizeItem = (item, fallbackType = null) => {
  const title = (item?.title || item?.name || "").trim();
  const id = item?.id || item?.movieId;
  if (!title || !id) return null;

  const detectedSeries =
    item?.media_type === "series" ||
    item?.media_type === "tv" ||
    Boolean(item?.isTVSeries || item?.first_air_date);

  const isSeries =
    fallbackType === "series"
      ? true
      : fallbackType === "movie"
      ? false
      : detectedSeries;

  const runtime =
    typeof item?.runtime === "number"
      ? item.runtime
      : Array.isArray(item?.episode_run_time) && item.episode_run_time.length > 0
      ? item.episode_run_time[0]
      : null;

  const { ids, names } = extractGenreList(item);

  return {
    id,
    title,
    isSeries,
    posterPath: item?.poster_path || item?.posterPath || null,
    language: (item?.original_language || "").toLowerCase(),
    runtime,
    rating: typeof item?.vote_average === "number" ? item.vote_average : null,
    genreIds: Array.from(ids),
    genreNames: Array.from(names),
  };
};

const extractArrayFromResponse = (res) => {
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data?.results)) return res.data.results;
  if (Array.isArray(res)) return res;
  return [];
};

const SpinWheelModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { watchlist = [] } = useAppContext() || {};

  const [sourceMode, setSourceMode] = useState("watchlist"); // "watchlist" | "discover"
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [underTwoHours, setUnderTwoHours] = useState(false);

  const [discoverPool, setDiscoverPool] = useState([]);
  const [loadingPool, setLoadingPool] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [pickedItem, setPickedItem] = useState(null);

  useEffect(() => {
    if (!isOpen || sourceMode !== "discover") return;

    let active = true;
    const loadDiscoverTitles = async () => {
      setLoadingPool(true);
      try {
        const collected = [];

        const shouldFetchSeries =
          categoryFilter === "series" || categoryFilter === "all";
        const shouldFetchMovies = categoryFilter !== "series";

        if (shouldFetchMovies) {
          const calls = [];
          if (typeof movieService?.getPopularMovies === "function") {
            calls.push(movieService.getPopularMovies(1));
          }
          if (typeof movieService?.getMoviesByCategory === "function") {
            calls.push(movieService.getMoviesByCategory("discover", 1));
          }
          const responses = await Promise.all(
            calls.map((p) => p.catch(() => null))
          );
          responses.forEach((res) => {
            extractArrayFromResponse(res).forEach((m) => {
              const norm = normalizeItem(m, "movie");
              if (norm) collected.push(norm);
            });
          });
        }

        if (shouldFetchSeries) {
          const seriesCalls = [];
          if (typeof movieService?.getPopularSeries === "function") {
            seriesCalls.push(movieService.getPopularSeries(1));
          }
          if (typeof movieService?.getSeriesByCategory === "function") {
            seriesCalls.push(movieService.getSeriesByCategory("tv_popular", 1));
          }
          if (
            seriesCalls.length === 0 &&
            typeof movieService?.getTrending === "function"
          ) {
            seriesCalls.push(movieService.getTrending());
          }
          const sResponses = await Promise.all(
            seriesCalls.map((p) => p.catch(() => null))
          );
          sResponses.forEach((res) => {
            extractArrayFromResponse(res).forEach((s) => {
              const norm = normalizeItem(s, "series");
              if (norm) collected.push(norm);
            });
          });
        }

        FALLBACK_TITLES.forEach((fb) => collected.push(fb));

        const uniqueMap = new Map();
        collected.forEach((item) => {
          const key = `${item.isSeries ? "tv" : "movie"}-${item.id}`;
          if (!uniqueMap.has(key)) uniqueMap.set(key, item);
        });

        if (active) {
          setDiscoverPool(Array.from(uniqueMap.values()).slice(0, 30));
        }
      } catch {
        if (active) setDiscoverPool(FALLBACK_TITLES);
      } finally {
        if (active) setLoadingPool(false);
      }
    };

    loadDiscoverTitles();
    return () => {
      active = false;
    };
  }, [isOpen, sourceMode, categoryFilter]);

  const watchlistItems = useMemo(() => {
    const localFavs = JSON.parse(localStorage.getItem("favMovies") || "[]") || [];
    const localWatchlist =
      JSON.parse(localStorage.getItem("watchlist") || "[]") || [];

    const combined = [
      ...(Array.isArray(watchlist) ? watchlist : []),
      ...(Array.isArray(localWatchlist) ? localWatchlist : []),
      ...(Array.isArray(localFavs) ? localFavs : []),
    ];

    const map = new Map();
    combined.forEach((raw) => {
      const norm = normalizeItem(raw);
      if (norm && !map.has(String(norm.id))) {
        map.set(String(norm.id), norm);
      }
    });

    return Array.from(map.values());
  }, [watchlist, isOpen]);

  const candidateItems = useMemo(() => {
    const base = sourceMode === "watchlist" ? watchlistItems : discoverPool;

    return base.filter((item) => {
      if (!matchesCategoryFilter(item, categoryFilter)) {
        return false;
      }
      if (
        languageFilter !== "all" &&
        item.language &&
        item.language !== languageFilter
      ) {
        return false;
      }
      if (languageFilter !== "all" && !item.language) {
        return false;
      }
      if (
        underTwoHours &&
        typeof item.runtime === "number" &&
        item.runtime > 120
      ) {
        return false;
      }
      return true;
    });
  }, [
    sourceMode,
    watchlistItems,
    discoverPool,
    categoryFilter,
    languageFilter,
    underTwoHours,
  ]);

  useEffect(() => {
    setPickedItem(null);
  }, [sourceMode, categoryFilter, languageFilter, underTwoHours, isOpen]);

  if (!isOpen) return null;

  // Kam items hone par bhi wheel multi-color dikhe isliye minimum 8 slices
  const visualSliceCount =
    candidateItems.length > 0 ? Math.max(candidateItems.length, 8) : 8;
  const sliceAngle = 360 / visualSliceCount;

  const conicGradient =
    candidateItems.length > 0
      ? `conic-gradient(${Array.from({ length: visualSliceCount })
          .map((_, idx) => {
            const start = idx * sliceAngle;
            const end = (idx + 1) * sliceAngle;
            const color = WHEEL_COLORS[idx % WHEEL_COLORS.length];
            return `${color} ${start}deg ${end}deg`;
          })
          .join(", ")})`
      : "#1f1d26";

  const handleSpin = () => {
    if (isSpinning || candidateItems.length === 0) return;

    setIsSpinning(true);
    setPickedItem(null);

    const randomIndex = Math.floor(Math.random() * candidateItems.length);
    const chosen = candidateItems[randomIndex];

    const targetSliceCenter = randomIndex * sliceAngle + sliceAngle / 2;
    const desiredMod = (360 - targetSliceCenter + 360) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const deltaToTarget = (desiredMod - currentMod + 360) % 360;
    const extraSpins = 5 * 360;
    const nextRotation = rotationDeg + extraSpins + deltaToTarget;

    setRotationDeg(nextRotation);

    setTimeout(() => {
      setPickedItem(chosen);
      setIsSpinning(false);
    }, 2600);
  };

  const handleOpenTitle = () => {
    if (!pickedItem) return;
    onClose();
    navigate(
      pickedItem.isSeries ? `/series/${pickedItem.id}` : `/movie/${pickedItem.id}`
    );
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-lg flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#131217]/95 border border-white/15 rounded-2xl p-5 sm:p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-red-500" />
            <h2 className="text-lg sm:text-xl font-black">
              Pick For Me — Spin Wheel
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source & Filters */}
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-[#1c1b22] p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setSourceMode("watchlist")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  sourceMode === "watchlist"
                    ? "bg-red-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Watchlist ({watchlistItems.length})
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("discover")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  sourceMode === "discover"
                    ? "bg-red-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Popular / Discover
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Filter className="w-3.5 h-3.5 text-purple-400" />
              <span>{candidateItems.length} titles matched</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {/* Type / Genre Dropdown */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-[#1c1b22] border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-gray-200 focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="all">Type / Genre: All</option>
              <option value="movie">Movie</option>
              <option value="series">Series</option>
              <option value="action">Action</option>
              <option value="romantic">Romantic</option>
              <option value="sci-fi">Sci-Fi</option>
              <option value="comedy">Comedy</option>
              <option value="drama">Drama</option>
            </select>

            {/* Language Dropdown */}
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="bg-[#1c1b22] border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-gray-200 focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="all">Language: All</option>
              <option value="en">Language: English</option>
              <option value="hi">Language: Hindi</option>
            </select>

            <button
              type="button"
              onClick={() => setUnderTwoHours((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                underTwoHours
                  ? "bg-purple-600/20 border-purple-500 text-purple-300"
                  : "bg-[#1c1b22] border-white/10 text-gray-300 hover:bg-white/5"
              }`}
            >
              Runtime &lt; 2 hrs
            </button>
          </div>
        </div>

        {/* Wheel + Result Area */}
        <div className="mt-6 flex flex-col md:flex-row items-center justify-around gap-6">
          {loadingPool && sourceMode === "discover" ? (
            <div className="py-12 flex flex-col items-center gap-2">
              <div className="animate-spin rounded-full h-9 w-9 border-t-2 border-b-2 border-red-600"></div>
              <span className="text-xs text-gray-400">Loading titles...</span>
            </div>
          ) : candidateItems.length === 0 ? (
            <div className="w-full bg-[#1c1b22] border border-white/10 rounded-xl p-8 text-center">
              <p className="text-sm font-semibold text-gray-200">
                Selected dropdown / filter ke hisaab se koi title nahi mila.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Type / Genre, Language ya Runtime filter badal kar dekhein.
              </p>
            </div>
          ) : (
            <>
              {/* Spinner */}
              <div className="relative flex flex-col items-center">
                <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-red-500 z-20 -mb-2 drop-shadow"></div>

                <div
                  className="w-52 h-52 sm:w-56 sm:h-56 rounded-full border-4 border-white/20 shadow-2xl relative flex items-center justify-center"
                  style={{
                    background: conicGradient,
                    transform: `rotate(${rotationDeg}deg)`,
                    transition: isSpinning
                      ? "transform 2.6s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
                      : "none",
                  }}
                >
                  <div
                    className="w-14 h-14 rounded-full bg-[#131217] border border-white/20 flex items-center justify-center text-[10px] font-black uppercase tracking-wider text-white shadow-inner"
                    style={{
                      transform: `rotate(${-rotationDeg}deg)`,
                      transition: isSpinning
                        ? "transform 2.6s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
                        : "none",
                    }}
                  >
                    {isSpinning ? "..." : "SPIN"}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={handleSpin}
                  className="mt-5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl transition cursor-pointer shadow-lg shadow-red-600/20"
                >
                  {isSpinning ? "Picking..." : "Spin Wheel"}
                </button>
              </div>

              {/* Picked Suggestion Card */}
              <div className="w-full md:w-64 bg-[#1c1b22] border border-white/10 rounded-2xl p-4 min-h-[210px] flex flex-col justify-between">
                {pickedItem ? (
                  <>
                    <div className="flex gap-3 items-center">
                      <img
                        src={
                          pickedItem.posterPath
                            ? `https://image.tmdb.org/t/p/w185${pickedItem.posterPath}`
                            : "/placeholder.png"
                        }
                        alt={pickedItem.title}
                        className="w-14 h-20 object-cover rounded-lg border border-white/10 shrink-0 bg-neutral-900"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          Top Pick For You
                        </span>
                        <h3 className="text-sm font-bold text-white line-clamp-2 mt-0.5">
                          {pickedItem.title}
                        </h3>
                        <p className="text-[11px] text-gray-400 mt-1">
                          {pickedItem.isSeries ? "TV Series" : "Movie"}
                          {pickedItem.runtime ? ` • ${pickedItem.runtime}m` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-4 pt-3 border-t border-white/10">
                      <button
                        type="button"
                        onClick={handleOpenTitle}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={handleSpin}
                        className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-xs font-semibold py-2 px-3 rounded-lg transition cursor-pointer"
                      >
                        Again
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="my-auto text-center py-6">
                    <Sparkles className="w-7 h-7 text-red-500/70 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-gray-300">
                      {isSpinning
                        ? "Aapke liye best title choose ho raha hai..."
                        : "Spin Wheel dabayein aur random pick dekhein"}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpinWheelModal;