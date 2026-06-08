import { exec } from "node:child_process";
import { promisify } from "node:util";
const execAsync = promisify(exec);
export interface VRValidationResult { isValid: boolean; vrType: string|null; width: number; height: number; durationSeconds: number; frameRate: number; isStereo: boolean; errors: string[]; }
export async function validateVRVideo(filePath: string): Promise<VRValidationResult> {
  const r: VRValidationResult = { isValid:false, vrType:null, width:0, height:0, durationSeconds:0, frameRate:0, isStereo:false, errors:[] };
  let out: string;
  try { const { stdout } = await execAsync(`ffprobe -v quiet -print_format json -show_streams -show_format "${filePath}"`, { timeout:60000 }); out = stdout; }
  catch { r.errors.push("Failed to analyze video file"); return r; }
  let probe: { streams: Array<{ codec_type:string; width?:number; height?:number; r_frame_rate?:string; side_data_list?:Array<{ side_data_type:string; projection_type?:string }>; tags?:Record<string,string>; }>; format: { duration?:string; tags?:Record<string,string>; }; };
  try { probe = JSON.parse(out); } catch { r.errors.push("Could not parse video metadata"); return r; }
  const vs = probe.streams.find(s => s.codec_type === "video");
  if (!vs) { r.errors.push("No video stream found"); return r; }
  r.width = vs.width ?? 0; r.height = vs.height ?? 0; r.durationSeconds = parseFloat(probe.format.duration ?? "0");
  if (vs.r_frame_rate) { const [n,d] = vs.r_frame_rate.split("/").map(Number); r.frameRate = d ? n/d : n; }
  let vrType: string|null = null;
  for (const sd of (vs.side_data_list??[])) { if (sd.side_data_type==="Spherical Mapping") { vrType = sd.projection_type ?? "equirectangular_mono"; break; } }
  const tags = JSON.stringify({ ...(probe.format.tags??{}), ...(vs.tags??{}) }).toLowerCase();
  if (!vrType) { if (tags.includes("spherical")||tags.includes("gspherical")) vrType = "equirectangular_mono"; if (tags.includes("vr180")) vrType = "vr180"; }
  if (!vrType && r.width >= 3840 && r.height >= 1920) { const ratio = r.width/r.height; if (Math.abs(ratio-2)<0.15) { vrType="equirectangular_mono"; r.errors.push("No VR metadata found - inferred from aspect ratio"); } }
  if (!vrType) { r.errors.push("Not VR content. VRStream only accepts 360° equirectangular, cubemap, or VR180 videos. Ensure spherical metadata is embedded."); return r; }
  r.vrType = vrType;
  if (r.width < 3840 || r.height < 1920) r.errors.push(`Resolution too low (${r.width}x${r.height}). Minimum 4K (3840x2160) required for VR content.`);
  if (r.durationSeconds < 5) r.errors.push("Video too short. Minimum 5 seconds.");
  if (r.frameRate > 0 && r.frameRate < 24) r.errors.push(`Frame rate too low (${r.frameRate.toFixed(1)} fps). Minimum 24fps required.`);
  const critErrors = r.errors.filter(e => !e.includes("inferred"));
  r.isValid = critErrors.length === 0;
  return r;
}
