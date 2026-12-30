// A small key in the corner of a tool that has no menu of its own. It leads back to the list of tools.
(() => {
  const root = new URL('../../', document.currentScript.src).href, host = document.createElement('div'); host.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9000';
  host.attachShadow({ mode: 'open' }).innerHTML = `<style>
    a { display: flex; align-items: center; gap: 9px; height: 46px; padding: 0 16px 0 7px; border-radius: 14px; background: #14206b; color: #fff; font: 700 15px/1 "Anek Latin", system-ui, sans-serif; text-decoration: none; box-shadow: 0 5px 0 #060b2f; transition: transform .16s, box-shadow .16s; -webkit-tap-highlight-color: transparent; }
    a:hover { transform: translateY(-2px); box-shadow: 0 7px 0 #060b2f; } a:active { transform: translateY(4px); box-shadow: 0 1px 0 #060b2f; } a:focus-visible { outline: 3px solid #ffc916; outline-offset: 3px; } img { width: 34px; height: 34px; display: block; }
    @media (max-width: 700px) { a { padding: 0 6px; } span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } } @media print { a { display: none; } } @media (prefers-reduced-motion: reduce) { a { transition: none; } }
  </style><a href="${root}tools.html"><img src="${root}assets/img/techtalk.webp" alt=""><span>All tools</span></a>`;
  document.body.append(host);
})();
