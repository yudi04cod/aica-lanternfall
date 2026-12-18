// Keyboard controls. Mouse lives on the card elements themselves;
// these keys mirror every button so the whole match is playable either way.

export function attachKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') handlers.onSelectIndex(Number(key) - 1);
    else if (key === 'enter') { event.preventDefault(); handlers.onPlaySelected(); }
    else if (key === ' ') { event.preventDefault(); handlers.onEndTurn(); }
    else if (key === 'r') handlers.onRestart();
    else if (key === 'h' || key === '?') handlers.onToggleHelp();
    else if (key === 'm') handlers.onToggleSound();
    else if (key === 'escape') handlers.onEscape();
  });
}
