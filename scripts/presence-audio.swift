import Foundation
import AVFoundation
import CoreMedia

// Capture buffers never leave this process and are neither saved nor transcribed.
func report(_ value: [String: Any]) {
    if let data = try? JSONSerialization.data(withJSONObject: value, options: [.sortedKeys]) {
        FileHandle.standardOutput.write(data); FileHandle.standardOutput.write(Data([10]))
    }
}
func permissionName() -> String {
    switch AVCaptureDevice.authorizationStatus(for: .audio) {
    case .authorized: return "authorized"
    case .denied: return "denied"
    case .restricted: return "restricted"
    default: return "not-determined"
    }
}
let args = CommandLine.arguments
if args.contains("--list") {
    report(["ok": true, "permission": permissionName(), "inputs": AVCaptureDevice.devices(for: .audio).map { ["uid": $0.uniqueID, "name": $0.localizedName] }]); exit(0)
}
if args.contains("--authorize") {
    AVCaptureDevice.requestAccess(for: .audio) { granted in report(["ok": granted, "permission": permissionName()]); exit(granted ? 0 : 2) }
    RunLoop.main.run(); exit(2)
}
if args.contains("--self-test") { report(["ok": true, "mode": "level-only", "capture": false]); exit(0) }
guard args.contains("--run") || args.contains("--check") else { report(["ok": false, "code": "arguments"]); exit(2) }
// Background operation deliberately never prompts; authorization is a separate user command.
guard AVCaptureDevice.authorizationStatus(for: .audio) == .authorized else { report(["ok": false, "code": "permission"]); exit(2) }
var input: AVCaptureDevice?
if let index = args.firstIndex(of: "--device"), index + 1 < args.count {
    input = AVCaptureDevice.devices(for: .audio).first { $0.uniqueID == args[index+1] }
} else { input = AVCaptureDevice.default(for: .audio) }
guard let device = input else { report(["ok": false, "code": "input"]); exit(3) }
final class DiscardSamples: NSObject, AVCaptureAudioDataOutputSampleBufferDelegate {
    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {}
}
let session = AVCaptureSession(), output = AVCaptureAudioDataOutput(), delegate = DiscardSamples()
do {
    let source = try AVCaptureDeviceInput(device: device)
    session.beginConfiguration()
    guard session.canAddInput(source), session.canAddOutput(output) else { report(["ok": false, "code": "input"]); exit(3) }
    session.addInput(source); session.addOutput(output)
    output.setSampleBufferDelegate(delegate, queue: DispatchQueue(label: "local.observer.audio.discard"))
    session.commitConfiguration(); session.startRunning()
    var samples = 0
    let timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in
        let channels = output.connections.flatMap { $0.audioChannels }
        if let average = channels.map({ $0.averagePowerLevel }).max(), let peak = channels.map({ $0.peakHoldLevel }).max(), average.isFinite, peak.isFinite {
            report(["ok": true, "db": max(-160, min(0, average)), "peak": max(-160, min(0, peak))])
        } else { report(["ok": false, "code": "levels"]) }
        samples += 1
        if args.contains("--check") && samples >= 8 { session.stopRunning(); exit(0) }
    }
    RunLoop.main.add(timer, forMode: .common); RunLoop.main.run()
} catch { report(["ok": false, "code": "input"]); exit(3) }
