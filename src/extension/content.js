// Extension content script. Runs inside the target tab. Owns the element
// model and the DOM actions. Writes results back to window.__hermes_companion
// so the companion service can relay them to the popup.

(function () {
  const store = window.__hermes_companion = {
    last: null,
    history: [],
  };

  // Lightweight element extraction: buttons, links, inputs, textareas, and
  // headings. Enough to drive a page without a full accessibility tree.
  const selectors = [
    'button',
    'a[href]',
    'input:not([type=hidden])',
    'textarea',
    'select',
    'h1,h2,h3',
  ];

  function bbox(el) {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
    };
  }

  function readElements() {
    const elements = [];
    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        elements.push({
          id: el.id || '',
          tag: el.tagName.toLowerCase(),
          role: el.getAttribute('role') || el.tagName.toLowerCase(),
          text: (el.textContent || '').trim().slice(0, 200),
          href: el.getAttribute('href') || '',
          value: el.value || el.textContent || '',
          bbox,
        });
      });
    });
    store.last = elements;
    store.history.push({ ts: Date.now(), count: elements.length });
    return elements;
  }

  function act(action, target, value) {
    const node = document.getElementById(target);
    const el = node || document.querySelector(target);
    let result;
    if (!el) {
      result = { status: 'error', message: `no element #${target}` };
    } else if (action === 'click') {
      el.click();
      result = { status: 'ok', executed: 'click', target };
    } else if (action === 'type') {
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      result = { status: 'ok', executed: 'type', target, value };
    } else if (action === 'scroll') {
      window.scrollBy({ top: value, behavior: 'auto' });
      result = { status: 'ok', executed: 'scroll', target, value };
    } else if (action === 'press' || action === 'focus') {
      el.focus();
      result = { status: 'ok', executed: action, target };
    } else {
      result = { status: 'error', message: `unknown action ${action}` };
    }
    store.last = result;
    store.history.push({ ts: Date.now(), action, target });
    return result;
  }

  // Message listener for commands from the extension background bridge.
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== 'companion-action') return;
    const result =
      msg.action === 'elements'
        ? readElements()
        : act(msg.action, msg.target, msg.value);
    store.last = result;
    sendResponse(result);
    return true;
  });

  readElements();
})();
