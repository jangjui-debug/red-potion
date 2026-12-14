// 붉은 물약 — 맥 '작은 줄' 창 시안(v2.22s). 스팀판 데스크톱 껍데기 연습용.
//   앱 안 web/ 폴더(게임 빌드)를 127.0.0.1 작은 서버로 띄워 WKWebView로 연다(작업자·저장이 file:// 에선 막혀서).
//   ?desk=1 이면 게임이 작은 줄로 시작하고, 'small'/'big' 알림으로 창 크기를 바꾼다. 창은 항상 위·모든 데스크톱.
import Cocoa
import WebKit
import Network

final class TinyServer {
  let root: URL; let port: NWEndpoint.Port; var listener: NWListener?
  init(root: URL, port: UInt16) { self.root = root; self.port = NWEndpoint.Port(rawValue: port)! }
  func start() throws {
    let l = try NWListener(using: .tcp, on: port)
    l.newConnectionHandler = { [weak self] c in self?.serve(c) }
    l.start(queue: .global()); listener = l
  }
  static let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json",
                      "png": "image/png", "webp": "image/webp", "jpg": "image/jpeg", "mp3": "audio/mpeg", "ogg": "audio/ogg", "wav": "audio/wav", "woff2": "font/woff2", "ttf": "font/ttf"]
  func serve(_ c: NWConnection) {
    c.start(queue: .global())
    c.receive(minimumIncompleteLength: 1, maximumLength: 65536) { data, _, _, _ in
      guard let data = data, let req = String(data: data, encoding: .utf8), let line = req.split(separator: "\r\n").first else { c.cancel(); return }
      let parts = line.split(separator: " "); var path = parts.count > 1 ? String(parts[1]) : "/"
      if let q = path.firstIndex(of: "?") { path = String(path[..<q]) }
      path = path.removingPercentEncoding ?? path
      if path == "/" { path = "/index.html" }
      let file = self.root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
      var head: String; var body = Data()
      if file.path.hasPrefix(self.root.standardizedFileURL.path), let d = try? Data(contentsOf: file) {
        body = d; let t = TinyServer.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        head = "HTTP/1.1 200 OK\r\nContent-Type: \(t)\r\nContent-Length: \(d.count)\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n"
      } else { head = "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n" }
      var out = Data(head.utf8); out.append(body)
      c.send(content: out, completion: .contentProcessed { _ in c.cancel() })
    }
  }
}

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, NSWindowDelegate {
  var win: NSWindow!; var web: WKWebView!; var server: TinyServer!
  let port: UInt16 = 47123
  func applicationDidFinishLaunching(_ n: Notification) {
    let root = Bundle.main.resourceURL!.appendingPathComponent("web")
    server = TinyServer(root: root, port: port)
    do { try server.start() } catch { NSLog("서버 실패 \(error)") }
    let cfg = WKWebViewConfiguration()
    cfg.userContentController.add(self, name: "rp")
    cfg.websiteDataStore = .default()
    win = NSWindow(contentRect: smallFrame(), styleMask: [.titled, .closable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
    win.titlebarAppearsTransparent = true; win.titleVisibility = .hidden
    win.level = .floating; win.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
    win.isMovableByWindowBackground = true; win.backgroundColor = NSColor(calibratedWhite: 0.08, alpha: 1)
    web = WKWebView(frame: win.contentView!.bounds, configuration: cfg); web.autoresizingMask = [.width, .height]
    win.contentView!.addSubview(web); win.delegate = self
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
      self.web.load(URLRequest(url: URL(string: "http://127.0.0.1:\(self.port)/index.html?desk=1")!))
    }
    win.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true)
    // 시험용: --snap 경로 초 [js] → 그 초 뒤 (js를 돌리고 2초 뒤) 창 그림을 PNG로 저장하고 끝냄
    let args = CommandLine.arguments
    if let i = args.firstIndex(of: "--snap"), args.count > i + 2, let sec = Double(args[i + 2]) {
      let path = args[i + 1], js = args.count > i + 3 ? args[i + 3] : ""
      DispatchQueue.main.asyncAfter(deadline: .now() + sec) {
        if !js.isEmpty { self.web.evaluateJavaScript(js, completionHandler: nil) }
        DispatchQueue.main.asyncAfter(deadline: .now() + (js.isEmpty ? 0 : 2.5)) {
          self.web.takeSnapshot(with: nil) { img, _ in
            if let img = img, let t = img.tiffRepresentation, let b = NSBitmapImageRep(data: t), let png = b.representation(using: .png, properties: [:]) { try? png.write(to: URL(fileURLWithPath: path)) }
            NSLog("snap frame \(self.win.frame)"); NSApp.terminate(nil)
          }
        }
      }
    }
  }
  func smallFrame() -> NSRect { let v = NSScreen.main!.visibleFrame; let w = min(980, v.width - 40); return NSRect(x: v.midX - w / 2, y: v.minY + 8, width: w, height: 112) }
  func bigFrame() -> NSRect { let v = NSScreen.main!.visibleFrame; let h = min(860, v.height - 40); return NSRect(x: v.midX - 215, y: v.minY + 8, width: 430, height: h) }
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    guard let k = m.body as? String else { return }
    win.setFrame(k == "small" ? smallFrame() : bigFrame(), display: true, animate: true)
  }
  func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
}

let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
