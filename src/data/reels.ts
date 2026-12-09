// The brand's Instagram reels. The videos are our own copies (public/media/reels/<id>.mp4), so they can play on the page,
// muted, without Instagram's player; the covers are in assets/home/reels. Newest first.
// To add one: its id from the Instagram link, the account that posted it, the video, a cover and a line of caption.
import zak2026 from "../assets/home/reels/DgkVV8ZDWN1.jpg";
import panoramic from "../assets/home/reels/DSBlThJgUNv.jpg";
import zak2024 from "../assets/home/reels/DDjpMhoP41B.jpg";
import centre from "../assets/home/reels/DIWOtawy052.jpg";
import aluminium from "../assets/home/reels/DCvv4SoxXrV.jpg";

export const reels = [
  { id: "DgkVV8ZDWN1", by: "prominance_uniframe", still: zak2026, length: "0:36", date: "Dec 2026", text: "ZAK Doors & Windows Expo 2026: Stall DB1 & DB2, Yashobhoomi, New Delhi, 10–12 December." },
  { id: "DSBlThJgUNv", by: "ridhi.khosla.jalan", still: panoramic, length: "0:56", date: "Dec 2025", text: "Panoramic windows with concealed profiles, in panels up to 20 ft × 20 ft." },
  { id: "DDjpMhoP41B", by: "prominance_uniframe", still: zak2024, length: "0:44", date: "Dec 2024", text: "A window to the future: our booth at ZAK Expo 2024." },
  { id: "DIWOtawy052", by: "houmeindia", still: centre, length: "1:07", date: "Apr 2025", text: "A visit to the experience centre, and what works behind the scenes of a good window." },
  { id: "DCvv4SoxXrV", by: "sathishkumardsatz", still: aluminium, length: "1:05", date: "Nov 2024", text: "Stronger, stylish, sustainable: Uniframe aluminium windows." },
];

export const reelVideo = (id: string) => `/media/reels/${id}.mp4`;
export const reelLink = (id: string) => `https://www.instagram.com/reel/${id}/`;
