import { DiningHome } from "@/components/dining-home";
import { SessionAlert } from "@/components/session-alert";

export default function HomePage() {
  return (
    <>
      <SessionAlert />
      <DiningHome />
    </>
  );
}
