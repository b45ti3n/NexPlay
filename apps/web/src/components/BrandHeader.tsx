type BrandHeaderProps = {
  status: string;
  attention?: boolean;
};

export function BrandHeader({ status, attention = false }: BrandHeaderProps) {
  return (
    <header className="brand-header">
      <a className="wordmark" href="/">
        NexPlay
      </a>
      <span
        className={`connection-status${attention ? " is-attention" : ""}`}
        role="status"
      >
        <span aria-hidden="true">{attention ? "!" : "●"}</span>
        {status}
      </span>
    </header>
  );
}
