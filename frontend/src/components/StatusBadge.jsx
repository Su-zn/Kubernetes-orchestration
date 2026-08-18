const stateClass = (state) => `badge badge--${state.toLowerCase()}`;

export default function StatusBadge({ state }) {
  return (
    <span className={stateClass(state)}>
      <span className="badge__dot" />
      {state}
    </span>
  );
}