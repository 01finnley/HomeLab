import Foundation
import AVFoundation
import CoreImage
import CoreMedia

func report(_ value: [String: Any]) {
    if let data = try? JSONSerialization.data(withJSONObject: value, options: [.sortedKeys]) {
        FileHandle.standardOutput.write(data); FileHandle.standardOutput.write(Data([10]))
    }
}
func permissionName() -> String {
    switch AVCaptureDevice.authorizationStatus(for: .video) {
    case .authorized: return "authorized"
    case .denied: return "denied"
    case .restricted: return "restricted"
    default: return "not-determined"
    }
}
func cameras() -> [AVCaptureDevice] {
    // Compatible with the macOS 12 minimum; includes external USB/UVC cameras.
    return AVCaptureDevice.devices(for: .video)
}
let args = CommandLine.arguments
let requestedFPS: Double = { if let i = args.firstIndex(of: "--fps"), i+1 < args.count, let n = Double(args[i+1]) { return max(1, min(8, n)) }; return 5 }()
if args.contains("--list") { report(["ok": true, "permission": permissionName(), "cameras": cameras().map { ["uid": $0.uniqueID, "name": $0.localizedName] }]); exit(0) }
if args.contains("--authorize") {
    AVCaptureDevice.requestAccess(for: .video) { granted in report(["ok": granted, "permission": permissionName()]); exit(granted ? 0 : 2) }
    RunLoop.main.run(); exit(2)
}
if args.contains("--self-test") { report(["ok": true, "capture": false]); exit(0) }
guard args.contains("--run") || args.contains("--check"), let index = args.firstIndex(of: "--device"), index+1 < args.count else { report(["ok": false, "code": "device-required"]); exit(2) }
guard AVCaptureDevice.authorizationStatus(for: .video) == .authorized else { report(["ok": false, "code": "permission"]); exit(2) }
guard let device = cameras().first(where: { $0.uniqueID == args[index+1] }) else { report(["ok": false, "code": "input"]); exit(3) }
final class Frames: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    let context = CIContext(options: [.cacheIntermediates: false])
    var last = Date.distantPast
    var sequence = 0
    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard Date().timeIntervalSince(last) >= (1.0/requestedFPS)*0.95, let buffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        last = Date(); sequence += 1
        let image = CIImage(cvPixelBuffer: buffer)
        let scale = min(1.0, 1280.0 / max(image.extent.width, image.extent.height))
        let scaled = image.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
        guard let data = context.jpegRepresentation(of: scaled, colorSpace: CGColorSpaceCreateDeviceRGB(), options: [kCGImageDestinationLossyCompressionQuality as CIImageRepresentationOption: 0.72]), data.count <= 2_097_152 else { report(["ok": false, "code": "frame"]); return }
        if args.contains("--check") { report(["ok": true, "width": Int(scaled.extent.width), "height": Int(scaled.extent.height), "bytes": data.count, "saved": false]); exit(0) }
        report(["ok": true, "sequence": sequence, "jpeg": data.base64EncodedString()])
    }
}
let session = AVCaptureSession(), output = AVCaptureVideoDataOutput(), delegate = Frames()
do {
    let input = try AVCaptureDeviceInput(device: device)
    session.beginConfiguration(); if session.canSetSessionPreset(.hd1280x720) { session.sessionPreset = .hd1280x720 }
    guard session.canAddInput(input), session.canAddOutput(output) else { report(["ok": false, "code": "input"]); exit(3) }
    session.addInput(input); session.addOutput(output)
    output.alwaysDiscardsLateVideoFrames = true
    output.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
    output.setSampleBufferDelegate(delegate, queue: DispatchQueue(label: "local.observer.usb.frames"))
    session.commitConfiguration(); session.startRunning()
    if args.contains("--check") { DispatchQueue.main.asyncAfter(deadline: .now()+12) { report(["ok": false, "code": "timeout"]); exit(4) } }
    RunLoop.main.run()
} catch { report(["ok": false, "code": "input"]); exit(3) }
