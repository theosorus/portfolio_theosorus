import "./App.css";
import { useCallback, useEffect, useState } from "react";
import NavBar from "./components/NavBar";
import Projects from "./components/ProjectsPage";
import AboutMe from "./components/AboutMe";
import LandPage from "./components/LandPage";
import Career from "./components/Career";
import Footer from "./components/Footer";
import Backdrop from "./components/Backdrop";
import Shell from "./components/Shell";
import { isTypingTarget } from "./lib/scroll";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Analytics } from "@vercel/analytics/react"
// import Skills from "./components/Skills";

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    gsap: typeof gsap;
    ScrollTrigger: typeof ScrollTrigger;
  }
}

// Exposed for debugging from the browser console; no code reads these.
// Guarded because the prerender step evaluates this module under Node.
if (typeof window !== 'undefined') {
  window.gsap = gsap;
  window.ScrollTrigger = ScrollTrigger;
}

function App() {
  const [shellOpen, setShellOpen] = useState(false);
  const toggleShell = useCallback(() => setShellOpen((open) => !open), []);
  const closeShell = useCallback(() => setShellOpen(false), []);

  // "S" opens or closes the shell, as in portfolio_v2 (not while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || isTypingTarget(e.target)) return;
      // Not under a modal (the legal notice).
      if (document.querySelector('dialog[open]')) return;
      if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        toggleShell();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleShell]);

  return (

    <>
    <Analytics />
    <Backdrop />
    {/* No background here: the backdrop's crosses show through from behind. */}
    <main className="flex flex-col items-center pt-14">
      <NavBar shellOpen={shellOpen} onToggleShell={toggleShell} />
      <LandPage />
      <AboutMe />
      <Career />
      <Projects />
      <Footer />
    </main>
    {shellOpen && <Shell onClose={closeShell} />}
    </>
  );
}

export default App;
