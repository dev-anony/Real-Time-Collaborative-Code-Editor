function FormCard({ eyebrow, title, description, children, footer }) {
  return (
    <section className="form-card" aria-labelledby="form-card-title">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1 id="form-card-title">{title}</h1>
      {description ? <p className="form-card__description">{description}</p> : null}
      {children}
      {footer ? <div className="form-card__footer">{footer}</div> : null}
    </section>
  );
}

export default FormCard;
