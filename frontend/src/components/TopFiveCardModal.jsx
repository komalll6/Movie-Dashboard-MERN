import React, { useState, useEffect } from "react";
import { X, Download, Sparkles, Check } from "lucide-react";

const loadImageSafely = (url) => {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
};

const drawRoundedRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
};

const TopFiveCardModal = ({ isOpen, onClose, watchlist = [] }) => {
  const [selectedIds, setSelectedIds] = useState([]);
  const [customTitle, setCustomTitle] = useState("My Top 5 Picks");
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen && watchlist.length > 0) {
      const initialIds = watchlist
        .slice(0, 5)
        .map((item) => String(item.id || item.movieId || item._id));
      setSelectedIds(initialIds);
      setErrorMsg("");
    }
  }, [isOpen, watchlist]);

  if (!isOpen) return null;

  const getItemId = (item) => String(item.id || item.movieId || item._id);
  const getPosterUrl = (item) => {
    const poster = item.poster_path || item.posterPath;
    if (!poster) return "";
    return poster.startsWith("http")
      ? poster
      : `https://image.tmdb.org/t/p/w185${poster}`;
  };

  const toggleSelect = (id) => {
    setErrorMsg("");
    if (selectedIds.includes(id)) {
      setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
    } else {
      if (selectedIds.length >= 5) {
        setErrorMsg("Aap ek card mein maximum 5 titles hi select kar sakte hain.");
        return;
      }
      setSelectedIds((prev) => [...prev, id]);
    }
  };

  const selectedMovies = selectedIds
    .map((id) => watchlist.find((item) => getItemId(item) === id))
    .filter(Boolean);

  const handleDownloadPng = async () => {
    if (selectedMovies.length === 0) return;

    setDownloading(true);
    setErrorMsg("");

    try {
      const width = 720;
      const height = 1080;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      // Background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#1c1216");
      bgGrad.addColorStop(0.5, "#0d0c0f");
      bgGrad.addColorStop(1, "#080709");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Outer border
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 24, 24, width - 48, height - 48, 28);
      ctx.stroke();

      // Brand & badge
      ctx.fillStyle = "#ef4444";
      ctx.font = "900 32px sans-serif";
      ctx.fillText("KOMSIFY", 64, 92);

      ctx.fillStyle = "#9ca3af";
      ctx.font = "700 18px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`TOP ${selectedMovies.length} LIST`, width - 64, 90);
      ctx.textAlign = "left";

      // Divider
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(64, 122);
      ctx.lineTo(width - 64, 122);
      ctx.stroke();

      // Custom title
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 42px sans-serif";
      const headingText = (customTitle || "My Top 5 Picks").slice(0, 32);
      ctx.fillText(headingText, 64, 185);

      // Load posters in parallel
      const posters = await Promise.all(
        selectedMovies.map((m) => loadImageSafely(getPosterUrl(m)))
      );

      // Draw movie rows
      const startY = 225;
      const rowHeight = 136;
      const gap = 18;

      selectedMovies.forEach((movie, idx) => {
        const y = startY + idx * (rowHeight + gap);
        const title = movie.title || movie.name || "Untitled";
        const rating =
          movie.vote_average || movie.rating
            ? Number(movie.vote_average || movie.rating).toFixed(1)
            : null;
        const mediaType = (
          movie.media_type ||
          movie.mediaType ||
          "movie"
        ).toUpperCase();

        // Row card
        ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
        drawRoundedRect(ctx, 64, y, width - 128, rowHeight, 20);
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Rank number
        ctx.fillStyle = "#ef4444";
        ctx.font = "900 32px sans-serif";
        ctx.fillText(`#${idx + 1}`, 90, y + 80);

        // Poster thumbnail
        const posterX = 152;
        const posterY = y + 18;
        const posterW = 68;
        const posterH = 100;

        ctx.save();
        drawRoundedRect(ctx, posterX, posterY, posterW, posterH, 10);
        ctx.clip();

        if (posters[idx]) {
          ctx.drawImage(posters[idx], posterX, posterY, posterW, posterH);
        } else {
          ctx.fillStyle = "#1f1d24";
          ctx.fillRect(posterX, posterY, posterW, posterH);
        }
        ctx.restore();

        // Movie title
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 26px sans-serif";
        const trimmedTitle =
          title.length > 26 ? `${title.slice(0, 25)}…` : title;
        ctx.fillText(trimmedTitle, 242, y + 58);

        // Subtitle (Rating + Type)
        ctx.fillStyle = "#facc15";
        ctx.font = "700 18px sans-serif";
        const subText = rating ? `★ ${rating}  •  ${mediaType}` : `Saved • ${mediaType}`;
        ctx.fillText(subText, 242, y + 94);
      });

      // Footer
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(64, height - 95);
      ctx.lineTo(width - 64, height - 95);
      ctx.stroke();

      ctx.fillStyle = "#71717a";
      ctx.font = "600 18px sans-serif";
      ctx.fillText("Curated on KOMSIFY", 64, height - 55);
      ctx.textAlign = "right";
      ctx.fillText("#Watchlist", width - 64, height - 55);
      ctx.textAlign = "left";

      // Trigger PNG download
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      const safeName = (customTitle || "komsify-top-5")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      link.download = `${safeName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Canvas PNG generation error:", err);
      setErrorMsg("Image generate nahi ho payi. Kripya dobara try karein.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-[#131217] border border-white/10 rounded-2xl p-5 md:p-6 text-white shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-red-500" />
            <div>
              <h2 className="text-lg md:text-xl font-bold">
                Create Shareable Top 5 Card
              </h2>
              <p className="text-xs text-gray-400">
                Pick up to 5 titles from your watchlist and download your PNG to flex on your Story or WhatsApp! ✨
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Side: Selection Controls */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">
                Card Title
              </label>
              <input
                type="text"
                maxLength={32}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Weekend Sci-Fi Top 5"
                className="w-full bg-[#0d0c0f] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-400">
                  Select From Watchlist ({selectedIds.length}/5 selected)
                </span>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-400 mb-2">{errorMsg}</p>
              )}

              {watchlist.length === 0 ? (
                <div className="bg-[#0d0c0f] border border-white/10 rounded-xl p-6 text-center text-xs text-gray-400">
                  Aapki watchlist abhi khali hai. Pehle kuch movies/series watchlist mein add karein.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {watchlist.map((item) => {
                    const id = getItemId(item);
                    const isSelected = selectedIds.includes(id);
                    const rank = selectedIds.indexOf(id) + 1;
                    const title = item.title || item.name || "Untitled";
                    const posterUrl = getPosterUrl(item);

                    return (
                      <button
                        type="button"
                        key={id}
                        onClick={() => toggleSelect(id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          isSelected
                            ? "bg-red-600/15 border-red-500 text-white"
                            : "bg-[#0d0c0f] border-white/10 text-gray-300 hover:border-white/25"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={posterUrl || "/placeholder.png"}
                            alt={title}
                            className="w-10 h-14 object-cover rounded-md shrink-0 bg-neutral-900"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">
                              {title}
                            </p>
                            <p className="text-[11px] text-gray-400 uppercase">
                              {item.media_type || item.mediaType || "movie"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          {isSelected && (
                            <span className="text-xs font-black bg-red-600 text-white px-2 py-0.5 rounded">
                              #{rank}
                            </span>
                          )}
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center border ${
                              isSelected
                                ? "bg-red-600 border-red-600 text-white"
                                : "border-white/20"
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={downloading || selectedMovies.length === 0}
              onClick={handleDownloadPng}
              className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white font-semibold text-sm px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {downloading ? "Generating PNG..." : "Download PNG Card"}
            </button>
          </div>

          {/* Right Side: Live Card Preview */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-[320px] rounded-2xl bg-gradient-to-b from-[#1c1216] via-[#0d0c0f] to-[#080709] border border-white/15 p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <span className="text-base font-black tracking-wider text-red-600">
                  KOMSIFY
                </span>
                <span className="text-[10px] uppercase tracking-widest text-gray-400">
                  Top {selectedMovies.length || 5} List
                </span>
              </div>

              <h3 className="text-lg font-extrabold text-white mb-4 truncate">
                {customTitle || "My Top 5 Picks"}
              </h3>

              {selectedMovies.length === 0 ? (
                <div className="py-16 text-center text-xs text-gray-500 border border-dashed border-white/10 rounded-xl">
                  Left side se titles select karein
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedMovies.map((movie, idx) => {
                    const title = movie.title || movie.name || "Untitled";
                    const posterUrl = getPosterUrl(movie);
                    const rating =
                      movie.vote_average || movie.rating
                        ? Number(movie.vote_average || movie.rating).toFixed(1)
                        : null;

                    return (
                      <div
                        key={getItemId(movie)}
                        className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-2"
                      >
                        <span className="text-sm font-black text-red-500 w-5 text-center shrink-0">
                          {idx + 1}
                        </span>
                        <img
                          src={posterUrl || "/placeholder.png"}
                          alt={title}
                          className="w-9 h-12 rounded object-cover shrink-0 bg-neutral-900"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white truncate">
                            {title}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            {rating ? `★ ${rating}` : "Saved Pick"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-gray-500">
                <span>Curated on KOMSIFY</span>
                <span>#Watchlist</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopFiveCardModal;