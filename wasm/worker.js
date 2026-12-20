import { fcitxReady } from "./Fcitx5.js";
const readyPromise = fcitxReady;
let rimeLoaded = false;
function respond(data, requestId, transfer) {
  globalThis.postMessage({ ...data, requestId }, transfer || []);
}
function notify(data) {
  globalThis.postMessage(data);
}
function copyDir(path, requestId) {
  return globalThis.fcitx.traverseAsync(
    (path2) => respond({ type: "MKDIR", data: path2 }, requestId),
    (path2) => {
      const { buffer } = globalThis.fcitx.Module.FS.readFile(path2);
      respond({
        type: "WRITE_FILE",
        data: {
          path: path2,
          buffer
        }
      }, requestId, [buffer]);
    },
    void 0
  )(path);
}
globalThis.onmessage = async ({ data }) => {
  await readyPromise;
  const { requestId } = data;
  switch (data.type) {
    case "MKDIR":
      globalThis.fcitx.Module.FS.mkdirTree(data.data);
      break;
    case "WRITE_FILE":
      globalThis.fcitx.Module.FS.mkdirTree(data.data.path.slice(0, data.data.path.lastIndexOf("/")));
      globalThis.fcitx.Module.FS.writeFile(data.data.path, new Uint8Array(data.data.buffer));
      break;
    case "DEPLOY":
      if (!rimeLoaded) {
        globalThis.fcitx.setNotificationCallback((name, icon, body, timeout, tipId) => {
          notify({
            type: "NOTIFY",
            data: { name, icon, body, timeout, tipId }
          });
        });
        globalThis.fcitx.enable();
        rimeLoaded = true;
      }
      globalThis.fcitx.setConfig("fcitx://config/addon/rime/deploy", {});
      await copyDir("/home/web_user/.local/share/fcitx5/rime/build", requestId);
      globalThis.fcitx.rmR("/usr/share/rime-data");
      globalThis.fcitx.rmR("/home/web_user/.local");
      break;
    case "ZIP": {
      const buffer = await globalThis.fcitx.zip(data.data);
      respond({ type: "ZIP_BUFFER", data: buffer }, requestId, [buffer]);
      break;
    }
  }
  respond({ type: "DONE" }, requestId);
};
