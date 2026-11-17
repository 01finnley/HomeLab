import Foundation
import Vision
import ImageIO
import CoreGraphics
import CoreImage

// One bounded JPEG on stdin, one anonymous result on stdout. No network or image files.
func report(_ value: [String: Any]) {
    if let data = try? JSONSerialization.data(withJSONObject: value, options: [.sortedKeys]) {
        FileHandle.standardOutput.write(data)
    }
}
do {
    let data = FileHandle.standardInput.readData(ofLength: 2_097_153)
    guard data.count <= 2_097_152,
          let source = CGImageSourceCreateWithData(data as CFData, nil),
          let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
          let width = properties[kCGImagePropertyPixelWidth] as? Int,
          let height = properties[kCGImagePropertyPixelHeight] as? Int,
          width >= 64, height >= 64, width <= 4096, height <= 4096,
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
        report(["ok": false, "code": "image"]); exit(1)
    }
    var pixels = [UInt8](repeating: 0, count: 32 * 32)
    let rendered = pixels.withUnsafeMutableBytes { ptr -> Bool in
        guard let context = CGContext(data: ptr.baseAddress, width: 32, height: 32,
          bitsPerComponent: 8, bytesPerRow: 32, space: CGColorSpaceCreateDeviceGray(),
          bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return false }
        context.draw(image, in: CGRect(x: 0, y: 0, width: 32, height: 32)); return true
    }
    guard rendered else { report(["ok": false, "code": "image"]); exit(1) }
    let mean = pixels.reduce(0.0) { $0 + Double($1) / 255.0 } / Double(pixels.count)
    let variance = pixels.reduce(0.0) { $0 + pow(Double($1) / 255.0 - mean, 2) } / Double(pixels.count)
    let orientation = CGImagePropertyOrientation(rawValue: (properties[kCGImagePropertyOrientation] as? UInt32) ?? 1) ?? .up
    var bestBoxes: [[String: Any]] = []
    var bestConfidence = 0.0
    var bestCount = 0
    var method = "upper-body"
    func inspect(_ candidate: CGImage) throws {
        let human = VNDetectHumanRectanglesRequest()
        human.upperBodyOnly = true // Seated people do not need to move.
        let pose = VNDetectHumanBodyPoseRequest()
        try VNImageRequestHandler(cgImage: candidate, orientation: orientation, options: [:]).perform([human, pose])
        let observations = human.results ?? []
        var boxes: [[String: Any]] = observations.sorted { $0.confidence > $1.confidence }.prefix(8).map {
            ["x": Double($0.boundingBox.minX), "y": Double($0.boundingBox.minY), "width": Double($0.boundingBox.width), "height": Double($0.boundingBox.height), "confidence": Double($0.confidence)]
        }
        var confidence = observations.map { Double($0.confidence) }.max() ?? 0
        var count = observations.filter { $0.confidence >= 0.5 }.count
        // A face or isolated joint is insufficient: require a coherent torso and at least four joints.
        for observation in pose.results ?? [] {
            guard let points = try? observation.recognizedPoints(.all) else { continue }
            let torso: [VNHumanBodyPoseObservation.JointName] = [.neck, .root, .leftShoulder, .rightShoulder, .leftHip, .rightHip]
            let visible = points.values.filter { $0.confidence >= 0.45 }
            guard visible.count >= 4, torso.filter({ (points[$0]?.confidence ?? 0) >= 0.45 }).count >= 3 else { continue }
            let score = visible.reduce(0.0) { $0 + Double($1.confidence) } / Double(visible.count)
            guard score >= 0.55 else { continue }
            let upper = [VNHumanBodyPoseObservation.JointName.nose, .neck, .leftShoulder, .rightShoulder, .leftElbow, .rightElbow, .root, .leftHip, .rightHip].compactMap { points[$0] }.filter { $0.confidence >= 0.45 }
            guard let minX = upper.map({ $0.location.x }).min(), let maxX = upper.map({ $0.location.x }).max(), let minY = upper.map({ $0.location.y }).min(), let maxY = upper.map({ $0.location.y }).max(), maxX-minX > 0.02, maxY-minY > 0.04 else { continue }
            if score > confidence {
                confidence = score; count = max(1, count); method = "body-pose"
                // Normalized upper-body region keeps the existing broad-zone projection compatible.
                boxes = [["x": max(0, minX-0.025), "y": max(0, minY-0.025), "width": min(1, maxX+0.025)-max(0, minX-0.025), "height": min(1, maxY+0.025)-max(0, minY-0.025), "confidence": score]]
            }
        }
        if confidence > bestConfidence || bestBoxes.isEmpty {
            bestConfidence = confidence; bestCount = count; bestBoxes = boxes
        }
    }
    try inspect(image)
    // Retry genuinely dim/strongly tinted frames with moderate exposure correction, never inventing an empty-room result from darkness.
    if bestConfidence < 0.6 && mean >= 0.025 && mean < 0.23 {
        let input = CIImage(cgImage: image).applyingFilter("CIColorControls", parameters: [kCIInputSaturationKey: 0.2])
            .applyingFilter("CIExposureAdjust", parameters: [kCIInputEVKey: min(1.5, max(0.4, log2(0.3/max(mean, 0.03))))])
        if let enhanced = CIContext(options: [.cacheIntermediates: false]).createCGImage(input, from: input.extent) { try inspect(enhanced) }
    }
    report(["ok": true, "boxes": Array(bestBoxes.prefix(8)), "confidence": bestConfidence,
      "persons": bestCount, "method": method, "brightness": mean, "contrast": sqrt(variance)])
} catch {
    report(["ok": false, "code": "vision"]); exit(1)
}
