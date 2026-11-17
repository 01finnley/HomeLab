import Foundation
import CoreImage
import ImageIO
import Vision

let args=CommandLine.arguments
func output(_ value:[String:Any]){if let data=try? JSONSerialization.data(withJSONObject:value,options:[.sortedKeys]){FileHandle.standardOutput.write(data);FileHandle.standardOutput.write(Data([10]))}}
if args.contains("--self-test"){output(["ok":true,"capture":false,"analysis":"Core Image + Vision","gridVersion":2]);exit(0)}
let context=CIContext(options:[.cacheIntermediates:false]),space=CGColorSpace(name:CGColorSpace.sRGB)!
func point(_ p:[String:Double],_ bounds:CGRect)->CIVector{return CIVector(x:bounds.minX+(p["x"] ?? 0)*bounds.width,y:bounds.minY+(1-(p["y"] ?? 0))*bounds.height)}
func evaluate(_ r:[String:Any])->[String:Any]{
 guard let encoded=r["jpeg"] as? String,encoded.count<=2796204,let data=Data(base64Encoded:encoded),let image=CIImage(data:data,options:[.applyOrientationProperty:true]),image.extent.width>=16,image.extent.height>=16,image.extent.width<=8192,image.extent.height<=8192,let quad=r["roi"] as? [[String:Double]],quad.count==4,quad.allSatisfy({p in ["x","y"].allSatisfy({k in if let n=p[k]{return n.isFinite && n>=0 && n<=1};return false})}) else{return ["ok":false,"code":"image"]}
 let bounds=image.extent
 let corrected=image.applyingFilter("CIPerspectiveCorrection",parameters:["inputTopLeft":point(quad[0],bounds),"inputTopRight":point(quad[1],bounds),"inputBottomRight":point(quad[2],bounds),"inputBottomLeft":point(quad[3],bounds)])
 let inside=corrected.extent.insetBy(dx:corrected.extent.width*0.045,dy:corrected.extent.height*0.045)
 guard inside.width>4,inside.height>4,inside.width.isFinite,inside.height.isFinite else{return ["ok":false,"code":"crop"]}
 let cropped=corrected.cropped(to:inside).transformed(by:CGAffineTransform(translationX:-inside.minX,y:-inside.minY)),tiny=cropped.transformed(by:CGAffineTransform(scaleX:64/inside.width,y:40/inside.height))
 var pixels=[UInt8](repeating:0,count:64*40*4)
 pixels.withUnsafeMutableBytes{ptr in context.render(tiny,toBitmap:ptr.baseAddress!,rowBytes:64*4,bounds:CGRect(x:0,y:0,width:64,height:40),format:.RGBA8,colorSpace:space)}
 var sum=[Double](repeating:0,count:3),count=0,totalLuma=0.0
 for i in stride(from:0,to:pixels.count,by:4){let rgb=(0..<3).map{Double(pixels[i+$0])/255};totalLuma += rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;if (rgb.max() ?? 0)<0.04{continue};for k in 0..<3{sum[k] += pow(rgb[k],2.2)};count+=1}
 let rgb=sum.map{count==0 ? 0 : Int((pow($0/Double(count),1/2.2)*255).rounded())}
 var result:[String:Any]=["ok":true,"rgb":rgb,"luma":totalLuma/2560,"coverage":Double(count)/2560,"width":Int(bounds.width),"height":Int(bounds.height),"gridVersion":2,"gridWidth":64,"gridHeight":40,"pixels":Data(pixels).base64EncodedString()]
 if r["detect"] as? Bool == true {
  let request=VNDetectRectanglesRequest();request.maximumObservations=12;request.minimumAspectRatio=0.3;request.maximumAspectRatio=0.9;request.minimumSize=0.2;request.minimumConfidence=0.4;request.quadratureTolerance=40
  do{try VNImageRequestHandler(ciImage:image,options:[:]).perform([request]);let candidates=(request.results ?? []).filter{$0.boundingBox.width>0.25 && $0.boundingBox.height>0.15}.sorted{a,b in a.boundingBox.width*a.boundingBox.height*Double(a.confidence)>b.boundingBox.width*b.boundingBox.height*Double(b.confidence)}.prefix(6)
   result["candidates"]=candidates.map{o in ["confidence":o.confidence,"roi":[o.topLeft,o.topRight,o.bottomRight,o.bottomLeft].map{p in ["x":Double(p.x),"y":Double(1-p.y)]}] as [String:Any]}
  }catch{result["candidates"]=[] as [[String:Any]]}
 }
 return result
}
// JPEGs only pass through memory. This process never opens a camera or microphone.
while let line=readLine(){autoreleasepool{guard line.utf8.count<=2900000,let data=line.data(using:.utf8),let r=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any],let id=r["id"] as? Int else{output(["ok":false,"code":"request"]);return};var response=evaluate(r);response["id"]=id;output(response)}}
