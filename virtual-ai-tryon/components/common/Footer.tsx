import Link from "next/link";
import CurrentYear from "@/components/common/CurrentYear";

export default function Footer() {
  return (
    <footer className="footer">
      {/* TOP CTA STRIP */}
      <div className="footer-cta">
        <div className="footer-cta-container">
          <h2>Your wardrobe, reimagined.</h2>

          <Link href="/explore" className="footer-cta-link">
            Explore Collection
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>

      {/* MAIN FOOTER */}
      <div className="footer-container">
        <div className="footer-main">
          {/* BRAND */}
          <div className="footer-brand">
            <span className="footer-eyebrow">THE FUTURE OF PERSONAL STYLE</span>

            <Link href="/" className="footer-logo" aria-label="Virtual AI home">
              VIRTUAL <span>AI</span>
            </Link>

            <p className="footer-description">
              Fashion meets technology. Discover your style, experiment with new
              looks, and experience a more confident way to shop.
            </p>
          </div>

          {/* DISCOVER */}
          <nav className="footer-links" aria-label="Explore">
            <span className="footer-nav-label">EXPLORE</span>
            <h3>Discover</h3>

            <Link href="/">Home</Link>
            <Link href="/explore">Explore Collection</Link>
            <Link href="/about">About Us</Link>
            <Link href="/wishlist">Wishlist</Link>
          </nav>

          {/* ACCOUNT */}
          <nav className="footer-links" aria-label="Your account">
            <span className="footer-nav-label">YOUR SPACE</span>
            <h3>Account</h3>

            <Link href="/login">Login</Link>
            <Link href="/wishlist">Saved Items</Link>
          </nav>
        </div>

        {/* OVERSIZED BRAND WATERMARK */}
        <div className="footer-watermark" aria-hidden="true">
          VIRTUAL AI
        </div>

        {/* BOTTOM BAR */}
        <div className="footer-bottom">
          <div className="footer-copyright">
            <span className="footer-brand-mark" aria-hidden="true">
              V
            </span>

            <p>
              © <CurrentYear /> Virtual AI Try-On Studio.
              <span> All rights reserved.</span>
            </p>
          </div>

          <p className="footer-bottom-note">MADE FOR A NEW WAY TO SEE STYLE.</p>
        </div>
      </div>
    </footer>
  );
}
