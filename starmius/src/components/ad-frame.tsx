/**
 * Runs HTML ad code (from an ad network or an advertiser) in an isolated frame.
 * "sandbox" without allow-same-origin means the code cannot read Starmius cookies, storage or pages, and cannot
 * send the visitor away from the site. Scripts and pop-up links still work, so most banner embed codes display.
 */
export function AdFrame({ html, height, title }: { html: string; height: number; title: string }) {
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}body{display:flex;justify-content:center}</style></head><body>${html}</body></html>`;
  return (
    <iframe
      title={`Advertisement: ${title}`}
      srcDoc={doc}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
      loading="lazy"
      scrolling="no"
      className="block w-full border-0"
      style={{ height }}
    />
  );
}
