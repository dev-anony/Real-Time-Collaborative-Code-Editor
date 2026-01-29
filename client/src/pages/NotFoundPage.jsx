import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <main className="page">
      <section className="panel" aria-labelledby="not-found-title">
        <p className="eyebrow">404</p>
        <h1 id="not-found-title">This page does not exist.</h1>
        <Link className="text-link" to="/">
          Return home
        </Link>
      </section>
    </main>
  );
}

export default NotFoundPage;
