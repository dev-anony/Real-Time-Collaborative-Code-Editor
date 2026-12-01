import { Link } from "react-router-dom";

function HomePage() {
  return (
    <main className="page">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__content">
          <p className="eyebrow">Real-time collaborative code editor</p>
          <h1 id="hero-title">Code, run, save, and collaborate in one workspace.</h1>
          <p className="hero__description">
            Write, share, and run code together with live collaboration, version
            history, and usage insights.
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

        <aside className="hero-card" aria-label="Workspace capabilities">
          <div className="hero-card__header">
            <span className="status-dot" aria-hidden="true" />
            <span>Workspace ready</span>
          </div>
          <dl className="hero-card__stats">
            <div>
              <dt>Collaboration</dt>
              <dd>Live shared editing</dd>
            </div>
            <div>
              <dt>Execution</dt>
              <dd>JS / Python / C++</dd>
            </div>
            <div>
              <dt>History</dt>
              <dd>Saved versions</dd>
            </div>
            <div>
              <dt>Sharing</dt>
              <dd>Invite collaborators</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="feature-grid" aria-label="Workspace highlights">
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
          <h2>Organized workspace</h2>
          <p>Keep shared code, saved versions, and execution results in one place.</p>
        </article>
      </section>
    </main>
  );
}

export default HomePage;
