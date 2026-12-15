// Controlled search box. The page owns the text; usePagedQuery debounces it before calling the API.
export default function SearchInput({ value, onChange, placeholder, maxWidth = 320 }) {
  return (
    <input
      type="search"
      className="form-control"
      style={{ maxWidth }}
      placeholder={placeholder}
      aria-label={placeholder}
      maxLength={100}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
