import emptyArt from '../assets/images/empty-state.svg';

// Friendly "nothing here" panel with an optional action. Used by every list page.
export default function EmptyState({ children, action }) {
  return (
    <div className="panel text-center py-5">
      <img src={emptyArt} alt="" width="120" height="90" loading="lazy" className="mb-3 empty-art" />
      <p className="mb-2">{children}</p>
      {action}
    </div>
  );
}
