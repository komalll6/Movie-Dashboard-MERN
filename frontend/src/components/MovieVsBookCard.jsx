import React from "react";
import { BookOpen, Film, Star, Calendar, FileText, User, ExternalLink } from "lucide-react";

const MovieVsBookCard = ({ movie, bookInfo, ebookUrl }) => {
  if (!movie || !bookInfo) return null;

  const movieTitle = movie.title || movie.name || "Untitled Title";
  const movieRating = movie.vote_average ? Number(movie.vote_average).toFixed(1) : "N/A";
  const movieYear = (movie.release_date || movie.first_air_date)
    ? new Date(movie.release_date || movie.first_air_date).getFullYear()
    : "—";

  const bookTitle = bookInfo.title || movieTitle;
  const authors =
    Array.isArray(bookInfo.authors) && bookInfo.authors.length > 0
      ? bookInfo.authors.join(", ")
      : "Unknown Author";

  const publishedYear = bookInfo.publishedDate
    ? String(bookInfo.publishedDate).slice(0, 4)
    : "—";

  const pageCount =
    typeof bookInfo.pageCount === "number" && bookInfo.pageCount > 0
      ? `${bookInfo.pageCount} pages`
      : "N/A";

  // Google Books averageRating usually 1–5 scale mein hota hai
  const bookRating =
    typeof bookInfo.averageRating === "number"
      ? `${bookInfo.averageRating.toFixed(1)} / 5`
      : "Not rated";

  const bookCover =
    bookInfo.imageLinks?.thumbnail?.replace("http://", "https://") ||
    bookInfo.imageLinks?.smallThumbnail?.replace("http://", "https://") ||
    null;

  return (
    <div className="mt-12 bg-[#131217] border border-white/10 rounded-2xl p-5 md:p-6 shadow-xl max-w-4xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-400 flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-base md:text-lg font-bold text-white">
              Movie vs. Book Comparison
            </h3>
            <p className="text-xs text-gray-400">
              Screen adaptation aur original/related book ki quick details
            </p>
          </div>
        </div>

        {ebookUrl && (
          <a
            href={ebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Read E-Book
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Side-by-Side Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Movie / Series Card */}
        <div className="bg-[#0d0c0f] border border-white/10 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-400 bg-red-600/10 border border-red-500/20 px-2.5 py-1 rounded-md">
                <Film className="w-3.5 h-3.5" />
                Screen Adaptation
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded">
                <Star className="w-3.5 h-3.5 fill-yellow-400" />
                {movieRating} / 10
              </span>
            </div>

            <h4 className="text-sm md:text-base font-bold text-white line-clamp-1">
              {movieTitle}
            </h4>
            <p className="text-xs text-gray-400 mt-1">
              Release Year: <span className="text-gray-200 font-medium">{movieYear}</span>
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-white/5 text-xs text-gray-400 flex items-center justify-between">
            <span>Runtime</span>
            <span className="text-gray-200 font-medium">
              {movie.runtime ? `${movie.runtime} min` : "Series / N/A"}
            </span>
          </div>
        </div>

        {/* Right: Book Card */}
        <div className="bg-[#0d0c0f] border border-blue-500/20 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-400 bg-blue-600/10 border border-blue-500/20 px-2.5 py-1 rounded-md">
                <BookOpen className="w-3.5 h-3.5" />
                Book Details
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded">
                <Star className="w-3.5 h-3.5 fill-yellow-400" />
                {bookRating}
              </span>
            </div>

            <div className="flex items-start gap-3">
              {bookCover && (
                <img
                  src={bookCover}
                  alt={bookTitle}
                  className="w-11 h-16 object-cover rounded border border-white/10 shrink-0 bg-neutral-900"
                />
              )}
              <div className="min-w-0 flex-1">
                <h4 className="text-sm md:text-base font-bold text-white line-clamp-1">
                  {bookTitle}
                </h4>

                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1.5 truncate">
                  <User className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <span className="text-gray-200 truncate">{authors}</span>
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400 mt-1.5">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-500" />
                    <span className="text-gray-200">{publishedYear}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-gray-500" />
                    <span className="text-gray-200">{pageCount}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/5 text-[11px] text-gray-500">
            Source: Google Books
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieVsBookCard;