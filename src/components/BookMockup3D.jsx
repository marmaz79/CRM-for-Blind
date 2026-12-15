import React, { useState } from "react";
import { RotateCw, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BookMockup3D({
  coverUrl,
  alt = "Mockup 3D del libro Rinascita Cieca di Gian Luca Mazoni",
  caption,
  className = "",
}) {
  const [showBack, setShowBack] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <figure className={`m-0 flex flex-col items-center ${className}`}>
      {/* Preload / error detection + accessible image alternative */}
      {!imgFailed && (
        <img
          src={coverUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="sr-only"
        />
      )}

      <div
        className="book3d-stage relative w-full flex flex-col items-center justify-center py-6 sm:py-8 px-4 select-none"
        role="group"
        aria-label={
          showBack
            ? "Anteprima 3D del libro Rinascita Cieca — quarta di copertina"
            : "Anteprima 3D del libro Rinascita Cieca — copertina frontale e dorso"
        }
      >
        {/* Ground studio ambient & contact shadows */}
        <div
          aria-hidden="true"
          className={`book3d-shadow ${showBack ? "is-back" : ""}`}
        />
        <div
          aria-hidden="true"
          className={`book3d-shadow-contact ${showBack ? "is-back" : ""}`}
        />

        {/* Interactive 3D book assembly */}
        <button
          type="button"
          onClick={() => setShowBack((prev) => !prev)}
          aria-pressed={showBack}
          aria-label={
            showBack
              ? "Ruota il libro per vedere la copertina frontale"
              : "Ruota il libro per vedere la quarta di copertina"
          }
          data-testid="book-mockup-3d-trigger"
          className="book3d-scene bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded-xl"
        >
          <div className={`book3d-book ${showBack ? "is-flipped" : ""}`}>
            {/* FRONT COVER (right 47.5% of wraparound cover) */}
            <div className="book3d-face book3d-front">
              {!imgFailed ? (
                <img
                  src={coverUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="book3d-cover-img book3d-cover-front-crop"
                />
              ) : (
                <div className="w-full h-full bg-[#091523] border border-[#e5cc9b]/40 flex flex-col items-center justify-center p-6 text-center gap-3">
                  <BookOpen size={28} color="#e5cc9b" aria-hidden="true" />
                  <span
                    className="font-serif-cover text-2xl"
                    style={{ color: "#f6f1e6" }}
                  >
                    Rinascita
                  </span>
                  <span
                    className="font-serif-editorial italic text-2xl -mt-2"
                    style={{ color: "#e5cc9b" }}
                  >
                    Cieca
                  </span>
                </div>
              )}
              {/* Realistic paperback binding crease & subtle directional lighting */}
              <div aria-hidden="true" className="book3d-hinge-crease" />
              <div aria-hidden="true" className="book3d-sheen" />
            </div>

            {/* BACK COVER (left 47.5% of wraparound cover) */}
            <div className="book3d-face book3d-back">
              {!imgFailed ? (
                <img
                  src={coverUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="book3d-cover-img book3d-cover-back-crop"
                />
              ) : (
                <div className="w-full h-full bg-[#091523] border border-[#e5cc9b]/40 flex items-center justify-center p-6 text-center">
                  <span
                    className="font-serif-editorial italic text-lg"
                    style={{ color: "#e5cc9b" }}
                  >
                    «Cosa posso fare adesso?»
                  </span>
                </div>
              )}
              <div aria-hidden="true" className="book3d-hinge-crease-back" />
              <div aria-hidden="true" className="book3d-sheen-back" />
            </div>

            {/* SPINE (authentic center strip of wraparound cover) */}
            <div className="book3d-face book3d-spine">
              {!imgFailed && (
                <img
                  src={coverUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="book3d-spine-img"
                />
              )}
              <div aria-hidden="true" className="book3d-spine-shade" />
            </div>

            {/* PAPER BLOCK — Crisp white 170-page edges (Top, Right, Bottom) */}
            <div aria-hidden="true" className="book3d-face book3d-pages-right" />
            <div aria-hidden="true" className="book3d-face book3d-pages-top" />
            <div aria-hidden="true" className="book3d-face book3d-pages-bottom" />
          </div>
        </button>

        {/* Subtle rotation control */}
        <div className="mt-6 flex items-center justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowBack((prev) => !prev)}
            data-testid="book-mockup-flip-btn"
            className="hero-cta-secondary border gap-2 text-xs font-medium whitespace-nowrap px-3.5 h-9"
          >
            <RotateCw
              size={14}
              aria-hidden="true"
              className={`transition-transform duration-500 ${
                showBack ? "rotate-180" : ""
              }`}
            />
            {showBack ? "Mostra fronte" : "Ruota · Mostra retro"}
          </Button>
        </div>
      </div>

      {caption && (
        <figcaption className="mt-1 text-center text-xs font-serif-editorial italic hero-muted leading-snug">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
