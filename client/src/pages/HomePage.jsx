import { Link } from "react-router-dom";

function HomePage() {
  return (
    <main className="page">
      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow">Phase 1</p>
        <h1 id="hero-title">Code together, without leaving the browser.</h1>
        <p className="hero__description">
          A focused workspace for writing, saving, and eventually collaborating
          on code in real time.
        </p>
        <Link className="button" to="/editor">
          Open editor
        </Link>
      </section>
    </main>
  );
}

export default HomePage;
