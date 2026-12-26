const FRAME_NAME = "download-frame";

// Downloads start in a hidden frame, so the page and its uploads go on
const getFrame = () => {
  const existing = document.querySelector(`iframe[name="${FRAME_NAME}"]`);
  if (existing) return existing;
  const frame = document.createElement("iframe");
  frame.name = FRAME_NAME;
  frame.title = "Downloads";
  frame.hidden = true;
  document.body.append(frame);
  return frame;
};

export const startDownload = (url) => {
  getFrame().src = url;
};

// A form instead of a link, because many ids don't fit in an address
export const startZipDownload = (ids) => {
  getFrame();
  const form = document.createElement("form");
  form.method = "post";
  form.action = `${import.meta.env.VITE_BASE_URL || ""}/api/items/zip`;
  form.target = FRAME_NAME;
  form.hidden = true;
  const input = document.createElement("input");
  input.name = "items";
  input.value = JSON.stringify(ids);
  form.append(input);
  document.body.append(form);
  form.submit();
  form.remove();
};
