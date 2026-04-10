const WS_PORT = 3056;

let ws: WebSocket | null = null;
let reconnectTimer: number | null = null;

function connect() {
  ws = new WebSocket(`ws://localhost:${WS_PORT}`);

  ws.onopen = () => {
    ws!.send(JSON.stringify({ type: 'plugin-connected' }));
    updateStatus('connected', `Connected to port ${WS_PORT}`);
  };

  ws.onclose = () => {
    updateStatus('disconnected', 'Disconnected');
    reconnectTimer = window.setTimeout(connect, 3000);
  };

  ws.onerror = () => {
    ws?.close();
  };

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    parent.postMessage({ pluginMessage: msg }, '*');
  };
}

function updateStatus(state: 'connected' | 'disconnected', text: string) {
  const el = document.getElementById('status');
  if (el) {
    el.textContent = text;
    el.className = `status ${state}`;
  }
}

connect();

window.onmessage = (event) => {
  const msg = event.data.pluginMessage;
  if (msg && ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
};
