function FormField({
  id,
  label,
  error,
  hint,
  className = "",
  ...inputProps
}) {
  const descriptionIds = [
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`form-field ${className}`.trim()}>
      <label className="form-field__label" htmlFor={id}>
        {label}
      </label>
      <input
        {...inputProps}
        className="form-field__input"
        id={id}
        aria-describedby={descriptionIds || undefined}
        aria-invalid={Boolean(error)}
      />
      {hint ? (
        <span className="form-field__hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="form-field__error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export default FormField;
