import Link from "next/link";

import "./site-footer.css";

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M2 12h19m-7-7 7 7-7 7" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.6c2.7 0 3.1 0 4.1.1 2.7.1 4 1.4 4.1 4.1.1 1.1.1 1.4.1 4.1s0 3.1-.1 4.1c-.1 2.7-1.4 4-4.1 4.1-1.1.1-1.4.1-4.1.1s-3.1 0-4.1-.1c-2.8-.1-4-1.4-4.1-4.1C3.6 15.1 3.6 14.7 3.6 12s0-3.1.1-4.1c.1-2.7 1.4-4 4.1-4.1 1.1-.1 1.4-.1 4.2-.1zM12 2C9.3 2 8.9 2 7.9 2.1 4.2 2.2 2.2 4.2 2.1 7.9 2 8.9 2 9.3 2 12s0 3.1.1 4.1c.2 3.7 2.2 5.7 5.8 5.8 1.1.1 1.4.1 4.1.1s3.1 0 4.1-.1c3.7-.2 5.7-2.2 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3.1-.1-4.1c-.2-3.7-2.2-5.7-5.8-5.8C15.1 2 14.7 2 12 2zm0 4.9a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2zm0 8.4a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6zm5.3-9.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z" />
    </svg>
  );
}

export function SiteFooter({
  homeHref = "/",
  sectionPrefix = "",
  showBackToTop = false,
}: {
  homeHref?: string;
  sectionPrefix?: string;
  showBackToTop?: boolean;
}) {
  return (
    <footer className="site-footer wrap bottom">
      <Link className="wordmark" href={homeHref} aria-label="Auteur Education home">
        Auteur<span>Education</span>
      </Link>
      <nav aria-label="More">
        <a href={`${sectionPrefix}#courses`}>Sample courses</a>
        <a href={`${sectionPrefix}#how`}>How it works</a>
        <a href={`${sectionPrefix}#faq`}>FAQs</a>
        <a href={`${sectionPrefix}#plans`}>Plans</a>
      </nav>
      <div className="site-footer-end">
        {showBackToTop ? (
          <a className="back" href="#top">
            Back to top <ArrowIcon />
          </a>
        ) : null}
        <span className="redes" aria-hidden="true">
          <span>
            <InstagramIcon />
          </span>
        </span>
      </div>
    </footer>
  );
}
