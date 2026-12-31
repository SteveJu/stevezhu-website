import OwnerPageGate from "@/components/OwnerPageGate";
import SiteModeFrame from "@/components/SiteModeFrame";
import Workspace from "./Workspace";
import "./growth.css";

export const metadata = {
  title: "Project 2030 · Steve",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <SiteModeFrame showFloatingResume={false} showFloatingModeToggle={false}>
      <OwnerPageGate>
        <Workspace />
      </OwnerPageGate>
    </SiteModeFrame>
  );
}
