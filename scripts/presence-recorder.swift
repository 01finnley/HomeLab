import Foundation
import AVFoundation
import CoreImage
import CoreText
import AudioToolbox

func report(_ v: [String: Any]) { if let b = try? JSONSerialization.data(withJSONObject: v, options: [.sortedKeys]) { FileHandle.standardOutput.write(b); FileHandle.standardOutput.write(Data([10])) } }
let args = CommandLine.arguments
func option(_ name: String) -> String? { if let i = args.firstIndex(of: name), i+1 < args.count { return args[i+1] }; return nil }
func inputs() -> [AVCaptureDevice] { AVCaptureDevice.devices(for: .audio) }
func permission() -> String { switch AVCaptureDevice.authorizationStatus(for: .audio) { case .authorized: return "authorized"; case .denied: return "denied"; case .restricted: return "restricted"; default: return "not-determined" } }
if args.contains("--list") { report(["ok":true,"permission":permission(),"inputs":inputs().map{["uid":$0.uniqueID,"name":$0.localizedName]}]); exit(0) }
if args.contains("--authorize") { AVCaptureDevice.requestAccess(for: .audio) { yes in report(["ok":yes,"permission":permission()]); exit(yes ? 0:2) }; RunLoop.main.run(); exit(2) }
if args.contains("--self-test") { report(["ok":true,"capture":false,"format":"H264/AAC MP4","perspectives":2]); exit(0) }
if let file = option("--inspect") { let asset = AVURLAsset(url:URL(fileURLWithPath:file)); report(["ok":true,"duration":CMTimeGetSeconds(asset.duration),"video":asset.tracks(withMediaType:.video).count,"audio":asset.tracks(withMediaType:.audio).count]); exit(0) }
let startAt = Double(option("--start") ?? "") ?? 0
guard args.contains("--run"), let folder = option("--directory"), startAt.isFinite, startAt > 0 else { report(["ok":false,"code":"arguments"]); exit(2) }
let directory = URL(fileURLWithPath:folder, isDirectory:true)
var isDir: ObjCBool = false
guard FileManager.default.fileExists(atPath:folder,isDirectory:&isDir), isDir.boolValue, (try? directory.resourceValues(forKeys:[.isSymbolicLinkKey]).isSymbolicLink) != true else { report(["ok":false,"code":"directory"]); exit(2) }
let fps = max(1,min(8,Double(option("--fps") ?? "5") ?? 5)), demo = args.contains("--demo")
let segmentSeconds = demo ? 8.0 : 60.0
let queue = DispatchQueue(label:"local.observer.recorder.media")
let context = CIContext(options:[.cacheIntermediates:false]), rgb = CGColorSpaceCreateDeviceRGB()
let hostStart = CMTimeGetSeconds(CMClockGetTime(CMClockGetHostTimeClock())), wallStart = Date().timeIntervalSince1970
var audioSession: AVCaptureSession?, audioEnabled = demo, audioState = demo ? "synthetic":"disabled"
var finishing = false, pending = 0, current: Clip?, latestFrameAt = startAt, lastAudioEnd = 0.0
let formatter = DateFormatter(); formatter.locale = Locale(identifier:"de_DE"); formatter.dateFormat = "dd.MM.yyyy HH:mm:ss"
func text(_ value:String,_ x:CGFloat,_ y:CGFloat,_ cg:CGContext,_ size:CGFloat=13) { let font=CTFontCreateWithName("Menlo" as CFString,size,nil);let a=NSAttributedString(string:value,attributes:[NSAttributedString.Key(kCTFontAttributeName as String):font,NSAttributedString.Key(kCTForegroundColorAttributeName as String):CGColor(gray:0.9,alpha:1)]);cg.textMatrix = .identity;cg.textPosition=CGPoint(x:x,y:y);CTLineDraw(CTLineCreateWithAttributedString(a),cg) }
final class Clip {
 let index:Int, from:Double, writer:AVAssetWriter, video:AVAssetWriterInput, adaptor:AVAssetWriterInputPixelBufferAdaptor, audio:AVAssetWriterInput?, temp:URL, final:URL
 var frames=0, samples=0, lastVideo = -1.0, end=0.0
 init(_ n:Int) throws {
  index=n;from=startAt+Double(n)*segmentSeconds*1000
  let name=String(format:"%06d",n);temp=directory.appendingPathComponent(name+".part.mp4");final=directory.appendingPathComponent(name+".mp4")
  writer=try AVAssetWriter(outputURL:temp,fileType:.mp4);writer.shouldOptimizeForNetworkUse=true
  video=AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:1280,AVVideoHeightKey:512,AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:900000,AVVideoMaxKeyFrameIntervalKey:Int(fps*2),AVVideoExpectedSourceFrameRateKey:fps,AVVideoAllowFrameReorderingKey:false]])
  video.expectsMediaDataInRealTime=true
  adaptor=AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:video,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:1280,kCVPixelBufferHeightKey as String:512,kCVPixelBufferIOSurfacePropertiesKey as String:[:] as [String:Any]])
  guard writer.canAdd(video) else { throw NSError(domain:"video",code:1) };writer.add(video)
  if audioEnabled { let a=AVAssetWriterInput(mediaType:.audio,outputSettings:[AVFormatIDKey:kAudioFormatMPEG4AAC,AVSampleRateKey:16000,AVNumberOfChannelsKey:1,AVEncoderBitRateKey:48000]);a.expectsMediaDataInRealTime=true;if writer.canAdd(a){writer.add(a);audio=a}else{audio=nil} }else{audio=nil}
  guard writer.startWriting() else{throw NSError(domain:"writer",code:1)};writer.startSession(atSourceTime:.zero);try? FileManager.default.setAttributes([.posixPermissions:0o600],ofItemAtPath:temp.path)
 }
 func finish(_ at:Double) {
  let endSeconds=max(0.001,min(segmentSeconds,max(end,(at-from)/1000)))
  writer.endSession(atSourceTime:CMTime(seconds:endSeconds,preferredTimescale:1000));video.markAsFinished();audio?.markAsFinished();pending+=1
  writer.finishWriting { queue.async { pending-=1
   if self.writer.status == .completed && self.frames>0 { do { try FileManager.default.moveItem(at:self.temp,to:self.final);try FileManager.default.setAttributes([.posixPermissions:0o600],ofItemAtPath:self.final.path);let size=(try self.final.resourceValues(forKeys:[.fileSizeKey])).fileSize ?? 0;report(["ok":true,"type":"segment","index":self.index,"fromAt":Int(self.from),"toAt":Int(self.from+endSeconds*1000),"bytes":size,"audio":self.samples>0,"frames":self.frames]) } catch { report(["ok":false,"code":"file"]) } }
   else {try? FileManager.default.removeItem(at:self.temp);report(["ok":false,"code":"encode"])}
   if finishing && pending==0 { report(["ok":true,"type":"finished"]);exit(0) }
  }}
 }
}
func clip(_ elapsed:Double)->Clip? { guard !finishing,elapsed>=0,elapsed<172800*4 else{return nil};let n=Int(elapsed/segmentSeconds);if let c=current,c.index==n{return c};if let c=current { if n<c.index{return nil};c.finish(c.from+segmentSeconds*1000) };do{let c=try Clip(n);current=c;return c}catch{report(["ok":false,"code":"writer"]);return nil} }
func appendAudio(_ original:CMSampleBuffer,_ elapsed:Double) {
 guard let c=clip(elapsed),let input=c.audio,input.isReadyForMoreMediaData else{return}
 let pts=CMTime(seconds:elapsed-Double(c.index)*segmentSeconds,preferredTimescale:16000)
 var timing=CMSampleTimingInfo(duration:CMSampleBufferGetDuration(original),presentationTimeStamp:pts,decodeTimeStamp:.invalid),copy:CMSampleBuffer?
 // PCM uses one timing entry for all samples: duration must be per sample.
 let count=CMSampleBufferGetNumSamples(original);if count>0 && timing.duration.isNumeric { timing.duration=CMTimeMultiplyByRatio(timing.duration,multiplier:1,divisor:Int32(count)) }
 if CMSampleBufferCreateCopyWithNewTiming(allocator:kCFAllocatorDefault,sampleBuffer:original,sampleTimingEntryCount:1,sampleTimingArray:&timing,sampleBufferOut:&copy)==noErr,let sample=copy,input.append(sample){c.samples+=count;c.end=max(c.end,elapsed-Double(c.index)*segmentSeconds+Double(count)/16000)}
}
func syntheticAudio(_ until:Double) {
 while lastAudioEnd+0.1<=until+0.0001 {
  let count=1600;var pcm=[Int16](repeating:0,count:count);for i in 0..<count { pcm[i]=Int16(sin((lastAudioEnd+Double(i)/16000)*440*2*Double.pi)*1000) }
  var asbd=AudioStreamBasicDescription(mSampleRate:16000,mFormatID:kAudioFormatLinearPCM,mFormatFlags:kLinearPCMFormatFlagIsSignedInteger|kAudioFormatFlagIsPacked,mBytesPerPacket:2,mFramesPerPacket:1,mBytesPerFrame:2,mChannelsPerFrame:1,mBitsPerChannel:16,mReserved:0),format:CMAudioFormatDescription?,block:CMBlockBuffer?,sample:CMSampleBuffer?
  CMAudioFormatDescriptionCreate(allocator:kCFAllocatorDefault,asbd:&asbd,layoutSize:0,layout:nil,magicCookieSize:0,magicCookie:nil,extensions:nil,formatDescriptionOut:&format)
  CMBlockBufferCreateWithMemoryBlock(allocator:kCFAllocatorDefault,memoryBlock:nil,blockLength:count*2,blockAllocator:kCFAllocatorDefault,customBlockSource:nil,offsetToData:0,dataLength:count*2,flags:0,blockBufferOut:&block)
  if let b=block,let f=format { pcm.withUnsafeBytes { raw in if let base=raw.baseAddress { CMBlockBufferReplaceDataBytes(with:base,blockBuffer:b,offsetIntoDestination:0,dataLength:count*2) } };var timing=CMSampleTimingInfo(duration:CMTime(value:1,timescale:16000),presentationTimeStamp:CMTime(seconds:lastAudioEnd,preferredTimescale:16000),decodeTimeStamp:.invalid)
   CMSampleBufferCreateReady(allocator:kCFAllocatorDefault,dataBuffer:b,formatDescription:f,sampleCount:count,sampleTimingEntryCount:1,sampleTimingArray:&timing,sampleSizeEntryCount:0,sampleSizeArray:nil,sampleBufferOut:&sample);if let s=sample{appendAudio(s,lastAudioEnd)}
  };lastAudioEnd+=0.1
 }
}
func frame(_ value:[String:Any]) {
 guard let at=value["at"] as? Double,at.isFinite else{return};let elapsed=(at-startAt)/1000
 guard let c=clip(elapsed),c.video.isReadyForMoreMediaData,elapsed-Double(c.index)*segmentSeconds>c.lastVideo else{return}
 var pixel:CVPixelBuffer?;guard let pool=c.adaptor.pixelBufferPool,CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault,pool,&pixel)==kCVReturnSuccess,let buffer=pixel else{return}
 CVPixelBufferLockBaseAddress(buffer,[]);defer{CVPixelBufferUnlockBaseAddress(buffer,[])}
 guard let cg=CGContext(data:CVPixelBufferGetBaseAddress(buffer),width:1280,height:512,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(buffer),space:rgb,bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue|CGBitmapInfo.byteOrder32Little.rawValue) else{return}
 cg.setFillColor(CGColor(gray:0.025,alpha:1));cg.fill(CGRect(x:0,y:0,width:1280,height:512))
 for (i,id) in ["tablet","usb"].enumerated(){let x=CGFloat(i*640);var label=id=="tablet" ? "TABLET":"LOGITECH";if let f=value[id] as? [String:Any],let time=f["at"] as? Double,abs(at-time)<=3500,let b=f["jpeg"] as? String,b.count<=2796204,let data=Data(base64Encoded:b),let ci=CIImage(data:data),let image=context.createCGImage(ci,from:ci.extent) { let scale=min(640/CGFloat(image.width),480/CGFloat(image.height)),w=CGFloat(image.width)*scale,h=CGFloat(image.height)*scale;cg.draw(image,in:CGRect(x:x+(640-w)/2,y:32+(480-h)/2,width:w,height:h));label += "  "+formatter.string(from:Date(timeIntervalSince1970:time/1000)) }else{text("KAMERA NICHT VERFUEGBAR",x+175,260,cg,17)};text(label,x+12,11,cg,12)}
 cg.setFillColor(CGColor(gray:0.5,alpha:0.4));cg.fill(CGRect(x:639,y:0,width:2,height:512));if demo{text("DEMO / SYNTHETISCH",490,490,cg,12)}
 let local=elapsed-Double(c.index)*segmentSeconds;if c.adaptor.append(buffer,withPresentationTime:CMTime(seconds:local,preferredTimescale:1000)){c.frames+=1;c.lastVideo=local;c.end=max(c.end,local+1/fps);latestFrameAt=at}
 if demo{syntheticAudio(elapsed+1/fps)}
}
final class Audio: NSObject,AVCaptureAudioDataOutputSampleBufferDelegate {
 func captureOutput(_ output:AVCaptureOutput,didOutput sample:CMSampleBuffer,from connection:AVCaptureConnection){guard let clock=audioSession?.masterClock else{return};let hostPTS=CMSyncConvertTime(CMSampleBufferGetPresentationTimeStamp(sample),from:clock,to:CMClockGetHostTimeClock());let pts=CMTimeGetSeconds(hostPTS),elapsed=pts-hostStart+wallStart-startAt/1000;if elapsed.isFinite{appendAudio(sample,elapsed)}}
}
let delegate=Audio()
if let uid=option("--audio-device"),!demo {
 if AVCaptureDevice.authorizationStatus(for:.audio) != .authorized { audioState="permission" }
 else if let device=inputs().first(where:{$0.uniqueID==uid}) { do {let session=AVCaptureSession(),input=try AVCaptureDeviceInput(device:device),output=AVCaptureAudioDataOutput();output.audioSettings=[AVFormatIDKey:kAudioFormatLinearPCM,AVSampleRateKey:16000,AVNumberOfChannelsKey:1,AVLinearPCMBitDepthKey:16,AVLinearPCMIsFloatKey:false,AVLinearPCMIsBigEndianKey:false,AVLinearPCMIsNonInterleaved:false];session.beginConfiguration();guard session.canAddInput(input),session.canAddOutput(output) else{throw NSError(domain:"audio",code:1)};session.addInput(input);session.addOutput(output);output.setSampleBufferDelegate(delegate,queue:queue);session.commitConfiguration();session.startRunning();audioSession=session;audioEnabled=true;audioState="recording"}catch{audioState="unavailable"} }
 else{audioState="missing"}
}
report(["ok":true,"type":"ready","audio":audioState])
func finish(){guard !finishing else{return};finishing=true;DispatchQueue.global().async{audioSession?.stopRunning()};if let c=current {current=nil;c.finish(max(latestFrameAt,c.from+1))};if pending==0{report(["ok":true,"type":"finished"]);exit(0)}}
signal(SIGTERM,SIG_IGN);let term=DispatchSource.makeSignalSource(signal:SIGTERM,queue:queue);term.setEventHandler{finish()};term.resume()
DispatchQueue.global().async { var buffer=Data();while true{let data=FileHandle.standardInput.availableData;if data.isEmpty{queue.async{finish()};break};buffer.append(data);if buffer.count>6_000_000{report(["ok":false,"code":"input"]);exit(3)};while let i=buffer.firstIndex(of:10){let line=buffer.prefix(upTo:i);buffer.removeSubrange(...i);if let v=(try? JSONSerialization.jsonObject(with:line)) as? [String:Any]{queue.sync{if v["type"] as? String == "finish"{finish()}else if !finishing{frame(v)}}}}}}
RunLoop.main.run()
