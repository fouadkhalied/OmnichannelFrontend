(function () {
  const API_BASE = window.MockDataWidgetConfig?.apiBase || "";

  function createWidget(config) {
    const root = document.createElement("div");
    root.style.position = "fixed";
    root.style.bottom = "20px";
    root.style.right = "20px";
    root.style.width = "320px";
    root.style.maxWidth = "90vw";
    root.style.height = "420px";
    root.style.borderRadius = "12px";
    root.style.boxShadow = "0 8px 30px rgba(0,0,0,0.18)";
    root.style.overflow = "hidden";
    root.style.background = "#fff";
    root.style.zIndex = "2147483647";

    const header = document.createElement("div");
    header.style.padding = "10px 12px";
    header.style.fontFamily = "system-ui, sans-serif";
    header.style.background = "#111827";
    header.style.color = "#fff";
    header.textContent = config.title || "Chat with us";

    const body = document.createElement("div");
    body.style.display = "flex";
    body.style.flexDirection = "column";
    body.style.height = "calc(100% - 44px)";

    const messages = document.createElement("div");
    messages.style.flex = "1";
    messages.style.padding = "10px";
    messages.style.overflowY = "auto";

    const inputWrap = document.createElement("div");
    inputWrap.style.display = "flex";
    inputWrap.style.flexDirection = "column";
    inputWrap.style.borderTop = "1px solid #e5e7eb";

    const controlsRow = document.createElement("div");
    controlsRow.style.display = "flex";
    controlsRow.style.gap = "8px";
    controlsRow.style.padding = "8px 10px 0 10px";

    const imageInput = document.createElement("input");
    imageInput.type = "file";
    imageInput.accept = "image/*";
    imageInput.style.fontSize = "11px";
    imageInput.style.maxWidth = "140px";

    const audioInput = document.createElement("input");
    audioInput.type = "file";
    audioInput.accept = "audio/*";
    audioInput.style.fontSize = "11px";
    audioInput.style.maxWidth = "140px";

    const input = document.createElement("input");
    input.placeholder = "Type your message...";
    input.style.flex = "1";
    input.style.border = "none";
    input.style.padding = "10px";
    input.style.outline = "none";

    const send = document.createElement("button");
    send.textContent = "Send";
    send.style.border = "none";
    send.style.padding = "0 12px";
    send.style.cursor = "pointer";

    function appendMessage(text, from) {
      const row = document.createElement("div");
      row.style.margin = "6px 0";
      row.style.fontFamily = "system-ui, sans-serif";
      row.style.fontSize = "13px";
      row.style.textAlign = from === "user" ? "right" : "left";
      row.textContent = text;
      messages.appendChild(row);
      messages.scrollTop = messages.scrollHeight;
    }

    async function sendMessage() {
      const value = input.value.trim();
      const imageFile = imageInput.files?.[0] || null;
      const audioFile = audioInput.files?.[0] || null;
      if (!value && !imageFile && !audioFile) return;
      appendMessage(value, "user");
      input.value = "";

      const toBase64 = function (file) {
        return new Promise(function (resolve, reject) {
          const reader = new FileReader();
          reader.onload = function () {
            const result = String(reader.result || "");
            const commaIndex = result.indexOf(",");
            resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      };

      const payload = {
        message: value || "media_message",
        sessionId: config.sessionId,
        identity: config.identity || null,
        pageContext: {
          url: window.location.href,
          title: document.title,
        },
      };

      if (imageFile) {
        payload.image = {
          base64: await toBase64(imageFile),
          mimeType: imageFile.type || null,
          caption: value || null,
        };
      }
      if (audioFile) {
        payload.audio = {
          base64: await toBase64(audioFile),
          mimeType: audioFile.type || null,
        };
      }

      try {
        const res = await fetch(`${API_BASE}/api/widget/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        appendMessage(data.reply || "Thanks! We got your message.", "bot");
      } catch (err) {
        appendMessage("Unable to send message right now.", "bot");
      }

      imageInput.value = "";
      audioInput.value = "";
    }

    send.onclick = sendMessage;
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") sendMessage();
    });

    controlsRow.appendChild(imageInput);
    controlsRow.appendChild(audioInput);

    const composeRow = document.createElement("div");
    composeRow.style.display = "flex";
    composeRow.style.borderTop = "1px solid #f3f4f6";
    composeRow.appendChild(input);
    composeRow.appendChild(send);

    inputWrap.appendChild(controlsRow);
    inputWrap.appendChild(composeRow);
    body.appendChild(messages);
    body.appendChild(inputWrap);
    root.appendChild(header);
    root.appendChild(body);
    document.body.appendChild(root);

    if (config.proactive?.enabled) {
      var dwellMs = Number(config.proactive.timeOnPageMs || 12000);
      setTimeout(function () {
        appendMessage(config.proactive.message || "Need help choosing the right product?", "bot");
      }, dwellMs);
    }
  }

  window.MockDataChatWidget = {
    init: function (config) {
      createWidget(config || {});
    },
  };
})();
