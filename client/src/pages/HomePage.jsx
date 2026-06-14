import { Link } from "react-router-dom";

function HomePage() {
  return (
    <main className="page">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__content">
          <p className="eyebrow">Real-time collaborative code editor</p>
          <h1 id="hero-title">Code, run, save, and collaborate in one workspace.</h1>
          <p className="hero__description">
            A full-stack interview project with Monaco editing, authenticated
            Socket.IO rooms, multi-language execution, MySQL history, analytics,
            and an optional Upstash Redis scaling seam.
          </p>
          <div className="hero__actions">
            <Link className="button" to="/editor">
              Open editor
            </Link>
            <Link className="button button--secondary" to="/login">
              Sign in
            </Link>
          </div>
        </div>

        <aside className="hero-card" aria-label="Project capabilities">
          <div className="hero-card__header">
            <span className="status-dot" aria-hidden="true" />
            <span>Local mode ready</span>
          </div>
          <dl className="hero-card__stats">
            <div>
              <dt>Realtime</dt>
              <dd>Socket.IO rooms</dd>
            </div>
            <div>
              <dt>Execution</dt>
              <dd>JS / Python / C++</dd>
            </div>
            <div>
              <dt>Storage</dt>
              <dd>MySQL history</dd>
            </div>
            <div>
              <dt>Scaling</dt>
              <dd>Upstash-ready</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="feature-grid" aria-label="Project highlights">
        <article className="feature-card">
          <span>01</span>
          <h2>Collaborative editing</h2>
          <p>Presence, cursor sync, and server-ordered document operations.</p>
        </article>
        <article className="feature-card">
          <span>02</span>
          <h2>Safe execution path</h2>
          <p>Language runners with size, timeout, output, and history controls.</p>
        </article>
        <article className="feature-card">
          <span>03</span>
          <h2>Interview-ready design</h2>
          <p>Documented tradeoffs for OT, Redis scaling, and sandbox hardening.</p>
        </article>
      </section>
    </main>
  );
}

export default HomePage;
