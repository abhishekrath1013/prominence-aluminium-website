// The brand's Instagram reels. The videos are our own copies (public/media/reels/<id>.mp4), so they can play on the page,
// muted, without Instagram's player; the covers are in assets/home/reels. Newest first.
// To add one: its id from the Instagram link, the account that posted it, the video, a cover and a line of caption.
import panoramic from "../assets/home/reels/DSBlThJgUNv.jpg";
import centre from "../assets/home/reels/DIWOtawy052.jpg";
import aluminium from "../assets/home/reels/DCvv4SoxXrV.jpg";

export const reels = [
  { id: "DSBlThJgUNv", by: "ridhi.khosla.jalan", still: panoramic, length: "0:56", date: "Dec 2025", text: "Panoramic windows with concealed profiles, in panels up to 20 ft × 20 ft." },
  { id: "DIWOtawy052", by: "houmeindia", still: centre, length: "1:07", date: "Apr 2025", text: "A visit to the experience centre, and what works behind the scenes of a good window." },
  { id: "DCvv4SoxXrV", by: "sathishkumardsatz", still: aluminium, length: "1:05", date: "Nov 2024", text: "Stronger, stylish, sustainable: Uniframe aluminium windows." },
];

export const reelVideo = (id: string) => `/media/reels/${id}.mp4`;
export const reelLink = (id: string) => `https://www.instagram.com/reel/${id}/`;
