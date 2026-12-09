import "./landing.css";
import { Footer } from "./_components/footer";
import { Navbar } from "./_components/navbar";
import { SignedInHint } from "./_components/signed-in-hint";
import { SmoothAnchors } from "./_components/smooth-anchors";

const MarketingLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="landing min-h-full bg-background">
      {/* First, so it runs before the buttons it picks between are drawn. */}
      <SignedInHint />
      {/* Without JavaScript nothing scrolls into view, so show it all. */}
      <noscript>
        <style>{".lp-reveal{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <a
        href="#content"
        className="sr-only left-4 top-3 z-[60] rounded-md bg-background px-3 py-1.5 text-sm font-medium shadow-popover focus:not-sr-only focus:fixed"
      >
        Skip to content
      </a>
      <SmoothAnchors />
      <Navbar />
      <main
        id="content"
        className="pt-14"
      >
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default MarketingLayout;
