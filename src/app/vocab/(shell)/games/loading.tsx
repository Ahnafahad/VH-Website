const SK = 'var(--color-lx-border)';
const SK_CARD = 'var(--color-lx-surface)';

export default function GamesHubLoading() {
  return (
    <div className="px-5 pt-10 pb-16 md:px-8 md:pt-12 md:max-w-2xl md:mx-auto md:w-full">
      <div style={{ width: 90, height: 32, borderRadius: 8, marginBottom: 24, background: SK, animation: 'lx-pulse 1.6s ease-in-out infinite' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            style={{
              height: 138, borderRadius: 20,
              background: SK_CARD,
              border: '1px solid var(--color-lx-border)',
              animation: 'lx-pulse 1.6s ease-in-out infinite',
              animationDelay: `${i * 80}ms`,
            }}
          />
        ))}
      </div>
      <style>{`
        @keyframes lx-pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.45; }
        }
      `}</style>
    </div>
  );
}
