// Works out how each portrait sits in its circle, so every face is the same size with the eyes at the same height.
//   swift tools/portrait_frames.swift <pictures…>
// A picture saved by the members' form ends in "(1234abcd).jpg"; its frame goes into src/content/portrait-frames.json under that code.
// Any other picture is only printed, for cropping by hand. A frame is [left, top, side], all as parts of the picture's width. Needs a Mac.
import AppKit
import Vision

let faceShare = 0.46, eyeLine = 0.45 // the face is 46% of the circle's width, the eyes 45% of the way down
let store = URL(fileURLWithPath: "src/content/portrait-frames.json")
var frames = (try? JSONSerialization.jsonObject(with: Data(contentsOf: store)) as? [String: [Double]]) ?? [:]
for file in CommandLine.arguments.dropFirst() {
  let name = (file as NSString).lastPathComponent
  guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: file) as CFURL, nil), let raw = CGImageSourceCreateImageAtIndex(source, 0, nil) else { print("cannot open \(name)"); continue }
  let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any]
  let turn = CGImagePropertyOrientation(rawValue: (props?[kCGImagePropertyOrientation] as? UInt32) ?? 1) ?? .up
  let sideways = turn.rawValue > 4, W = Double(sideways ? raw.height : raw.width), H = Double(sideways ? raw.width : raw.height)
  let request = VNDetectFaceLandmarksRequest(); try VNImageRequestHandler(cgImage: raw, orientation: turn).perform([request])
  guard let face = (request.results ?? []).max(by: { $0.boundingBox.width < $1.boundingBox.width }), let a = face.landmarks?.leftEye, let b = face.landmarks?.rightEye else { print("no face found in \(name)"); continue }
  let eyes = [a, b].map { eye -> CGPoint in let p = eye.pointsInImage(imageSize: CGSize(width: W, height: H)); return CGPoint(x: p.map(\.x).reduce(0, +) / CGFloat(p.count), y: CGFloat(H) - p.map(\.y).reduce(0, +) / CGFloat(p.count)) }
  let side = min(face.boundingBox.width * W / faceShare, W, H), eyeY = Double(eyes[0].y + eyes[1].y) / 2
  let left = min(max(Double(face.boundingBox.midX * 0.6) * W + Double(eyes[0].x + eyes[1].x) * 0.2 - side / 2, 0), W - side), top = min(max(eyeY - eyeLine * side, 0), H - side)
  let frame = [left, top, side].map { ($0 / W * 1000).rounded() / 1000 }
  print(name, frame, "\(Int(side)) px" + (side < 400 ? ": small, ask for a larger copy" : ""))
  if let code = name.range(of: #"\([0-9a-f]{8}\)\.\w+$"#, options: .regularExpression) { frames[String(name[code].dropFirst().prefix(8))] = frame }
}
let lines = frames.keys.sorted().map { "  \"\($0)\": [\(frames[$0]!.map { String($0) }.joined(separator: ", "))]" }
try "{\n\(lines.joined(separator: ",\n"))\n}\n".write(to: store, atomically: true, encoding: .utf8)
