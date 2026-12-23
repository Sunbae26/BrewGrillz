import { useEffect, useState } from "react";
import MoCoLink from "../../motion/MoCoLink";
import { trackingEnabled, getConsent, acceptTracking, declineTracking } from "../../lib/analytics.js";

/* Small cookie notice. Visitor tracking (Google Analytics, Clarity, Meta Pixel) only starts after "Accept". */
export default function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!trackingEnabled) return;
    if (!getConsent()) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener("bgz-consent-reset", reopen);
    return () => window.removeEventListener("bgz-consent-reset", reopen);
  }, []);

  if (!open) return null;
  return (
    <div className="cookie" role="dialog" aria-live="polite" aria-label="Cookies">
      <p>
        We use cookies to see how people use our site and how our Facebook and Instagram ads perform. We never sell your data.{" "}
        <MoCoLink to="/privacy">Privacy policy</MoCoLink>
      </p>
      <div className="cookie__actions">
        <button type="button" className="cookie__btn cookie__btn--ghost" onClick={() => { declineTracking(); setOpen(false); }}>No thanks</button>
        <button type="button" className="cookie__btn" onClick={() => { acceptTracking(); setOpen(false); }}>Accept</button>
      </div>
    </div>
  );
}
