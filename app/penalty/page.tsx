import Penalty from "./Penalty";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Penalty",
  description: "Take the penalty, then walk into the study.",
  path: "/penalty",
});

export default function PenaltyPage() {
  return <Penalty />;
}
