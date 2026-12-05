import { DownloadAppBanner } from "@/components/download-app-banner";

/** Inline app download offer directly above the shared page footer. */
export function InstallAppBanner() {
  return (
    <div className="w-full px-3 py-5 sm:px-6">
      <DownloadAppBanner />
    </div>
  );
}
