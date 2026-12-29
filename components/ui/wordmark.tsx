export function Wordmark({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className={`sign flex items-center gap-2.5 text-2xl ${inverted ? "text-white" : "text-ink"}`}>
      <svg viewBox="0 0 30 20" className="h-5 w-[30px] outline outline-white" aria-hidden="true">
        <path d="M0 0h30v20H0z" fill="#fcd116" />
        <path d="M0 0h20L0 20z" fill="#009543" />
        <path d="M30 20H10L30 0z" fill="#dc241f" />
      </svg>
      Agrilink
    </span>
  );
}
